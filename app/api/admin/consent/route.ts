import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/admin/auth'
import { consentReport } from '@/lib/consent-stats'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Answers to the cookie banner, by place. Counts only. */
export async function GET(req: NextRequest) {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  const days = Math.min(400, Math.max(1, Number(req.nextUrl.searchParams.get('days')) || 30))
  return NextResponse.json({ rows: await consentReport(days) })
}
