import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/admin/db'
import { requireEditor } from '@/lib/admin/auth'
import { replyTo, waitingComments } from '@/lib/social-publish'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  return NextResponse.json(await waitingComments())
}

export async function POST(req: NextRequest) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const b = await req.json().catch(() => ({}))
  const text = String(b.text ?? '').trim()
  if (!['facebook', 'instagram'].includes(b.channel) || !/^[\d_]+$/.test(String(b.id)) || !text || text.length > 1000) return NextResponse.json({ error: 'Write a reply first.' }, { status: 400 })
  try {
    await replyTo(b.channel, String(b.id), text)
    await audit(auth.user.email, 'social_reply', `${b.channel} ${b.id}`)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'The reply was not sent.' }, { status: 502 })
  }
}
