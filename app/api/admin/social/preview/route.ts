import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/admin/auth'
import { readDraft } from '@/lib/social-posts'
import { renderCard } from '@/lib/social-card'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** The graphic for wording that has not been saved yet. */
export async function POST(req: NextRequest) {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  const r = readDraft({ ...(await req.json().catch(() => ({}))), caption: '-', link: '', channels: ['linkedin'] })
  if ('error' in r) return NextResponse.json(r, { status: 400 })
  return new Response(new Uint8Array(await renderCard(r.draft)), { headers: { 'Content-Type': 'image/jpeg' } })
}
