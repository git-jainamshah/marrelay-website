import { NextRequest, NextResponse } from 'next/server'
import { CONSENT_COOKIE, CONSENT_MAX_AGE, CONSENT_VERSION } from '@/lib/consent'

/** Sets the visitor's own choice from the server, so Safari keeps it six months. Stores nothing. */
export async function POST(req: NextRequest) {
  const c = await req.json().catch(() => null)
  if (typeof c?.analytics !== 'boolean' || typeof c?.marketing !== 'boolean') return NextResponse.json({ ok: false }, { status: 400 })
  const res = NextResponse.json({ ok: true })
  res.cookies.set(CONSENT_COOKIE, `${CONSENT_VERSION}.${c.analytics ? 1 : 0}${c.marketing ? 1 : 0}`, {
    path: '/', maxAge: CONSENT_MAX_AGE, sameSite: 'lax', secure: req.nextUrl.protocol === 'https:',
  })
  return res
}
