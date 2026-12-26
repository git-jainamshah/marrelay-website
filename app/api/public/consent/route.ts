import { NextRequest, NextResponse } from 'next/server'
import { CONSENT_COOKIE, CONSENT_PATTERN, consentMaxAge } from '@/lib/consent'

/** Sets the visitor's own choice from the server, so Safari keeps it. Stores nothing. */
export async function POST(req: NextRequest) {
  const value = (await req.json().catch(() => null))?.value
  if (typeof value !== 'string' || !CONSENT_PATTERN.test(value)) return NextResponse.json({ ok: false }, { status: 400 })
  const res = NextResponse.json({ ok: true })
  res.cookies.set(CONSENT_COOKIE, value, {
    path: '/', maxAge: consentMaxAge(value), sameSite: 'lax', secure: req.nextUrl.protocol === 'https:',
  })
  return res
}
