/**
 * The social post queue: Admin > Marketing > Social posts.
 * One post a day. Nothing is published until a person approves it.
 */
import { randomBytes } from 'crypto'
import { q, q1, run } from '@/lib/admin/pg'
import { ensureDb } from '@/lib/admin/db'
import { easternDayKey } from '@/lib/admin/dates'
import { STARTER_POSTS } from '@/lib/social-starter'
import { CHANNELS, PHOTOS, TONES, type Channel, type Draft, type Results, type SocialPost } from '@/lib/social-types'

type Row = Omit<SocialPost, 'draft' | 'results' | 'canUndo' | 'visits' | 'leads'> & { data: string; results: string; history: string }

let ready: Promise<void> | null = null
function ensureTable() {
  ready ??= (async () => {
    await ensureDb()
    await run(`CREATE TABLE IF NOT EXISTS social_posts (
      id TEXT PRIMARY KEY, status TEXT NOT NULL DEFAULT 'draft', publish_on TEXT NOT NULL,
      data TEXT NOT NULL, results TEXT NOT NULL DEFAULT '{}', history TEXT NOT NULL DEFAULT '[]',
      posted_at TIMESTAMPTZ, updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_by TEXT)`)
  })().catch((e) => { ready = null; throw e })
  return ready
}

const toPost = (r: Row): SocialPost => ({
  id: r.id, status: r.status, publish_on: r.publish_on, posted_at: r.posted_at, updated_by: r.updated_by, updated_at: r.updated_at,
  draft: JSON.parse(r.data), results: JSON.parse(r.results), canUndo: JSON.parse(r.history).length > 0, visits: 0, leads: 0,
})

/** Every post, with the visits and leads its link brought in (the post id is the link's utm_campaign). */
export async function listPosts(): Promise<SocialPost[]> {
  await ensureTable()
  const [rows, visits, leads] = await Promise.all([
    q<Row>('SELECT * FROM social_posts ORDER BY publish_on, id'),
    q<{ id: string; n: string }>('SELECT campaign AS id, COUNT(DISTINCT session_id) AS n FROM page_views WHERE campaign IN (SELECT id FROM social_posts) GROUP BY campaign'),
    q<{ id: string; n: string }>(`SELECT p.id, COUNT(DISTINCT l.id) AS n FROM social_posts p
      JOIN leads_marketing m ON p.id IN (m.session_campaign, m.first_campaign) JOIN leads l ON l.id = m.lead_id AND l.deleted_at IS NULL GROUP BY p.id`),
  ])
  const v = new Map(visits.map((x) => [x.id, Number(x.n)]))
  const l = new Map(leads.map((x) => [x.id, Number(x.n)]))
  return rows.map((r) => ({ ...toPost(r), visits: v.get(r.id) || 0, leads: l.get(r.id) || 0 }))
}

export async function getSocialPost(id: string): Promise<SocialPost | null> {
  await ensureTable()
  const r = await q1<Row>('SELECT * FROM social_posts WHERE id = $1', [id])
  return r && toPost(r)
}

export const today = () => easternDayKey(new Date())

/** Checks what the editor sent. Limits are the tightest of the three networks. */
export function readDraft(b: any): { draft: Draft } | { error: string } {
  const s = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
  const draft: Draft = {
    kicker: s(b?.kicker, 40), headline: s(b?.headline, 120),
    points: (Array.isArray(b?.points) ? b.points : []).map((p: unknown) => s(p, 90)).filter(Boolean).slice(0, 5),
    tone: TONES.includes(b?.tone) ? b.tone : 'ink',
    photo: PHOTOS.includes(b?.photo) ? b.photo : undefined,
    caption: String(b?.caption ?? '').trim(), tags: s(b?.tags, 200), link: s(b?.link, 200),
    channels: CHANNELS.filter((c) => b?.channels?.includes(c)),
  }
  if (!draft.headline) return { error: 'Add a headline for the graphic.' }
  if (!draft.caption) return { error: 'Write the caption.' }
  if (draft.caption.length > 1900) return { error: 'The caption is too long. Keep it under 1,900 characters.' }
  if (draft.link && !/^\/(?!\/)[\w\-/]*$/.test(draft.link)) return { error: 'The link must be a page on the site, such as /pricing.' }
  if (!draft.channels.length) return { error: 'Choose at least one network.' }
  return { draft }
}

const isDay = (d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d))

export async function savePost(id: string | null, b: any, by: string): Promise<{ id: string } | { error: string }> {
  await ensureTable()
  const r = readDraft(b.draft)
  if ('error' in r) return r
  if (!isDay(b.publish_on)) return { error: 'Choose a day.' }
  if (b.publish_on < today()) return { error: 'That day has passed. Choose today or later.' }
  const clash = await q1("SELECT 1 FROM social_posts WHERE publish_on = $1 AND id <> $2 AND status <> 'posted'", [b.publish_on, id ?? ''])
  if (clash) return { error: 'There is already a post on that day. One a day works best, so choose another.' }
  const status = b.approve ? 'approved' : 'draft'
  if (!id) {
    const fresh = `post-${randomBytes(5).toString('hex')}`
    await run('INSERT INTO social_posts (id, status, publish_on, data, updated_by) VALUES ($1, $2, $3, $4, $5)', [fresh, status, b.publish_on, JSON.stringify(r.draft), by])
    return { id: fresh }
  }
  const old = await q1<Row>('SELECT * FROM social_posts WHERE id = $1', [id])
  if (!old) return { error: 'That post no longer exists.' }
  const data = JSON.stringify(r.draft)
  const history = data === old.data ? old.history : JSON.stringify([old.data, ...JSON.parse(old.history)].slice(0, 10))
  const n = await run(`UPDATE social_posts SET status = $1, publish_on = $2, data = $3, history = $4, updated_at = now(), updated_by = $5
    WHERE id = $6 AND status IN ('draft', 'approved')`, [status, b.publish_on, data, history, by, id])
  return n ? { id } : { error: 'This post has already gone out, at least in part, so it can no longer be edited here.' }
}

/** Puts back the wording from before the last edit, as a draft. */
export async function undoEdit(id: string, by: string) {
  await ensureTable()
  const r = await q1<Row>('SELECT * FROM social_posts WHERE id = $1', [id])
  const [last, ...rest] = JSON.parse(r?.history || '[]')
  if (!last) return 0
  return run("UPDATE social_posts SET data = $1, history = $2, status = 'draft', updated_at = now(), updated_by = $3 WHERE id = $4 AND status IN ('draft', 'approved')", [last, JSON.stringify(rest), by, id])
}

export async function approveAll(by: string) {
  await ensureTable()
  return run("UPDATE social_posts SET status = 'approved', updated_at = now(), updated_by = $1 WHERE status = 'draft' AND publish_on >= $2", [by, today()])
}

/** Back to drafts: the off switch for everything waiting. */
export async function pauseAll(by: string) {
  await ensureTable()
  return run("UPDATE social_posts SET status = 'draft', updated_at = now(), updated_by = $1 WHERE status = 'approved'", [by])
}

export async function deletePost(id: string) {
  await ensureTable()
  return run("DELETE FROM social_posts WHERE id = $1 AND status IN ('draft', 'approved')", [id])
}

/** Adds the starter posts as drafts on the next free weekdays. Ones already added are left alone. */
export async function addStarters(by: string) {
  await ensureTable()
  const rows = await q<{ id: string; publish_on: string }>('SELECT id, publish_on FROM social_posts')
  const have = new Set(rows.map((r) => r.id)); const taken = new Set(rows.map((r) => r.publish_on))
  const day = new Date(`${today()}T12:00:00Z`)
  let n = 0
  for (const { id, ...draft } of STARTER_POSTS) {
    if (have.has(id)) continue
    do day.setUTCDate(day.getUTCDate() + 1)
    while ([0, 6].includes(day.getUTCDay()) || taken.has(day.toISOString().slice(0, 10)))
    n += await run('INSERT INTO social_posts (id, publish_on, data, updated_by) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING',
      [id, day.toISOString().slice(0, 10), JSON.stringify({ ...draft, channels: CHANNELS }), by])
  }
  return n
}

/** The oldest approved post that is due. */
export async function nextDue(): Promise<string | null> {
  await ensureTable()
  return (await q1<{ id: string }>("SELECT id FROM social_posts WHERE status = 'approved' AND publish_on <= $1 ORDER BY publish_on LIMIT 1", [today()]))?.id ?? null
}

/** Takes today's one automatic slot. Only the first call each day gets it, however often the schedule fires. */
export async function takeToday(): Promise<boolean> {
  return (await run(`INSERT INTO settings (key, value) VALUES ('social_last_run', $1)
    ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now() WHERE settings.value <> excluded.value`, [JSON.stringify(today())])) > 0
}

/** Marks a post as going out. Only one caller can win, so a post never goes out twice. */
export async function claim(id: string, from: string[]): Promise<SocialPost | null> {
  await ensureTable()
  const r = await q1<Row>("UPDATE social_posts SET status = 'posting', updated_at = now() WHERE id = $1 AND status = ANY($2) AND (status <> 'posting' OR updated_at < now() - interval '10 minutes') RETURNING *", [id, from])
  return r && toPost(r)
}

/** Saved after each network, so a crash half way never loses what already went out. */
export async function saveResults(id: string, results: Results, channels: Channel[], finished: boolean) {
  const status = !finished ? 'posting' : channels.every((c) => results[c]?.ok) ? 'posted' : 'failed'
  await run(`UPDATE social_posts SET results = $1, status = $2, updated_at = now(), posted_at = ${finished ? 'COALESCE(posted_at, now())' : 'posted_at'} WHERE id = $3`, [JSON.stringify(results), status, id])
}
