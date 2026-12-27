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

export type InstagramSlide = { image: string; video?: string }
/** `slides` has every picture or film of the post; the first is its cover. */
export type InstagramPost = { id: string; href: string; caption: string; isVideo: boolean; slides: InstagramSlide[] }
export type InstagramFeed = { href: string; handle: string; posts: InstagramPost[] }

type Item = { media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM'; media_url?: string; thumbnail_url?: string }
type Media = Item & { id: string; permalink: string; caption?: string; children?: { data?: Item[] } }
type Kept = { user: string; at: number; posts: InstagramPost[] }
type Stored = { seed: string; token: string; refreshedAt: number }

const API = 'https://graph.instagram.com'
const FB_API = 'https://graph.facebook.com/v27.0'
const FIELDS = 'id,media_type,media_url,thumbnail_url,permalink,caption,children{media_type,media_url,thumbnail_url}'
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

/** The account behind the token, for reading the feed and for posting (lib/social-publish.ts). */
export type InstagramAccount = { base: string; id: string; token: string }
export async function instagramAccount(user?: string): Promise<InstagramAccount | null> {
  const env = process.env.INSTAGRAM_ACCESS_TOKEN?.trim()
  if (!env) return null
  if (env.startsWith('IG')) return { base: API, id: 'me', token: await renewedToken(env) }
  // Unified login: "me" is a system user, so find the Instagram account it was given
  const r = await fetch(`${FB_API}/me/assigned_instagram_accounts?fields=id,username&access_token=${encodeURIComponent(env)}`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(4000) })
  if (!r.ok) { console.error('instagram account: HTTP', r.status); return null }
  const { data = [] } = (await r.json()) as { data?: { id: string; username?: string }[] }
  const account = data.find((a) => a.username?.toLowerCase() === user?.toLowerCase())
  // never show another account's posts under our name
  if (!account) { console.error('instagram account: the token does not cover', user); return null }
  return { base: FB_API, id: account.id, token: env }
}

/** The Instagram profile set in Admin > Social & Instagram. */
export async function instagramProfile() {
  const socials = await getEnabledSocials().catch(() => [])
  const href = socials.find((s) => /instagram\.com/i.test(s.href))?.href || SOCIALS[0].href
  return { href, user: href.match(/instagram\.com\/([^/?#]+)/i)?.[1] || '' }
}

/** Where to read the account's posts from, for whichever kind of token is set. */
async function mediaUrl(user?: string): Promise<string | null> {
  const a = await instagramAccount(user)
  return a && `${a.base}/${a.id}/media?fields=${encodeURIComponent(FIELDS)}&limit=12&access_token=${encodeURIComponent(a.token)}`
}

const slide = (m: Item): InstagramSlide => ({
  image: (m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url) || '',
  // Instagram leaves media_url out of reels that use licensed music: those stay a still cover
  video: m.media_type === 'VIDEO' ? m.media_url : undefined,
})

const toPost = (m: Media): InstagramPost => {
  const inner = (m.children?.data || []).map(slide).filter((x) => x.image)
  return {
    id: m.id, href: m.permalink, caption: (m.caption || '').split('\n')[0].slice(0, 90), isVideo: m.media_type === 'VIDEO',
    slides: inner.length ? inner : [slide(m)].filter((x) => x.image),
  }
}

/** Instagram's file addresses expire; `oe` in the address is the end time, in hex seconds. */
const stillValid = (p: InstagramPost) => p.slides.every((x) => [x.image, x.video].every((u) => {
  const end = u?.match(/[?&]oe=([0-9a-f]+)/i)?.[1]
  return !end || parseInt(end, 16) * 1000 > Date.now() + 60 * 60 * 1000
}))

/** Keeps the last good answer, so a hiccup at Instagram does not change the page. Written at most every 12 hours or on a new post. */
async function keep(user: string, posts: InstagramPost[]) {
  try {
    const { getSetting, setSetting } = require('./admin/db') as typeof import('./admin/db')
    const old = await getSetting<Kept>('instagram_last')
    const same = old?.user === user && old.posts.map((p) => p.id).join() === posts.map((p) => p.id).join()
    if (!same || Date.now() - old.at > WEEK / 14) await setSetting('instagram_last', { user, at: Date.now(), posts })
  } catch { /* the page does not depend on it */ }
}
async function lastGood(user: string): Promise<InstagramPost[]> {
  try {
    const { getSetting } = require('./admin/db') as typeof import('./admin/db')
    const old = await getSetting<Kept>('instagram_last')
    return old?.user === user ? old.posts.filter(stillValid) : []
  } catch { return [] }
}

/**
 * Visitors never call Instagram: the server asks at most about twice an hour
 * and every visitor gets that same copy.
 */
export async function getInstagram(count = 3): Promise<InstagramFeed> {
  const { href, user } = await instagramProfile()
  const feed: InstagramFeed = { href, handle: user ? `@${user}` : 'on Instagram', posts: [] }
  if (!process.env.INSTAGRAM_ACCESS_TOKEN?.trim()) return feed
  try {
    const url = await mediaUrl(user)
    const r = url ? await fetch(url, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(6000) }) : null
    if (r?.ok) {
      const { data = [] } = (await r.json()) as { data?: Media[] }
      feed.posts = data.map(toPost).filter((p) => p.slides.length && p.href).slice(0, count)
      if (feed.posts.length) await keep(user, feed.posts)
    } else if (r) console.error('instagram feed: HTTP', r.status)
  } catch {
    console.error('instagram feed: unavailable')
  }
  if (!feed.posts.length) feed.posts = (await lastGood(user)).slice(0, count)
  return feed
}
