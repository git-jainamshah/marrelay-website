/**
 * Jobs and applicants in the database. Server only.
 *
 * Tables are created the first time the admin saves something, and nothing here
 * ever changes or drops an existing table. The public pages only read, and fall
 * back quietly when there is no database.
 */
import { isProduction } from '@/lib/env'
import { q, q1, run } from '@/lib/admin/pg'
import { CURRENCIES, FIELDS, JOB_TYPES, SAMPLE_ROLES, SETUPS, today, type Role } from '@/lib/careers'

/** The real public site. Vercel previews also run as production, so both are checked. */
export const IS_LIVE = isProduction && process.env.VERCEL_ENV === 'production'

export type JobStatus = 'draft' | 'open' | 'closed'
export type Job = { role: Role; status: JobStatus; updatedAt: string; updatedBy: string | null }
export type Applicant = {
  id: number; name: string; email: string; phone: string; location: string; areas: string; hours: string; remote: string
  linkedin: string; portfolio: string; other: string; note: string; status: ApplicantStatus; created_at: string
}
export const APPLICANT_STATUSES = ['new', 'contacted', 'shortlisted', 'not_now'] as const
export type ApplicantStatus = (typeof APPLICANT_STATUSES)[number]

let ready: Promise<unknown> | null = null
export function ensureCareersTables() {
  ready ??= (async () => {
    await run(`CREATE TABLE IF NOT EXISTS jobs (
      job_id TEXT PRIMARY KEY, status TEXT NOT NULL DEFAULT 'draft', data TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_by TEXT)`)
    await run(`CREATE TABLE IF NOT EXISTS job_applicants (
      id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, location TEXT, areas TEXT, hours TEXT, remote TEXT,
      linkedin TEXT, portfolio TEXT, other TEXT, note TEXT, status TEXT NOT NULL DEFAULT 'new',
      consent_at TIMESTAMPTZ NOT NULL DEFAULT now(), created_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
  })().catch((e) => { ready = null; throw e })
  return ready
}

type Row = { job_id: string; status: JobStatus; data: string; updated_at: string; updated_by: string | null }
const toJob = (r: Row): Job => ({ role: { ...(JSON.parse(r.data) as Role), id: r.job_id }, status: r.status, updatedAt: r.updated_at, updatedBy: r.updated_by })

/** Every job, newest first. Admin only. */
export async function listJobs(): Promise<Job[]> {
  await ensureCareersTables()
  return (await q<Row>('SELECT * FROM jobs ORDER BY job_id DESC')).map(toJob)
}

/** What visitors see: open, not past its deadline, and no test roles on the live site. */
export async function getOpenRoles(): Promise<Role[]> {
  let roles: Role[] = []
  let any = false
  try {
    const rows = await q<Row>('SELECT * FROM jobs ORDER BY job_id')
    any = rows.length > 0
    roles = rows.filter((r) => r.status === 'open').map((r) => toJob(r).role)
  } catch { /* no database, or no job added yet */ }
  if (!any) roles = SAMPLE_ROLES
  return roles.filter((r) => !(IS_LIVE && r.sample) && r.deadline >= today())
}

/** The next free number. Test roles hold MR-1001 to MR-1011. */
async function nextId(): Promise<string> {
  const ids = (await q<{ job_id: string }>('SELECT job_id FROM jobs')).map((r) => r.job_id)
  const n = [...ids, ...SAMPLE_ROLES.map((r) => r.id)].map((x) => Number(x.replace(/\D/g, '')) || 0)
  return `MR-${Math.max(1000, ...n) + 1}`
}

const str = (v: unknown, max = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const lines = (v: unknown, max = 30) => (Array.isArray(v) ? v : []).map((x) => str(x, 600)).filter(Boolean).slice(0, max)
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))

/** Cleans what the form sent. A draft may have gaps; an open job may not. */
export function readRole(b: any, status: JobStatus): { role: Omit<Role, 'id'> } | { error: string } {
  const one = <T extends string>(v: unknown, all: readonly T[]) => all.find((x) => x === v)
  const link = str(b?.applyUrl, 500)
  const role = {
    title: str(b?.title, 120), field: one(b?.field, FIELDS) ?? FIELDS[0], type: one(b?.type, JOB_TYPES) ?? JOB_TYPES[0], setup: one(b?.setup, SETUPS) ?? SETUPS[0],
    city: str(b?.city, 80), province: str(b?.province, 80), country: str(b?.country, 80), summary: str(b?.summary, 240),
    description: lines(b?.description, 8),
    duties: (Array.isArray(b?.duties) ? b.duties : []).map((d: any) => ({ t: str(d?.t, 80), items: lines(d?.items) })).filter((d: { t: string; items: string[] }) => d.t || d.items.length).slice(0, 8),
    qualifications: lines(b?.qualifications), plus: lines(b?.plus),
    pay: { min: Math.max(0, Number(b?.pay?.min) || 0), max: Math.max(0, Number(b?.pay?.max) || 0), per: b?.pay?.per === 'hour' ? 'hour' as const : 'year' as const, currency: one(b?.pay?.currency, CURRENCIES) ?? 'CAD' as const },
    posted: isDate(str(b?.posted)) ? str(b.posted) : today(), deadline: isDate(str(b?.deadline)) ? str(b.deadline) : '',
    vacancy: b?.vacancy !== false, ...(link ? { applyUrl: link } : {}), ...(b?.sample === true ? { sample: true } : {}),
  }
  if (!role.title) return { error: 'Give the job a title.' }
  if (link && !/^https:\/\/[^\s]+\.[^\s]+/.test(link)) return { error: 'The outside apply link must start with https://' }
  if (status === 'open') {
    const gaps = [
      !role.city && 'city', !role.province && 'province or state', !role.country && 'country', !role.summary && 'one-line summary',
      !role.description.length && 'about the role', !role.duties.some((d: { items: string[] }) => d.items.length) && 'what they will do', !role.qualifications.length && 'what they need',
      !(role.pay.min > 0 && role.pay.max >= role.pay.min) && 'pay range (lowest, then highest)', !role.deadline && 'last day to apply',
    ].filter(Boolean)
    if (gaps.length) return { error: `Before it can go live, add: ${gaps.join(', ')}.` }
    if (role.deadline < today()) return { error: 'The last day to apply has passed. Choose a later date.' }
  }
  return { role }
}

export async function saveJob(id: string | null, role: Omit<Role, 'id'>, status: JobStatus, by: string): Promise<string | null> {
  await ensureCareersTables()
  const data = JSON.stringify(role)
  if (id) {
    const n = await run('UPDATE jobs SET data = $1, status = $2, updated_at = now(), updated_by = $3 WHERE job_id = $4', [data, status, by, id])
    return n ? id : null
  }
  // two people adding at once would pick the same number: the second one tries again
  for (let i = 0; i < 5; i++) {
    const next = await nextId()
    if (await run('INSERT INTO jobs (job_id, status, data, updated_by) VALUES ($1, $2, $3, $4) ON CONFLICT (job_id) DO NOTHING', [next, status, data, by])) return next
  }
  throw new Error('Could not number the job.')
}

export async function deleteJob(id: string) {
  await ensureCareersTables()
  return run('DELETE FROM jobs WHERE job_id = $1', [id])
}

/** Puts the test roles in the table so they can be tried in the admin. Never on a production database. */
export async function addSamples(by: string) {
  if (isProduction) return 0
  await ensureCareersTables()
  let n = 0
  for (const { id, ...role } of SAMPLE_ROLES) {
    n += await run("INSERT INTO jobs (job_id, status, data, updated_by) VALUES ($1, 'open', $2, $3) ON CONFLICT (job_id) DO NOTHING", [id, JSON.stringify(role), by])
  }
  return n
}

/** False when there is no database to keep it in; the email still goes out. */
export async function saveApplicant(a: Omit<Applicant, 'id' | 'status' | 'created_at'>): Promise<boolean> {
  try {
    await ensureCareersTables()
    const k = ['name', 'email', 'phone', 'location', 'areas', 'hours', 'remote', 'linkedin', 'portfolio', 'other', 'note'] as const
    await run(`INSERT INTO job_applicants (${k.join(', ')}) VALUES (${k.map((_, i) => `$${i + 1}`).join(', ')})`, k.map((x) => a[x]))
    return true
  } catch (e) {
    console.error('applicant not saved:', e instanceof Error ? e.message : e)
    return false
  }
}

export async function listApplicants(): Promise<Applicant[]> {
  await ensureCareersTables()
  return q<Applicant>('SELECT * FROM job_applicants ORDER BY id DESC LIMIT 1000')
}
export const setApplicantStatus = (id: number, s: ApplicantStatus) => run('UPDATE job_applicants SET status = $1 WHERE id = $2', [s, id])
export const deleteApplicant = (id: number) => run('DELETE FROM job_applicants WHERE id = $1', [id])
export async function countNewApplicants(): Promise<number> {
  try { return Number((await q1<{ c: number }>("SELECT COUNT(*)::int AS c FROM job_applicants WHERE status = 'new'"))?.c) || 0 } catch { return 0 }
}
