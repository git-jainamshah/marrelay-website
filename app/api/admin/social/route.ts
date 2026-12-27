import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/admin/db'
import { requireEditor, requireUser } from '@/lib/admin/auth'
import { IS_LIVE } from '@/lib/careers-store'
import { SITE_URL } from '@/lib/env'
import { addStarters, approveAll, listPosts, pauseAll, savePost, today } from '@/lib/social-posts'
import { missingFor } from '@/lib/social-publish'
import { CHANNELS } from '@/lib/social-types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  const missing = Object.fromEntries(CHANNELS.map((c) => [c, missingFor(c)]))
  return NextResponse.json({ posts: await listPosts(), missing, cron: !!process.env.CRON_SECRET, live: IS_LIVE, site: SITE_URL, today: today() })
}

/** Adds a post, or acts on the whole queue with `{ do: 'starters' | 'approve' | 'pause' }`. */
export async function POST(req: NextRequest) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const by = auth.user.email
  const b = await req.json().catch(() => ({}))
  const all = { starters: addStarters, approve: approveAll, pause: pauseAll }[b.do as string]
  if (all) {
    const count = await all(by)
    await audit(by, `social_${b.do}`, String(count))
    return NextResponse.json({ ok: true, count })
  }
  const r = await savePost(null, b, by)
  if ('error' in r) return NextResponse.json(r, { status: 400 })
  await audit(by, 'social_create', r.id)
  return NextResponse.json({ ok: true, id: r.id })
}
