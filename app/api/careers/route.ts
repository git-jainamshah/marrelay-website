import { NextRequest, NextResponse } from 'next/server'
import { sendMail } from '@/lib/lead-alerts'
import { normalizeEmail, tidy, tidyMultiline, EMAIL_RE } from '@/lib/form-validate'
import { CAREERS_EMAIL, FIELDS, TYPES } from '@/lib/careers'
import { saveApplicant } from '@/lib/careers-store'
import { envLabel, isProduction } from '@/lib/env'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// naive rate limit: 5 submissions / hour / IP
const hits = new Map<string, number[]>()
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pick = (v: unknown, all: readonly string[]) => (Array.isArray(v) ? all.filter((x) => v.includes(x)) : [])

/** "Interested in working with us?": kept in Admin > Applicants and emailed to the studio, never mixed with the sales leads. */
export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim()
  const recent = (hits.get(ip) ?? []).filter((t) => Date.now() - t < 3600_000)
  if (recent.length >= 5) return NextResponse.json({ error: 'Too many submissions.' }, { status: 429 })
  hits.set(ip, [...recent, Date.now()])

  const b = await req.json().catch(() => null)
  if (!b || typeof b !== 'object') return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 })
  if (b.website) return NextResponse.json({ ok: true })

  const first = tidy(b.first).slice(0, 60)
  const last = tidy(b.last).slice(0, 60)
  const name = `${first} ${last}`
  const phone = tidy(b.phone).slice(0, 40)
  const email = normalizeEmail(String(b.email ?? '')).slice(0, 200)
  const location = tidy(b.location).slice(0, 160)
  const areas = pick(b.areas, FIELDS)
  const hours = pick(b.hours, TYPES)
  const remote = pick([b.remote], ['Yes', 'No'])[0]
  if (!first || !last || !EMAIL_RE.test(email) || phone.replace(/\D/g, '').length < 7 || !location || !remote || !areas.length || !hours.length || b.consent !== true) {
    return NextResponse.json({ error: 'Please fill in the starred fields.' }, { status: 400 })
  }

  // Kept first, so a mail problem cannot lose anyone.
  const saved = await saveApplicant({
    name, email, phone, location, areas: areas.join(', '), hours: hours.join(', '), remote,
    linkedin: tidy(b.linkedin).slice(0, 300), portfolio: tidy(b.portfolio).slice(0, 300), other: tidy(b.other).slice(0, 300),
    note: tidyMultiline(b.note).slice(0, 2000),
  })

  const rows: [string, string][] = [
    ['Name', name], ['Email', email], ['Phone', phone], ['Location', location], ['Areas', areas.join(', ')], ['Hours', hours.join(', ')],
    ['Fine with fully remote', remote], ['LinkedIn', tidy(b.linkedin).slice(0, 300)], ['Portfolio', tidy(b.portfolio).slice(0, 300)],
    ['Other link', tidy(b.other).slice(0, 300)], ['Note', tidyMultiline(b.note).slice(0, 2000)],
    ['Consent', `Given ${new Date().toISOString()}`],
  ]
  try {
    await sendMail({
      from: CAREERS_EMAIL, to: [CAREERS_EMAIL], replyTo: email,
      subject: `${isProduction ? '' : `[${envLabel}] `}Interested in working with us: ${name} (${areas.join(', ')})`,
      html: `<div style="font:15px/1.6 Arial,sans-serif;color:#0E0E0D"><p>Someone filled in the careers form. Reply to this email to answer them.</p><table cellpadding="6">${rows
        .filter(([, x]) => x)
        .map(([k, x]) => `<tr><td valign="top" style="color:#666">${k}</td><td>${esc(x).replace(/\n/g, '<br>')}</td></tr>`)
        .join('')}</table></div>`,
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('careers form not sent:', e instanceof Error ? e.message : e)
    if (saved) return NextResponse.json({ ok: true })
    return NextResponse.json({ error: 'Could not send.' }, { status: 502 })
  }
}
