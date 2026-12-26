/**
 * The studio's newest Instagram posts, through Instagram's official API
 * No embed script and no scraping. Two kinds of token work:
 *   - "Unified login" (all newer Meta apps): graph.facebook.com, account looked up by id
 *   - "Instagram login" (older apps, tokens starting "IG"): graph.instagram.com
 *
 * Setup: put a long-lived token in INSTAGRAM_ACCESS_TOKEN (see ENVIRONMENTS.md).
 * Without one, or if Instagram fails, this returns no posts and the section
 * shows our own photographs in the same frames. The token stays on the server.
 */
import { createHash } from 'crypto'
import { getEnabledSocials } from '@/lib/site-config'
import { SOCIALS } from '@/lib/social'

export type InstagramPost = { id: string; href: string; image: string; video?: string; caption: string }
export type InstagramFeed = { href: string; handle: string; posts: InstagramPost[] }

type Media = { id: string; media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'; media_url?: string; thumbnail_url?: string; permalink: string; caption?: string }
type Stored = { seed: string; token: string; refreshedAt: number }

const API = 'https://graph.instagram.com'
const FB_API = 'https://graph.facebook.com/v27.0'
const FIELDS = 'id,media_type,media_url,thumbnail_url,permalink,caption'
const WEEK = 7 * 24 * 60 * 60 * 1000

/** Instagram login tokens last 60 days. Renew weekly and keep the newest in the settings table. */
async function renewedToken(env: string): Promise<string> {
  try {
    const { getSetting, setSetting } = require('./admin/db') as typeof import('./admin/db')
    const seed = createHash('sha256').update(env).digest('hex').slice(0, 16)
    const saved = await getSetting<Stored>('instagram_token')
    // a new token in the environment always replaces the stored one
    const now = saved?.seed === seed ? saved : { seed, token: env, refreshedAt: Date.now() }
    if (now !== saved) { await setSetting('instagram_token', now); return env }
    if (Date.now() - now.refreshedAt < WEEK) return now.token
    const r = await fetch(`${API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(now.token)}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    const d = await r.json()
    if (!r.ok || !d.access_token) return now.token
    await setSetting('instagram_token', { seed, token: d.access_token, refreshedAt: Date.now() })
    return d.access_token
  } catch {
    return env
  }
}

/** Where to read the account's posts from, for whichever kind of token is set. */
async function mediaUrl(user?: string): Promise<string | null> {
  const env = process.env.INSTAGRAM_ACCESS_TOKEN?.trim()
  if (!env) return null
  if (env.startsWith('IG')) return `${API}/me/media?fields=${FIELDS}&limit=12&access_token=${encodeURIComponent(await renewedToken(env))}`
  // Unified login: "me" is a system user, so find the Instagram account it was given
  const auth = `access_token=${encodeURIComponent(env)}`
  const r = await fetch(`${FB_API}/me/assigned_instagram_accounts?fields=id,username&${auth}`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(4000) })
  if (!r.ok) { console.error('instagram account: HTTP', r.status); return null }
  const { data = [] } = (await r.json()) as { data?: { id: string; username?: string }[] }
  const account = data.find((a) => a.username?.toLowerCase() === user?.toLowerCase())
  // never show another account's posts under our name
  if (!account) { console.error('instagram account: the token does not cover', user); return null }
  return `${FB_API}/${account.id}/media?fields=${FIELDS}&limit=12&${auth}`
}

export async function getInstagram(count = 3): Promise<InstagramFeed> {
  const socials = await getEnabledSocials().catch(() => [])
  const href = socials.find((s) => /instagram\.com/i.test(s.href))?.href || SOCIALS[0].href
  const user = href.match(/instagram\.com\/([^/?#]+)/i)?.[1]
  const feed: InstagramFeed = { href, handle: user ? `@${user}` : 'on Instagram', posts: [] }
  try {
    const url = await mediaUrl(user)
    if (!url) return feed
    const r = await fetch(url, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(4000) })
    if (!r.ok) { console.error('instagram feed: HTTP', r.status); return feed }
    const { data = [] } = (await r.json()) as { data?: Media[] }
    feed.posts = data
      .map((m) => ({
        id: m.id, href: m.permalink, caption: (m.caption || '').split('\n')[0].slice(0, 90),
        image: (m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url) || '',
        // Instagram leaves media_url out of reels that use licensed music: those stay a still cover
        video: m.media_type === 'VIDEO' ? m.media_url : undefined,
      }))
      .filter((p) => p.image && p.href)
      .slice(0, count)
  } catch {
    console.error('instagram feed: unavailable')
  }
  return feed
}
