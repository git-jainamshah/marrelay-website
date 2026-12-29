'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { getConsent } from '@/lib/consent'
import { getTrafficData } from '@/analytics/traffic-identification'
import { trackFormView, trackFormStart, trackFormError, trackFormFailed, trackLead } from '@/analytics/events'
import { createFormTracker } from '@/lib/form-funnel'
import PhoneField from '@/components/forms/PhoneField'
import { DEFAULT_COUNTRY, normalizeEmail, toStoredPhone, checkName, checkEmail, checkPhone, tidy } from '@/lib/form-validate'
import { joinName } from '@/lib/names'
import { rimg } from '@/lib/img'

type PromoCfg = {
  enabled: boolean
  template: 'copy' | 'picture' | 'signup'
  title: string
  body: string
  /** The small line under the button: who and what the offer covers. */
  finePrint?: string
  imageUrl: string
  primaryLabel: string
  primaryHref: string
  secondaryLabel: string
  secondaryHref: string
  delaySeconds: number
  frequency: 'once-per-session' | 'every-visit'
}

const SEEN_KEY = 'marrelay_promo_seen'

export default function PromoBanner() {
  const [cfg, setCfg] = useState<PromoCfg | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', company: '' })
  const [country, setCountry] = useState(DEFAULT_COUNTRY)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const [consent, setConsent] = useState(false)
  const [consentErr, setConsentErr] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  // one question at a time: the pop-up waits for the cookie choice
  const [asked, setAsked] = useState(false)
  useEffect(() => {
    if (getConsent().decided) { setAsked(true); return }
    const done = () => setAsked(true)
    window.addEventListener('mr:consent', done)
    return () => window.removeEventListener('mr:consent', done)
  }, [])
  const startedRef = useRef(false)
  const funnel = useMemo(() => createFormTracker('promo-signup', 'promo-banner'), [])
  const onFirstInteract = () => {
    if (startedRef.current) return
    startedRef.current = true
    trackFormStart({ formId: 'promo-signup', formType: 'promo-banner' })
    funnel.start()
  }

  // Never over the legal pages. Someone who starts there sees the offer on the next page instead.
  const quiet = /^\/(privacy|terms|cookies|data-deletion)(\/|$)/.test(usePathname() ?? '')
  const shown = useRef(false)

  useEffect(() => {
    if (quiet) { setOpen(false); return }
    if (!asked || shown.current) return
    let off = false
    let t: ReturnType<typeof setTimeout> | undefined
    fetch('/api/public/site-config')
      .then((r) => r.json())
      .then((d) => {
        const c: PromoCfg | null = d.promoBanner
        if (off || !c?.enabled) return
        if (c.frequency === 'once-per-session' && sessionStorage.getItem(SEEN_KEY)) return
        setCfg(c)
        t = setTimeout(() => {
          shown.current = true
          setOpen(true)
          sessionStorage.setItem(SEEN_KEY, '1')
          if (c.template === 'signup') { trackFormView({ formId: 'promo-signup', formType: 'promo-banner', location: 'promo' }); funnel.view() }
        }, Math.max(0, (c.delaySeconds ?? 3) * 1000))
      })
      .catch(() => {})
    return () => { off = true; clearTimeout(t) }
  }, [funnel, asked, quiet])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!cfg || !open || quiet) return null

  const ID = { formId: 'promo-signup', formType: 'promo-banner' }

  // Same rules and wording as the site's other forms: quiet until a field is left or Send is pressed.
  const live = { first: checkName(form.firstName), last: checkName(form.lastName), email: checkEmail(form.email), phone: checkPhone(form.phone, country) }
  type Key = keyof typeof live
  const EMPTY: Record<Key, string> = { first: 'Please tell us your first name.', last: 'Please tell us your last name.', email: 'We need an email to reply to.', phone: '' }
  const show = (k: Key): { cls: string; note?: string; bad?: boolean } => {
    const s = live[k]
    if (s.status === 'idle') return tried && EMPTY[k] ? { cls: ' invalid', note: EMPTY[k], bad: true } : { cls: '' }
    if (s.status === 'error') return touched[k] || tried ? { cls: ' invalid', note: s.message, bad: true } : { cls: '' }
    return { cls: ' ok', note: s.message }
  }
  const view = { first: show('first'), last: show('last'), email: show('email'), phone: show('phone') }
  const touch = (k: Key) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }))
  const a11y = (k: Key) => ({ 'aria-required': true, 'aria-invalid': !!view[k].bad })
  const note = (k: Key) => view[k].note && <span className={`note${view[k].bad ? ' bad' : ''}`} role={view[k].bad ? 'alert' : undefined}>{view[k].note}</span>
  const field = (k: Key, label: string, input: React.ReactNode) => (
    <div className={`f${view[k].cls}`}>
      {input}
      <label htmlFor={`v-pop-${k}`}>{label} <i className="req">*</i></label>
      {note(k)}
    </div>
  )

  async function submitSignup(e: React.FormEvent) {
    e.preventDefault()
    setTried(true)
    setConsentErr(!consent)
    const bad: string[] = (['first', 'last', 'email'] as Key[]).filter((k) => live[k].status !== 'ok')
    if (live.phone.status === 'error') bad.push('phone')
    if (!consent) bad.push('consent')
    if (bad.length) {
      trackFormError({ ...ID, errorFields: bad })
      funnel.error(bad)
      document.getElementById(`v-pop-${bad[0]}`)?.focus()
      return
    }
    setBusy(true)
    setProblem('')
    funnel.snapshot((e.target as HTMLFormElement) || null)
    funnel.submit()
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: tidy(form.firstName), lastName: tidy(form.lastName),
          email: normalizeEmail(form.email), phone: toStoredPhone(form.phone, country), company: tidy(form.company),
          formType: 'promo-banner', sourcePage: window.location.pathname,
          consent: true,
          message: `Signed up via promo banner: ${cfg!.title}`,
          traffic: getTrafficData(),
        }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) {
        setProblem(d.error || 'Something went wrong. Please try again.')
        trackFormFailed({ ...ID, status: res.status })
        return
      }
      if (d.leadId) await trackLead({ name: joinName(form.firstName, form.lastName), firstName: tidy(form.firstName), lastName: tidy(form.lastName), email: normalizeEmail(form.email), phone: toStoredPhone(form.phone, country), formType: 'promo-banner', leadCountry: country, publicId: d.leadId, consent: true })
      if (d.leadId) funnel.success()
      setSent(true)
    } catch {
      setProblem('We could not reach the server. Please try again.')
      trackFormFailed({ ...ID, status: 0 })
    } finally {
      setBusy(false)
    }
  }

  const picture = cfg.template !== 'copy' && cfg.imageUrl ? cfg.imageUrl : ''
  const done = cfg.template === 'signup' && sent

  return (
    <div className="v-pop" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-labelledby="v-pop-t">
      <div className={`v-pop-card${picture ? ' pic' : ''}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="v-pop-x" onClick={() => setOpen(false)} aria-label="Close">
          <X size={18} />
        </button>

        {picture && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img className="v-pop-img" {...rimg(picture, '(max-width: 760px) 100vw, 400px')} alt="" />
        )}

        <div className="v-pop-in">
        <h3 id="v-pop-t">{done ? 'It’s yours.' : cfg.title}</h3>
        {done
          ? <p className="v-pop-b" role="status">We’ll be in touch within one business day to hear about your project.</p>
          : cfg.body && <p className="v-pop-b">{cfg.body}</p>}

        {cfg.template === 'signup' ? (
          sent ? null : (
            <form className="v-pop-f" noValidate onSubmit={submitSignup} onFocusCapture={onFirstInteract}
              onBlurCapture={funnel.handlers.onBlurCapture} onChangeCapture={funnel.handlers.onChangeCapture}>
              <div className="promo-names">
                {field('first', 'First name', <input id="v-pop-first" name="firstName" placeholder=" " autoComplete="given-name" value={form.firstName} {...a11y('first')}
                  onBlur={() => touch('first')} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />)}
                {field('last', 'Last name', <input id="v-pop-last" name="lastName" placeholder=" " autoComplete="family-name" value={form.lastName} {...a11y('last')}
                  onBlur={() => touch('last')} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />)}
              </div>
              {field('email', 'Email address', <input id="v-pop-email" type="email" name="email" placeholder=" " autoComplete="email" value={form.email} {...a11y('email')}
                onBlur={() => touch('email')} onChange={(e) => setForm({ ...form, email: e.target.value })} />)}
              <div className={`f${view.phone.cls}`}>
                <label className="sr-only" htmlFor="v-pop-phone">Phone (optional)</label>
                <PhoneField id="v-pop-phone" name="phone" digits={form.phone} country={country} placeholder="Phone (optional)"
                  status={view.phone.bad ? 'error' : view.phone.cls === ' ok' ? 'ok' : 'idle'}
                  onBlur={() => touch('phone')}
                  onChange={({ digits, country: c }) => { setForm({ ...form, phone: digits }); setCountry(c) }} />
                {note('phone')}
              </div>
              <div className="f">
                <input name="company" aria-label="Company (optional)" placeholder="Company (optional)" autoComplete="organization" value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </div>
              <div className={`f${consentErr ? ' invalid' : ''}`}>
                <label className="v-pop-ok">
                  <input id="v-pop-consent" type="checkbox" name="consent" checked={consent} aria-invalid={consentErr}
                    onChange={(e) => { setConsent(e.target.checked); setConsentErr(false) }} />
                  <span>
                    I consent to sharing my personal details and agree to the{' '}
                    <a href="/terms" target="_blank">Terms</a> and{' '}
                    <a href="/privacy" target="_blank">Privacy Policy</a>. <i className="req">*</i>
                  </span>
                </label>
                {consentErr && <span className="note bad" role="alert">Please tick the consent box so we can get back to you.</span>}
              </div>
              {problem && <p role="alert" className="note bad">{problem}</p>}
              <button disabled={busy} style={primaryBtn}>{busy ? 'Sending…' : cfg.primaryLabel || 'Sign up'}</button>
            </form>
          )
        ) : (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {cfg.primaryLabel && (
              <Link href={cfg.primaryHref || '/contact'} style={primaryBtn} onClick={() => setOpen(false)}>
                {cfg.primaryLabel}
              </Link>
            )}
            {cfg.secondaryLabel && (
              <Link href={cfg.secondaryHref || '/'} style={secondaryBtn} onClick={() => setOpen(false)}>
                {cfg.secondaryLabel}
              </Link>
            )}
          </div>
        )}
        {cfg.finePrint && !done && <p className="v-pop-fine">{cfg.finePrint}</p>}
        </div>
      </div>
    </div>
  )
}

const primaryBtn: React.CSSProperties = {
  background: '#0E0E0D', color: '#fff', borderRadius: 999, padding: '13px 22px',
  fontSize: 14, fontWeight: 400, border: 0, cursor: 'pointer', textDecoration: 'none', display: 'inline-block',
}
const secondaryBtn: React.CSSProperties = {
  background: 'transparent', color: '#0E0E0D', borderRadius: 999, padding: '13px 22px',
  fontSize: 14, fontWeight: 400, border: '1px solid #0E0E0D', cursor: 'pointer', textDecoration: 'none', display: 'inline-block',
}
