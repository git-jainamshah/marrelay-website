import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/admin/db'
import { requireEditor } from '@/lib/admin/auth'
import { APPLICANT_STATUSES, deleteApplicant, setApplicantStatus } from '@/lib/careers-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const { status } = await req.json().catch(() => ({}))
  if (!APPLICANT_STATUSES.includes(status)) return NextResponse.json({ error: 'Unknown status.' }, { status: 400 })
  await setApplicantStatus(Number(params.id) || 0, status)
  return NextResponse.json({ ok: true })
}

/** Permanent, so a deletion request can be honoured in full. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  await deleteApplicant(Number(params.id) || 0)
  await audit(auth.user.email, 'applicant_delete', params.id)
  return NextResponse.json({ ok: true })
}
