#!/usr/bin/env node
/**
 * Leaves files deleted in Admin > Files out of this release.
 *
 * Runs on Vercel only, on the copy it builds from, so nothing is ever removed from version
 * control and restoring a file in the admin brings it back with the next release. A file is
 * skipped if anything uses it. Any problem at all means the release simply keeps the file.
 */
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

if (!process.env.VERCEL) process.exit(0)

const E = process.env
const env = (E.NEXT_PUBLIC_APP_ENV ?? '').trim().toLowerCase()
// the same choice as resolveConnectionString() in lib/admin/pg.ts
const url = env === 'qa' ? E.QA_DATABASE_URL || E.marrelayqa_DATABASE_URL
  : env === 'dev' || env === 'development' ? E.DEV_DATABASE_URL || E.marrelaydev_DATABASE_URL
    : E.DATABASE_URL || E.POSTGRES_URL
if (!url) { console.log('deleted files: no database here, keeping everything'); process.exit(0) }

const OUT = 'lib/admin/media-manifest.json'
const db = new pg.Client({ connectionString: url, connectionTimeoutMillis: 8000, query_timeout: 8000, ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: false } })
try {
  await db.connect()
  const settings = (await db.query('SELECT key, value FROM settings')).rows
  const row = settings.find((r) => r.key === 'files_deleted')
  const deleted = Object.keys(row ? JSON.parse(row.value) : {})
  const jobs = (await db.query("SELECT to_regclass('public.jobs') AS t")).rows[0].t ? (await db.query('SELECT data FROM jobs')).rows : []
  const written = [...settings.filter((r) => !r.key.startsWith('files_')), ...jobs].map((r) => String(r.value ?? r.data ?? '')).join('\n')
  const slots = fs.readFileSync('lib/media-slots.ts', 'utf8')
  const manifest = JSON.parse(fs.readFileSync(OUT, 'utf8'))
  let freed = 0
  let n = 0
  manifest.files = manifest.files.filter((f) => {
    if (!deleted.includes(f.path) || !f.path.startsWith('/assets/') || f.uses.length || slots.includes(`'${f.path}'`) || written.includes(f.path)) return true
    for (const p of [f.path, ...(f.cuts || [])]) fs.rmSync(path.join('public', path.normalize(p)), { force: true })
    freed += f.size
    n++
    return false
  })
  if (n) fs.writeFileSync(OUT, JSON.stringify(manifest, null, 1) + '\n')
  console.log(`deleted files: ${n} left out, ${(freed / 1048576).toFixed(1)} MB lighter`)
} catch (e) {
  console.log('deleted files: could not read the list, keeping everything.', e.message)
} finally {
  await db.end().catch(() => {})
}
