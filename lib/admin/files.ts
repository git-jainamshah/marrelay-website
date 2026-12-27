/**
 * Every file the site has, where each one is used, and how much room is left.
 *
 * Two kinds of file:
 *  - "site" files ship with the code in public/. They are listed at build time in
 *    media-manifest.json. The running site cannot remove them, so deleting one puts it on a
 *    list that the next release leaves out (scripts/leave-out-deleted-files.mjs). The file
 *    stays in version control, so it can always come back.
 *  - "upload" files live in Vercel Blob. The media table is their index, because asking Blob
 *    for a list is a metered call: the free plan allows 2,000 a month and going over cuts off
 *    every file for 30 days. So the store is only read once a day, or when someone asks.
 */
import { del, head, list } from '@vercel/blob'
import { q, q1, run } from './pg'
import { getSetting, setSetting } from './db'
import { APP_ENV } from '../env'
import { SLOT_DEFS } from '../media-slots'
import { getSlots } from '../media-slots-server'
import { DEFAULT_STORAGE_LIMIT_BYTES, SETTING_LABELS, isSettingKey, type StorageCfg } from './settings-keys'
import { GB, MB } from './bytes'
import { extOf, kindOf, UPLOAD_TYPES, type FileKind, type FilesResponse, type FileUse, type LeftOut, type SiteFile, type Snapshot } from './files-types'
import manifest from './media-manifest.json'

type ManifestFile = { path: string; name: string; kind: FileKind; size: number; addedAt: string; uses: FileUse[]; cuts?: string[]; count?: number }
type Trash = Record<string, { at: string; by: string }>
type StoreCheck = { at: string; total: number }

const TRASH = 'files_deleted'
const CHECK = 'files_checked'

/** Each environment keeps its uploads in its own folder, so tidying up dev can never touch the live site. */
export const FOLDER = `${APP_ENV === 'production' ? 'live' : APP_ENV}/`
export const uploadsOn = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
export const getTrash = async () => (await getSetting<Trash>(TRASH)) || {}
export const uploadLimit = async () => (await getSetting<StorageCfg>('storage'))?.limitBytes || DEFAULT_STORAGE_LIMIT_BYTES
/**
 * The library keeps retrying for minutes when Vercel is down. Give up after 8 seconds: the signal
 * makes sure no later retry goes through, and the race stops us waiting for the library to notice.
 */
function soon<T>(ask: (o: { abortSignal: AbortSignal }) => Promise<T>): Promise<T> {
  const abortSignal = AbortSignal.timeout(8000)
  return Promise.race([
    ask({ abortSignal }),
    new Promise<never>((_, no) => abortSignal.addEventListener('abort', () => no(new Error('Vercel Blob did not answer in 8 seconds')))),
  ])
}
const isUpload = (p: string) => p.startsWith('https://')

async function remember(url: string, name: string, size: number, at: Date) {
  await run(
    `INSERT INTO media (filename, rel_path, kind, mime, size, added_at, modified_at) VALUES ($1, $2, $3, $4, $5, $6, $6)
     ON CONFLICT (rel_path) DO UPDATE SET size = EXCLUDED.size`,
    [name, url, kindOf(name), UPLOAD_TYPES[extOf(name)] || null, size, at.toISOString()]
  )
}

/** live/spring-offer-AbC123xyz.pdf -> spring-offer.pdf */
const niceName = (pathname: string) => decodeURIComponent(pathname.split('/').pop() || pathname).replace(/-[A-Za-z0-9]{20,}(\.[a-z0-9]+)$/i, '$1')

/** After a browser upload: ask the store about the file rather than trusting the browser. */
export async function registerUpload(url: string): Promise<SiteFile | null> {
  const b = await soon((o) => head(url, o)).catch(() => null)
  if (!b || !b.pathname.startsWith(FOLDER)) return null
  await remember(b.url, niceName(b.pathname), b.size, new Date(b.uploadedAt))
  const check = await getSetting<StoreCheck>(CHECK)
  if (check) await setSetting(CHECK, { ...check, total: check.total + b.size })
  return { relPath: b.url, filename: niceName(b.pathname), kind: kindOf(b.pathname), size: b.size, addedAt: new Date(b.uploadedAt).toISOString(), source: 'upload', links: [] }
}

/** Match the index to what the store really holds. */
async function checkStore(force: boolean): Promise<{ check: StoreCheck | null; error?: string }> {
  const last = await getSetting<StoreCheck>(CHECK)
  const age = last ? Date.now() - Date.parse(last.at) : Infinity
  if (!uploadsOn() || age < (force ? 30_000 : 86_400_000)) return { check: last }
  try {
    const started = new Date()
    const all: { url: string; pathname: string; size: number; uploadedAt: Date }[] = []
    let cursor: string | undefined
    do {
      const r = await soon((o) => list({ limit: 1000, cursor, ...o }))
      all.push(...r.blobs)
      cursor = r.hasMore ? r.cursor : undefined
    } while (cursor)
    const mine = all.filter((b) => b.pathname.startsWith(FOLDER) && b.size > 0)
    for (const b of mine) await remember(b.url, niceName(b.pathname), b.size, new Date(b.uploadedAt))
    // anything added while we were looking is left alone
    await run(`DELETE FROM media WHERE rel_path LIKE 'https://%' AND added_at < $1 AND NOT (rel_path = ANY($2))`, [started.toISOString(), mine.map((b) => b.url)])
    const check = { at: started.toISOString(), total: all.reduce((n, b) => n + b.size, 0) }
    await setSetting(CHECK, check)
    return { check }
  } catch (e) {
    console.error('[files] could not read the upload store', e)
    return { check: last, error: 'Vercel did not answer, so the upload figures are from the last check.' }
  }
}

/** Text the site's owner has written, which may point at a file. */
async function writtenContent(): Promise<{ label: string; text: string }[]> {
  const settings = await q<{ key: string; value: string }>('SELECT key, value FROM settings WHERE NOT (key = ANY($1))', [[TRASH, CHECK, 'media_slots']])
  const jobs = await q<{ job_id: string; data: string }>('SELECT job_id, data FROM jobs').catch(() => [])
  return [
    ...settings.map((s) => ({ label: isSettingKey(s.key) ? SETTING_LABELS[s.key] : 'Site settings', text: String(s.value ?? '') })),
    ...jobs.map((j) => ({ label: `Job ${j.job_id}`, text: String(j.data) })),
  ]
}

async function readFiles() {
  const [slots, written, trash, uploads] = await Promise.all([
    getSlots(), writtenContent(), getTrash(),
    q<{ rel_path: string; filename: string; kind: FileKind; size: string; added_at: Date }>(`SELECT rel_path, filename, kind, size, added_at FROM media WHERE rel_path LIKE 'https://%'`),
  ])
  const linksFor = (p: string, inCode: FileUse[] = []): FileUse[] => {
    const out = new Map<string, FileUse>()
    for (const s of SLOT_DEFS) {
      if (slots[s.key] === p) out.set(s.key, { label: `${s.page}: ${s.section}`, href: `/admin/media?page=${s.pageUrl}&spot=${s.key}` })
      else if (s.defaultPath === p) out.set(s.key, { label: `Kept as the original for ${s.page}: ${s.section}`, href: `/admin/media?page=${s.pageUrl}&spot=${s.key}` })
    }
    inCode.forEach((u) => out.set(u.label, u))
    written.forEach((w) => { if (w.text.includes(p)) out.set(w.label, { label: w.label }) })
    return [...out.values()]
  }
  const media: SiteFile[] = [
    ...(manifest.files as ManifestFile[]).map((f) => ({
      relPath: f.path, filename: f.name, kind: f.kind, size: f.size, addedAt: f.addedAt, source: 'site' as const,
      links: linksFor(f.path, f.uses), parts: f.count || (f.cuts ? f.cuts.length + 1 : undefined), deleted: trash[f.path],
    })),
    ...uploads.map((u) => ({
      relPath: u.rel_path, filename: u.filename, kind: u.kind, size: Number(u.size), addedAt: new Date(u.added_at).toISOString(), source: 'upload' as const,
      links: linksFor(u.rel_path), deleted: trash[u.rel_path],
    })),
  ]
  const shipped = new Set(media.map((m) => m.relPath))
  const leftOut: LeftOut[] = Object.entries(trash).filter(([p]) => !isUpload(p) && !shipped.has(p)).map(([path, v]) => ({ path, ...v }))
  return { media, slots, leftOut }
}

const GROUPS: [RegExp, string][] = [
  [/^leads?(_|$)/, 'Leads'],
  [/^(page_views|form_events|blog_views)$/, 'Site analytics'],
  [/^(invoices|expenses|clients|client_projects|billing_accounts)$/, 'Finance'],
  [/^(jobs|job_applicants)$/, 'Careers'],
  [/^(users|sessions|login_events|audit_log|notifications)$/, 'Team and activity log'],
  [/^(settings|settings_history|packages|scripts|tag_managers|media)$/, 'Site content and its history'],
]

const parseSize = (s: string | null | undefined) => {
  const m = /^(\d+(?:\.\d+)?)\s*(kB|MB|GB|TB)?$/.exec((s || '').trim())
  if (!m) return 0
  return Number(m[1]) * ({ kB: 1024, MB, GB, TB: 1024 * GB }[m[2] || 'MB'] as number)
}

/** The database reports its own size, and on Neon its own ceiling too. */
async function readDatabase(): Promise<Snapshot['database']> {
  try {
    const size = await q1<{ used: string; cap: string | null }>(`SELECT (SELECT SUM(pg_database_size(datname)) FROM pg_database WHERE datallowconn) AS used, current_setting('neon.max_cluster_size', true) AS cap`)
    const tables = await q<{ t: string; b: string }>('SELECT relname AS t, pg_total_relation_size(relid) AS b FROM pg_stat_user_tables')
    const by = new Map<string, number>()
    for (const { t, b } of tables) {
      const label = GROUPS.find(([re]) => re.test(t))?.[1] || 'Other'
      by.set(label, (by.get(label) || 0) + Number(b))
    }
    const used = Number(size?.used || 0)
    const known = [...by.values()].reduce((a, b) => a + b, 0)
    const cap = parseSize(size?.cap)
    return {
      used, limit: cap || GB, limitIsLive: cap > 0,
      groups: [...[...by].map(([label, bytes]) => ({ label, bytes })).sort((a, b) => b.bytes - a.bytes), { label: "The database's own files", bytes: Math.max(0, used - known) }],
    }
  } catch (e) {
    console.error('[files] could not measure the database', e)
    return null
  }
}

export async function getFiles(refresh = false): Promise<FilesResponse> {
  const { check, error } = await checkStore(refresh)
  const [{ media, slots, leftOut }, database, limit] = await Promise.all([readFiles(), readDatabase(), uploadLimit()])
  const used = media.filter((m) => m.source === 'upload').reduce((n, m) => n + m.size, 0)
  return {
    media, slots, leftOut,
    storage: {
      uploads: { on: uploadsOn(), used, elsewhere: Math.max(0, (check?.total || 0) - used), limit, checkedAt: check?.at || null, ...(error ? { error } : {}) },
      database, missing: manifest.missing as Snapshot['missing'],
    },
  }
}

export type FileAction = 'delete' | 'restore' | 'forever'

/** Deleting is a two-step thing, like a phone: out of sight first, gone for good second. */
export async function changeFiles(paths: string[], action: FileAction, by: string): Promise<{ done: string[]; refused: { name: string; why: string }[] }> {
  const { media } = await readFiles()
  const trash = await getTrash()
  const done: SiteFile[] = []
  const refused: { name: string; why: string }[] = []
  for (const p of [...new Set(paths)]) {
    const f = media.find((m) => m.relPath === p)
    if (!f) {
      // a site file the last release already left out: restoring brings it back with the next one
      if (action === 'restore' && trash[p]) { delete trash[p]; continue }
      refused.push({ name: p.split('/').pop() || p, why: 'It is not here any more.' }); continue
    }
    if (action !== 'restore' && f.links.length) { refused.push({ name: f.filename, why: `In use: ${f.links[0].label}` }); continue }
    if (action === 'forever' && (f.source !== 'upload' || !f.deleted)) { refused.push({ name: f.filename, why: 'Only deleted uploads can be removed for good here.' }); continue }
    done.push(f)
  }
  if (action === 'forever' && done.length) {
    const urls = done.map((f) => f.relPath)
    await soon((o) => del(urls, o))
    await run('DELETE FROM media WHERE rel_path = ANY($1)', [urls])
    const check = await getSetting<StoreCheck>(CHECK)
    if (check) await setSetting(CHECK, { ...check, total: Math.max(0, check.total - done.reduce((n, f) => n + f.size, 0)) })
  }
  for (const f of done) {
    if (action === 'delete') trash[f.relPath] = { at: new Date().toISOString(), by }
    else delete trash[f.relPath]
  }
  await setSetting(TRASH, trash)
  return { done: done.map((f) => f.relPath), refused }
}

