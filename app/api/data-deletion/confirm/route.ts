import { NextRequest, NextResponse } from 'next/server'
import { confirmRequest } from '@/lib/privacy-requests'
import { mailConfirmed } from '@/lib/privacy-mail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Needs a press on the page, not just a visit: mail scanners open every link they see. */
export async function POST(req: NextRequest) {
  const token = String((await req.json().catch(() => null))?.token ?? '')
  if (!/^[a-f0-9]{48}$/.test(token)) return NextResponse.json({ error: 'This link is not complete.' }, { status: 400 })
  const r = await confirmRequest(token).catch(() => undefined)
  if (r === undefined) return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  if (!r) return NextResponse.json({ error: 'This link has expired or was already used.' }, { status: 404 })
  if (r.first) await mailConfirmed(r.ref).catch((e) => console.error('confirmation notice not sent:', e instanceof Error ? e.message : e))
  return NextResponse.json({ ok: true, ref: r.ref })
}
