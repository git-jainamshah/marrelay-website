/**
 * Publishing through each network's official API. Setup is in SOCIAL.md.
 *
 * On purpose, nothing here likes, follows, comments on or messages other
 * accounts: LinkedIn and Meta both forbid automating that and restrict accounts for it.
 */
import { SITE_URL } from '@/lib/env'
import { IS_LIVE } from '@/lib/careers-store'
import { getSetting } from '@/lib/admin/db'
import { DEFAULT_LEAD_ALERTS, sendMail, type LeadAlertCfg } from '@/lib/lead-alerts'
import { instagramAccount, instagramProfile } from '@/lib/instagram'
import { renderCard } from '@/lib/social-card'
import { claim, saveResults } from '@/lib/social-posts'
import { CHANNEL_NAMES, captionFor, type Channel, type Results, type SocialComment, type SocialPost } from '@/lib/social-types'

const FB = 'https://graph.facebook.com/v27.0'
const env = (k: string) => process.env[k]?.trim() || ''
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** What each network still needs. Empty means its settings are in place. */
export function missingFor(c: Channel): string[] {
  const need = { linkedin: ['LINKEDIN_ACCESS_TOKEN', 'LINKEDIN_AUTHOR'], facebook: ['FACEBOOK_PAGE_ID'], instagram: ['INSTAGRAM_ACCESS_TOKEN'] }[c].filter((k) => !env(k))
  if (c === 'facebook' && !env('FACEBOOK_PAGE_TOKEN') && (!env('INSTAGRAM_ACCESS_TOKEN') || env('INSTAGRAM_ACCESS_TOKEN').startsWith('IG'))) need.push('FACEBOOK_PAGE_TOKEN')
  return need
}

/** Meta's APIs. The token goes in a header, so it never ends up in an address or a log. */
async function meta(base: string, path: string, token: string, body?: Record<string, string>) {
  const r = await fetch(`${base}/${path}`, {
    method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok || d.error) throw new Error(d.error?.error_user_msg || d.error?.message || `Meta answered ${r.status}.`)
  return d
}

/** A system user token can post to the Page only after it is swapped for the Page's own token. */
async function facebookPage() {
  const id = env('FACEBOOK_PAGE_ID')
  if (missingFor('facebook').length) throw new Error('Facebook is not connected yet.')
  if (env('FACEBOOK_PAGE_TOKEN')) return { id, token: env('FACEBOOK_PAGE_TOKEN') }
  const d = await meta(FB, `${id}?fields=access_token`, env('INSTAGRAM_ACCESS_TOKEN'))
  if (!d.access_token) throw new Error('The token has no access to the Facebook Page.')
  return { id, token: d.access_token as string }
}
async function instagram() {
  const a = await instagramAccount((await instagramProfile()).user)
  if (!a) throw new Error('Instagram is not connected, or the token does not cover this account.')
  return a
}

const cardUrl = (p: SocialPost) => `${SITE_URL}/social-card/${p.id}?v=${new Date(p.updated_at).getTime()}`

/** LinkedIn's text format: hashtags are written out, and every special character is escaped. */
export const littleText = (s: string) => s.split(/(#[A-Za-z][A-Za-z0-9]*)/)
  .map((x, i) => (i % 2 ? `{hashtag|\\#|${x.slice(1)}}` : x.replace(/[\\|{}@[\]()<>#*_~]/g, '\\$&'))).join('')

const publishers: Record<Channel, (p: SocialPost) => Promise<string | undefined>> = {
  async linkedin(p) {
    if (missingFor('linkedin').length) throw new Error('LinkedIn is not connected yet.')
    const author = env('LINKEDIN_AUTHOR')
    const headers = { Authorization: `Bearer ${env('LINKEDIN_ACCESS_TOKEN')}`, 'Linkedin-Version': env('LINKEDIN_VERSION') || '202608', 'X-Restli-Protocol-Version': '2.0.0', 'Content-Type': 'application/json' }
    const call = async (path: string, body: unknown) => {
      const r = await fetch(`https://api.linkedin.com/rest/${path}`, { method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(15000) })
      if (r.status === 401) throw new Error('The LinkedIn token has expired. They last 60 days: make a new one (see SOCIAL.md).')
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || `LinkedIn answered ${r.status}.`)
      return r
    }
    const { value } = await (await call('images?action=initializeUpload', { initializeUploadRequest: { owner: author } })).json()
    const up = await fetch(value.uploadUrl, { method: 'PUT', headers: { Authorization: headers.Authorization, 'Content-Type': 'image/jpeg' }, body: new Uint8Array(await renderCard(p.draft)), signal: AbortSignal.timeout(15000) })
    if (!up.ok) throw new Error(`LinkedIn did not take the graphic (${up.status}).`)
    const r = await call('posts', {
      author, commentary: littleText(captionFor('linkedin', p.draft, p.id, SITE_URL)), visibility: 'PUBLIC',
      distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
      content: { media: { id: value.image, altText: altText(p) } }, lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: false,
    })
    const urn = r.headers.get('x-restli-id')
    return urn ? `https://www.linkedin.com/feed/update/${urn}/` : undefined
  },
  async facebook(p) {
    const page = await facebookPage()
    const d = await meta(FB, `${page.id}/photos`, page.token, { url: cardUrl(p), message: captionFor('facebook', p.draft, p.id, SITE_URL), alt_text_custom: altText(p) })
    return `https://www.facebook.com/${d.post_id || d.id}`
  },
  async instagram(p) {
    const a = await instagram()
    const box = await meta(a.base, `${a.id}/media`, a.token, { image_url: cardUrl(p), caption: captionFor('instagram', p.draft, p.id, SITE_URL), alt_text: altText(p) })
    for (let i = 0; ; i++) {
      const { status_code } = await meta(a.base, `${box.id}?fields=status_code`, a.token)
      if (status_code === 'FINISHED') break
      if (status_code === 'ERROR' || status_code === 'EXPIRED' || i > 8) throw new Error('Instagram could not read the graphic. Try again.')
      await wait(2500)
    }
    const { id } = await meta(a.base, `${a.id}/media_publish`, a.token, { creation_id: box.id })
    // it is live by now, so a problem fetching the address must not count as a failure
    return meta(a.base, `${id}?fields=permalink`, a.token).then((d) => d.permalink, () => undefined)
  },
}
const altText = (p: SocialPost) => [p.draft.headline, ...p.draft.points].join('. ').slice(0, 900)

/** The routes get 60 seconds. Stopping before that leaves time to save the result and send the alert. */
const LIMIT = Number(process.env.SOCIAL_LIMIT_MS) || 45000
const within = <T,>(ms: number, p: Promise<T>) => {
  let t: ReturnType<typeof setTimeout>
  return Promise.race([p, new Promise<never>((_, no) => { t = setTimeout(() => no(new Error('This took too long. Look at the network first: it may have gone through.')), ms) })]).finally(() => clearTimeout(t))
}

/**
 * Sends one post to the networks it has not reached yet. Safe to call again
 * after a failure: networks that already have it are skipped.
 */
export async function publish(id: string, from: string[]): Promise<{ post: SocialPost } | { error: string }> {
  if (!IS_LIVE) return { error: 'Posts only go out from the live site.' }
  const post = await claim(id, from)
  if (!post) return { error: 'This post is not ready to go out, or is already going out.' }
  const results: Results = { ...post.results }
  // All at once, so one slow network cannot use up the time of the others. Saves queue behind
  // each other: a crash never forgets what is already public.
  let saved: Promise<unknown> = Promise.resolve()
  await Promise.all(post.draft.channels.filter((x) => !results[x]?.ok).map(async (c) => {
    const at = new Date().toISOString()
    try { results[c] = { ok: true, url: await within(LIMIT, publishers[c](post)), at } } catch (e) { results[c] = { ok: false, error: e instanceof Error ? e.message : 'Unknown problem.', at } }
    await (saved = saved.then(() => saveResults(id, results, post.draft.channels, false)))
  }))
  await saveResults(id, results, post.draft.channels, true)
  const failed = post.draft.channels.filter((c) => !results[c]?.ok)
  if (failed.length) await tellTeam(post, failed.map((c) => `${CHANNEL_NAMES[c]}: ${results[c]?.error}`))
  return { post: { ...post, results, status: failed.length ? 'failed' : 'posted' } }
}

async function tellTeam(p: SocialPost, lines: string[]) {
  try {
    const cfg = { ...DEFAULT_LEAD_ALERTS, ...((await getSetting<LeadAlertCfg>('lead_alerts')) || {}) }
    const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    await sendMail({ from: cfg.from, to: cfg.to, subject: 'A social post did not go out', html: `<p><b>${safe(p.draft.headline)}</b></p><p>${lines.map(safe).join('<br>')}</p><p><a href="${SITE_URL}/admin/social">Open social posts</a></p>` })
  } catch (e) { console.error('social alert not sent:', e instanceof Error ? e.message : e) }
}

/** Comments on our own recent posts that nobody has answered. LinkedIn does not share these without a partner agreement. */
export async function waitingComments(): Promise<{ comments: SocialComment[]; problems: string[] }> {
  const comments: SocialComment[] = []; const problems: string[] = []
  const first = (s?: string) => (s || '').split('\n')[0].slice(0, 80)
  const read = {
    async instagram() {
      const a = await instagram(); const me = (await instagramProfile()).user.toLowerCase()
      const d = await meta(a.base, `${a.id}/media?limit=20&fields=caption,permalink,comments{id,text,username,timestamp,replies{username}}`, a.token)
      for (const m of d.data || []) for (const c of m.comments?.data || []) {
        if (c.username?.toLowerCase() === me || c.replies?.data?.some((r: any) => r.username?.toLowerCase() === me)) continue
        comments.push({ id: c.id, channel: 'instagram', who: c.username ? `@${c.username}` : 'Someone', text: c.text, at: c.timestamp, post: first(m.caption), href: m.permalink })
      }
    },
    async facebook() {
      const page = await facebookPage()
      const d = await meta(FB, `${page.id}/posts?limit=20&fields=message,permalink_url,comments{id,message,from,created_time,comments{from}}`, page.token)
      for (const m of d.data || []) for (const c of m.comments?.data || []) {
        if (c.from?.id === page.id || c.comments?.data?.some((r: any) => r.from?.id === page.id)) continue
        comments.push({ id: c.id, channel: 'facebook', who: c.from?.name || 'Someone', text: c.message, at: c.created_time, post: first(m.message), href: m.permalink_url })
      }
    },
  }
  await Promise.all((['instagram', 'facebook'] as const).filter((c) => !missingFor(c).length).map((c) =>
    read[c]().catch((e) => { problems.push(`${CHANNEL_NAMES[c]}: ${e instanceof Error ? e.message : 'unavailable'}`) })))
  return { comments: comments.sort((a, b) => b.at.localeCompare(a.at)), problems }
}

/** Sends a reply a person wrote. */
export async function replyTo(channel: 'facebook' | 'instagram', id: string, message: string) {
  if (!IS_LIVE) throw new Error('Replies only go out from the live site.')
  if (channel === 'instagram') { const a = await instagram(); await meta(a.base, `${id}/replies`, a.token, { message }) }
  else { const page = await facebookPage(); await meta(FB, `${id}/comments`, page.token, { message }) }
}
