import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { audit } from '@/lib/admin/db'
import { requireEditor } from '@/lib/admin/auth'
import { deleteJob, readRole, saveJob, type JobStatus } from '@/lib/careers-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const refresh = () => { revalidatePath('/careers'); revalidatePath('/careers/[id]', 'page') }

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const b = await req.json().catch(() => ({}))
  if (!['draft', 'open', 'closed'].includes(b.status)) return NextResponse.json({ error: 'Unknown status.' }, { status: 400 })
  const r = readRole(b.role, b.status as JobStatus)
  if ('error' in r) return NextResponse.json({ error: r.error }, { status: 400 })
  if (!(await saveJob(params.id, r.role, b.status, auth.user.email))) return NextResponse.json({ error: 'That job no longer exists.' }, { status: 404 })
  await audit(auth.user.email, 'job_update', `${params.id} ${b.status}`)
  refresh()
  return NextResponse.json({ ok: true, id: params.id })
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  await deleteJob(params.id)
  await audit(auth.user.email, 'job_delete', params.id)
  refresh()
  return NextResponse.json({ ok: true })
}
