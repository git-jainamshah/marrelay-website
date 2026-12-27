/**
 * "Delete my data" requests, from /data-deletion to Admin > Deletion requests. Server only.
 *
 * People are found by their email address, which they prove is theirs by pressing a button in
 * the email we send. From their enquiry we follow the random visit number to the pages they
 * viewed, so nobody has to know or look up an id. A matching phone number is only suggested:
 * it was not proven, and people share phones.
 */
import { randomBytes } from 'crypto'
import { ensureDb } from '@/lib/admin/db'
import { getPool, q, q1, run } from '@/lib/admin/pg'
import { ensureCareersTables } from '@/lib/careers-store'

export type RequestStatus = 'new' | 'confirmed' | 'done' | 'closed'
export type DataRequest = {
  id: number; ref: string; name: string | null; email: string; phone: string | null; social: string | null; visitor_id: string | null
  status: RequestStatus; created_at: string; confirmed_at: string | null; confirmed_how: string | null
  done_at: string | null; done_by: string | null; result: Result | null; told: boolean
}
export type Result = { deleted: [string, number][]; kept: [string, number][]; note?: string }

let ready: Promise<unknown> | null = null
async function ensure() {
  await ensureDb()
  await ensureCareersTables()
  await (ready ??= run(`CREATE TABLE IF NOT EXISTS data_requests (
    id SERIAL PRIMARY KEY, ref TEXT NOT NULL UNIQUE, name TEXT, email TEXT NOT NULL, phone TEXT, social TEXT, visitor_id TEXT, token TEXT,
    status TEXT NOT NULL DEFAULT 'new', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), confirmed_at TIMESTAMPTZ, confirmed_how TEXT,
    done_at TIMESTAMPTZ, done_by TEXT, result JSONB, told BOOLEAN NOT NULL DEFAULT false)`).catch((e) => { ready = null; throw e }))
}

const COLS = 'id, ref, name, email, phone, social, visitor_id, status, created_at, confirmed_at, confirmed_how, done_at, done_by, result, told'
const mail = 'lower(trim(email)) = $1'
const tail = (phone?: string | null) => (phone ?? '').replace(/\D/g, '').slice(-10)

/** Null when this address already has an open request from today, so nobody can flood someone's inbox. */
export async function addRequest(r: { name: string; email: string; phone: string; social: string; visitorId: string }) {
  await ensure()
  if (await q1("SELECT 1 FROM data_requests WHERE email = $1 AND status IN ('new', 'confirmed') AND created_at > now() - interval '24 hours'", [r.email])) return null
  if (Number((await q1<{ c: string }>("SELECT COUNT(*) AS c FROM data_requests WHERE created_at > now() - interval '1 hour'"))?.c) >= 40) throw new Error('Too many requests this hour.')
  const ref = `DR-${randomBytes(4).toString('hex').toUpperCase()}`
  const token = randomBytes(24).toString('hex')
  await run('INSERT INTO data_requests (ref, name, email, phone, social, visitor_id, token) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [ref, r.name, r.email, r.phone || null, r.social || null, r.visitorId || null, token])
  return { ref, token }
}

/** The button in the email. Works once; pressing it again is harmless. */
export async function confirmRequest(token: string): Promise<{ ref: string; first: boolean } | null> {
  await ensure()
  const now = await q1<{ ref: string }>("UPDATE data_requests SET status = 'confirmed', confirmed_at = now(), confirmed_how = 'email' WHERE token = $1 AND status = 'new' RETURNING ref", [token])
  if (now) return { ref: now.ref, first: true }
  const before = await q1<{ ref: string }>('SELECT ref FROM data_requests WHERE token = $1', [token])
  return before ? { ref: before.ref, first: false } : null
}

export async function listRequests(): Promise<DataRequest[]> {
  await ensure()
  return q<DataRequest>(`SELECT ${COLS} FROM data_requests ORDER BY id DESC LIMIT 500`)
}
export async function getRequest(id: number) {
  await ensure()
  return q1<DataRequest>(`SELECT ${COLS} FROM data_requests WHERE id = $1`, [id])
}
export const confirmByHand = (id: number, by: string) =>
  run("UPDATE data_requests SET status = 'confirmed', confirmed_at = now(), confirmed_how = $2 WHERE id = $1 AND status = 'new'", [id, by])
/** Not theirs, or sent twice: nothing is deleted, and we keep no more than a masked address. */
export const closeRequest = (id: number, by: string) =>
  run(`UPDATE data_requests SET status = 'closed', done_at = now(), done_by = $2, ${FORGET} WHERE id = $1 AND status IN ('new', 'confirmed')`, [id, by])

/** What is left of a request once it is over: the reference, the dates and a masked address, as proof. */
const FORGET = "email = left(email, 1) || '***@' || split_part(email, '@', 2), name = NULL, phone = NULL, social = NULL, visitor_id = NULL, token = NULL"
export const forgetRequester = (id: number) => run(`UPDATE data_requests SET told = true, ${FORGET} WHERE id = $1 AND status = 'done' AND NOT told`, [id])

type Db = { query: (sql: string, params?: any[]) => Promise<{ rows: any[]; rowCount: number | null }> }
type Extra = { leads: number[]; applicants: number[] }

async function locate(db: Db, r: DataRequest, extra: Extra) {
  const rows = async (sql: string, params: unknown[]) => (await db.query(sql, params as any[])).rows
  const digits = tail(r.phone)
  const samePhone = "right(regexp_replace(coalesce(phone, ''), '\\D', '', 'g'), 10) = $2"
  const people = async (table: 'leads' | 'job_applicants', cols: string) => ({
    sure: await rows(`SELECT ${cols} FROM ${table} WHERE ${mail} ORDER BY id`, [r.email]),
    maybe: digits.length === 10 ? await rows(`SELECT ${cols} FROM ${table} WHERE NOT ${mail} AND ${samePhone} ORDER BY id`, [r.email, digits]) : [],
  })
  const leads = await people('leads', 'id, public_id, name, email, company, created_at')
  const applicants = await people('job_applicants', 'id, name, email, created_at')
  // only what was offered as "maybe" can be added by hand
  const leadIds = [...leads.sure, ...leads.maybe.filter((l) => extra.leads.includes(l.id))].map((l) => l.id)
  const applicantIds = [...applicants.sure, ...applicants.maybe.filter((l) => extra.applicants.includes(l.id))].map((l) => l.id)

  const trail = await rows('SELECT session_id, ga_client_id FROM leads_marketing WHERE lead_id = ANY($1::int[])', [leadIds])
  const sessions = trail.map((t) => t.session_id).filter(Boolean)
  const visitors = (await rows('SELECT DISTINCT visitor_id FROM page_views WHERE session_id = ANY($1::text[]) AND visitor_id IS NOT NULL', [sessions])).map((v) => v.visitor_id)
  if (r.visitor_id) visitors.push(r.visitor_id)
  const visit = '(session_id = ANY($1::text[]) OR visitor_id = ANY($2::text[]))'
  const count = async (sql: string, params: unknown[]) => Number((await rows(`SELECT COUNT(*)::int AS c FROM ${sql}`, params))[0]?.c) || 0

  const clients = await rows(`SELECT id, name, company, (SELECT COUNT(*)::int FROM invoices i WHERE i.client_id = clients.id) AS invoices FROM clients WHERE ${mail}`, [r.email])
  return {
    leads, applicants, leadIds, applicantIds, sessions, visitors, visit,
    clientIds: clients.filter((c) => !c.invoices).map((c) => c.id),
    keptClients: clients.filter((c) => c.invoices),
    gaIds: [...new Set(trail.map((t) => t.ga_client_id).filter(Boolean))] as string[],
    views: await count(`page_views WHERE ${visit}`, [sessions, visitors]),
    forms: await count(`form_events WHERE ${visit}`, [sessions, visitors]),
    notes: await count('lead_notes WHERE lead_id = ANY($1::int[])', [leadIds]),
  }
}

export type Found = {
  leads: Awaited<ReturnType<typeof locate>>['leads']; applicants: Awaited<ReturnType<typeof locate>>['applicants']
  clients: number; keptInvoices: number; views: number; forms: number; notes: number; gaIds: string[]
}
/** What we hold about them, before anything is deleted. */
export async function findFor(r: DataRequest): Promise<Found> {
  const f = await locate(getPool() as Db, r, { leads: [], applicants: [] })
  return { leads: f.leads, applicants: f.applicants, clients: f.clientIds.length, keptInvoices: f.keptClients.reduce((n, c) => n + c.invoices, 0), views: f.views, forms: f.forms, notes: f.notes, gaIds: f.gaIds }
}

/** Deletes everything in one go: if any part fails, nothing is deleted. */
export async function deleteFor(id: number, by: string, extra: Extra): Promise<{ request: DataRequest; result: Result } | null> {
  await ensure()
  const db = await getPool().connect()
  try {
    await db.query('BEGIN')
    const r = (await db.query(`SELECT ${COLS} FROM data_requests WHERE id = $1 AND status = 'confirmed' FOR UPDATE`, [id])).rows[0] as DataRequest | undefined
    if (!r) { await db.query('ROLLBACK'); return null }
    const f = await locate(db as Db, r, extra)
    const drop = async (sql: string, params: unknown[]) => (await db.query(`DELETE FROM ${sql}`, params as any[])).rowCount ?? 0

    const views = (await drop(`page_views WHERE ${f.visit}`, [f.sessions, f.visitors])) + (await drop(`form_events WHERE ${f.visit}`, [f.sessions, f.visitors]))
    // everything attached to an enquiry goes before the enquiry itself
    await drop('notifications WHERE lead_id = ANY($1::int[]) OR note_id IN (SELECT id FROM lead_notes WHERE lead_id = ANY($1::int[]))', [f.leadIds])
    await drop('lead_note_mentions WHERE lead_id = ANY($1::int[])', [f.leadIds])
    const notes = await drop('lead_notes WHERE lead_id = ANY($1::int[])', [f.leadIds])
    await drop('leads_offline WHERE lead_id = ANY($1::int[])', [f.leadIds])
    await drop('leads_marketing WHERE lead_id = ANY($1::int[])', [f.leadIds])
    const leads = await drop('leads WHERE id = ANY($1::int[])', [f.leadIds])
    const applicants = await drop('job_applicants WHERE id = ANY($1::int[])', [f.applicantIds])
    await drop('client_projects WHERE client_id = ANY($1::int[])', [f.clientIds])
    const clients = await drop('clients WHERE id = ANY($1::int[])', [f.clientIds])

    const some = (list: [string, number][]) => list.filter(([, n]) => n > 0)
    const result: Result = {
      deleted: some([['Enquiries', leads], ['Notes on them', notes], ['Job applications', applicants], ['Client records', clients], ['Visits to our website', views]]),
      kept: some([['Invoices, which tax law tells us to keep', f.keptClients.reduce((n, c) => n + c.invoices, 0)]]),
    }
    await db.query("UPDATE data_requests SET status = 'done', done_at = now(), done_by = $2, result = $3 WHERE id = $1", [id, by, JSON.stringify(result)])
    await db.query('COMMIT')
    return { request: r, result }
  } catch (e) {
    await db.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    db.release()
  }
}

/** For the red dot in the admin menu. */
export async function countOpenRequests(): Promise<number> {
  try { return Number((await q1<{ c: number }>("SELECT COUNT(*)::int AS c FROM data_requests WHERE status = 'confirmed'"))?.c) || 0 } catch { return 0 }
}
