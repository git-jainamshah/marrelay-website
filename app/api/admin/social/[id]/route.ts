import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/admin/db'
import { requireEditor } from '@/lib/admin/auth'
import { deletePost, savePost, undoEdit } from '@/lib/social-posts'
import { publish } from '@/lib/social-publish'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Ctx = { params: { id: string } }
const gone = () => NextResponse.json({ error: 'That is no longer possible for this post. Refresh to see where it is.' }, { status: 409 })

export async function PUT(req: NextRequest, { params }: Ctx) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const r = await savePost(params.id, await req.json().catch(() => ({})), auth.user.email)
  if ('error' in r) return NextResponse.json(r, { status: 400 })
  await audit(auth.user.email, 'social_update', params.id)
  return NextResponse.json({ ok: true })
}

/** `{ do: 'undo' }` puts the last wording back. `{ do: 'send' }` posts it now, or retries the networks that failed. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const b = await req.json().catch(() => ({}))
  if (b.do === 'undo') return (await undoEdit(params.id, auth.user.email)) ? NextResponse.json({ ok: true }) : gone()
  if (b.do !== 'send') return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
  await audit(auth.user.email, 'social_send', params.id)
  const r = await publish(params.id, ['approved', 'failed', 'posting'])
  return 'error' in r ? NextResponse.json(r, { status: 409 }) : NextResponse.json({ ok: true, post: r.post })
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  if (!(await deletePost(params.id))) return gone()
  await audit(auth.user.email, 'social_delete', params.id)
  return NextResponse.json({ ok: true })
}
