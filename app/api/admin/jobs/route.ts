import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { audit, ensureDb } from '@/lib/admin/db'
import { requireEditor, requireUser } from '@/lib/admin/auth'
import { addSamples, listJobs, readRole, saveJob, type JobStatus } from '@/lib/careers-store'
import { isProduction } from '@/lib/env'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const STATUSES: JobStatus[] = ['draft', 'open', 'closed']
const refresh = () => { revalidatePath('/careers'); revalidatePath('/careers/[id]', 'page') }

export async function GET() {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  await ensureDb()
  return NextResponse.json({ jobs: await listJobs(), canAddSamples: !isProduction })
}

/** Adds a job, or `{ samples: true }` to load the test jobs (never on production). */
export async function POST(req: NextRequest) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const b = await req.json().catch(() => ({}))
  if (b.samples) {
    const added = await addSamples(auth.user.email)
    refresh()
    return NextResponse.json({ ok: true, added })
  }
  const status = STATUSES.includes(b.status) ? (b.status as JobStatus) : 'draft'
  const r = readRole(b.role, status)
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: 400 })
  const id = await saveJob(null, r.role, status, auth.user.email)
  await audit(auth.user.email, 'job_create', `${id} ${r.role.title}`)
  refresh()
  return NextResponse.json({ ok: true, id })
}
