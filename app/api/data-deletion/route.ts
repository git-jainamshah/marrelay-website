import { NextRequest, NextResponse } from 'next/server'
import { EMAIL_RE, normalizeEmail, tidy } from '@/lib/form-validate'
import { addRequest } from '@/lib/privacy-requests'
import { mailReceived } from '@/lib/privacy-mail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// naive rate limit: 5 requests / hour / IP
const hits = new Map<string, number[]>()

/** A request to be deleted. Always the same answer, so nobody can use it to test whose address we know. */
export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim()
  const recent = (hits.get(ip) ?? []).filter((t) => Date.now() - t < 3600_000)
  if (recent.length >= 5) return NextResponse.json({ error: 'Too many requests. Please email us instead.' }, { status: 429 })

  const b = await req.json().catch(() => null)
  if (!b || typeof b !== 'object') return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  if (b.website) return NextResponse.json({ ok: true })
  const first = tidy(b.first).slice(0, 60)
  const last = tidy(b.last).slice(0, 60)
  const email = normalizeEmail(b.email).slice(0, 200)
  // the name is repeated in an email to an address we have not checked yet, so it has to be a name
  if (!first || !last || /[<>:/@]|\w\.\w/.test(first + last) || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Please add your name and a full email address.' }, { status: 400 })
  }
  hits.set(ip, [...recent, Date.now()])

  const name = `${first} ${last}`
  try {
    const made = await addRequest({
      name, email, phone: tidy(b.phone).slice(0, 40), social: tidy(b.social).slice(0, 100),
      visitorId: /^[a-z0-9]{16,40}$/i.test(String(b.visitorId)) ? String(b.visitorId) : '',
    })
    if (made) await mailReceived({ ...made, name, email }).catch((e) => console.error('deletion request saved, email not sent:', e instanceof Error ? e.message : e))
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('deletion request not saved:', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Could not save your request.' }, { status: 500 })
  }
}
