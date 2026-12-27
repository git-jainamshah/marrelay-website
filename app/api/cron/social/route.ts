import { NextRequest, NextResponse } from 'next/server'
import { IS_LIVE } from '@/lib/careers-store'
import { nextDue, takeToday } from '@/lib/social-posts'
import { publish } from '@/lib/social-publish'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Once a day (vercel.json): sends the approved post that is due. Vercel signs the call with CRON_SECRET. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const id = await nextDue()
  // preview copies share the live database, so they must not use up the day
  if (!id || !IS_LIVE || !(await takeToday())) return NextResponse.json({ ok: true, sent: null })
  const r = await publish(id, ['approved'])
  return NextResponse.json('error' in r ? { ok: false, error: r.error } : { ok: r.post.status === 'posted', sent: id })
}
