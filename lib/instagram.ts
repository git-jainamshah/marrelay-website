/**
 * The studio's newest Instagram posts, through Instagram's official API
 * (Instagram API with Instagram Login). No embed script and no scraping.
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
const WEEK = 7 * 24 * 60 * 60 * 1000

/** Tokens last 60 days. Renew weekly and keep the newest in the settings table. */
async function currentToken(): Promise<string | null> {
  const env = process.env.INSTAGRAM_ACCESS_TOKEN?.trim()
  if (!env) return null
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

export async function getInstagram(count = 3): Promise<InstagramFeed> {
  const socials = await getEnabledSocials().catch(() => [])
  const href = socials.find((s) => /instagram\.com/i.test(s.href))?.href || SOCIALS[0].href
  const user = href.match(/instagram\.com\/([^/?#]+)/i)?.[1]
  const feed: InstagramFeed = { href, handle: user ? `@${user}` : 'on Instagram', posts: [] }
  try {
    const token = await currentToken()
    if (!token) return feed
    const r = await fetch(`${API}/me/media?fields=id,media_type,media_url,thumbnail_url,permalink,caption&limit=12&access_token=${encodeURIComponent(token)}`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(4000) })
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
