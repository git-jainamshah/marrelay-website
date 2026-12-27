import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/admin/db'
import { requireAdmin, requireEditor } from '@/lib/admin/auth'
import { closeRequest, confirmByHand, deleteFor, findFor, forgetRequester, getRequest } from '@/lib/privacy-requests'
import { mailDone } from '@/lib/privacy-mail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type P = { params: { id: string } }

/** What we hold about this person. */
export async function GET(_req: NextRequest, { params }: P) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const r = await getRequest(Number(params.id) || 0)
  if (!r) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  return NextResponse.json({ request: r, found: r.status === 'new' || r.status === 'confirmed' ? await findFor(r) : null })
}

/** confirm (checked by hand), close (not theirs), delete, tell (send the final email again). Admins only. */
export async function POST(req: NextRequest, { params }: P) {
  const auth = await requireAdmin()
  if ('error' in auth) return auth.error
  const id = Number(params.id) || 0
  const b = await req.json().catch(() => ({}))
  const by = auth.user.email
  const r = await getRequest(id)
  if (!r) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  if (b.do === 'confirm') await confirmByHand(id, by)
  else if (b.do === 'close') await closeRequest(id, by)
  else if (b.do === 'delete' || b.do === 'tell') {
    const ids = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter(Number.isInteger) : [])
    let result = r.result
    if (b.do === 'delete') {
      const done = await deleteFor(id, by, { leads: ids(b.leads), applicants: ids(b.applicants) })
      if (!done) return NextResponse.json({ error: 'This request is not confirmed, or is already finished.' }, { status: 409 })
      result = done.result
    }
    if (!result || r.told || r.status === 'closed') return NextResponse.json({ error: 'There is nothing to send.' }, { status: 409 })
    // their details go only once they have been told
    try { await mailDone(r, result); await forgetRequester(id) } catch (e) { console.error('deletion done, email not sent:', e instanceof Error ? e.message : e) }
  } else return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })

  await audit(by, `data_request_${b.do}`, r.ref)
  return NextResponse.json({ request: await getRequest(id) })
}
