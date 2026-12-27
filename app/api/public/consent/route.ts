import { NextRequest, NextResponse } from 'next/server'
import { CONSENT_COOKIE, CONSENT_PATTERN, consentMaxAge } from '@/lib/consent'
import { REGION_COOKIE, REGIONS, regionFor, type ConsentRegion } from '@/lib/consent-region'
import { CONSENT_COUNTS, countConsent } from '@/lib/consent-stats'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BOT = /bot|crawler|spider|crawling|slurp|headless|lighthouse|pingdom|semrush|ahrefs|monitoring/i

/**
 * Sets the visitor's own choice from the server, so Safari keeps it, and adds one to
 * the tally for their country. The tally holds no trace of who it was.
 */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null)
  const value = b?.value
  const choice = typeof value === 'string' && CONSENT_PATTERN.test(value)
  const what = CONSENT_COUNTS.find((c) => c === b?.what)
  if (!choice && what !== 'shown') return NextResponse.json({ ok: false }, { status: 400 })

  if (what && !BOT.test(req.headers.get('user-agent') || '')) {
    const country = (req.headers.get('x-vercel-ip-country') || '').slice(0, 2).toUpperCase()
    const sub = (req.headers.get('x-vercel-ip-country-region') || '').slice(0, 3).toUpperCase()
    const [rules, gpc] = (req.cookies.get(REGION_COOKIE)?.value ?? '').split('.')
    try {
      await countConsent(what, {
        country, area: country === 'CA' || country === 'US' ? sub : '',
        rules: (REGIONS as string[]).includes(rules) ? (rules as ConsentRegion) : regionFor(country, sub), gpc: gpc === '1',
      })
    } catch { /* counting must never get in the way of a choice */ }
  }

  const res = NextResponse.json({ ok: true })
  if (choice) {
    res.cookies.set(CONSENT_COOKIE, value, {
      path: '/', maxAge: consentMaxAge(value), sameSite: 'lax', secure: req.nextUrl.protocol === 'https:',
    })
  }
  return res
}
