'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { getConsent } from '@/lib/consent'
import { getTrafficData } from '@/analytics/traffic-identification'
import { trackFormView, trackFormStart, trackFormError, trackFormFailed, trackLead } from '@/analytics/events'
import { createFormTracker } from '@/lib/form-funnel'
import PhoneField from '@/components/forms/PhoneField'
import { DEFAULT_COUNTRY, isValidEmail, normalizeEmail, isValidPhone, toStoredPhone } from '@/lib/form-validate'
import { joinName } from '@/lib/names'

type PromoCfg = {
  enabled: boolean
  template: 'copy' | 'picture' | 'signup'
  title: string
  body: string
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
  const [emailErr, setEmailErr] = useState(false)
  const [sent, setSent] = useState(false)
  const [consent, setConsent] = useState(false)
  const [consentErr, setConsentErr] = useState(false)
  const [phoneErr, setPhoneErr] = useState(false)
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

  useEffect(() => {
    if (!asked) return
    fetch('/api/public/site-config')
      .then((r) => r.json())
      .then((d) => {
        const c: PromoCfg | null = d.promoBanner
        if (!c?.enabled) return
        if (c.frequency === 'once-per-session' && sessionStorage.getItem(SEEN_KEY)) return
        setCfg(c)
        const t = setTimeout(() => {
          setOpen(true)
          sessionStorage.setItem(SEEN_KEY, '1')
          if (c.template === 'signup') { trackFormView({ formId: 'promo-signup', formType: 'promo-banner', location: 'promo' }); funnel.view() }
        }, Math.max(0, (c.delaySeconds ?? 3) * 1000))
        return () => clearTimeout(t)
      })
      .catch(() => {})
  }, [funnel, asked])

  if (!cfg || !open) return null

  const ID = { formId: 'promo-signup', formType: 'promo-banner' }
  const failed = (field: string) => { trackFormError({ ...ID, errorFields: [field] }); funnel.error([field]) }

  async function submitSignup(e: React.FormEvent) {
    e.preventDefault()
    if (!isValidEmail(form.email)) {
      setEmailErr(true)
      failed('email')
      return
    }
    if (!isValidPhone(form.phone, country)) {
      setPhoneErr(true)
      failed('phone')
      return
    }
    if (!consent) {
      setConsentErr(true)
      failed('consent')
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
          firstName: form.firstName.trim(), lastName: form.lastName.trim(),
          email: normalizeEmail(form.email), phone: toStoredPhone(form.phone, country), company: form.company.trim(),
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
      if (d.leadId) await trackLead({ name: joinName(form.firstName, form.lastName), firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: normalizeEmail(form.email), phone: toStoredPhone(form.phone, country), formType: 'promo-banner', leadCountry: country, publicId: d.leadId, consent: true })
      if (d.leadId) funnel.success()
      setSent(true)
    } catch {
      setProblem('We could not reach the server. Please try again.')
      trackFormFailed({ ...ID, status: 0 })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={overlay} onClick={() => setOpen(false)} role="dialog" aria-modal="true">
      <div style={card} onClick={(e) => e.stopPropagation()}>
        <button onClick={() => setOpen(false)} style={closeBtn} aria-label="Close">
          <X size={18} />
        </button>

        {cfg.template === 'picture' && cfg.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={cfg.imageUrl} alt={cfg.title} style={{ width: '100%', borderRadius: 0, marginBottom: 18, display: 'block' }} />
        )}

        <h3 style={{ margin: '0 0 10px', fontSize: 28, fontWeight: 500, letterSpacing: '-.04em', lineHeight: 1.05 }}>{cfg.title}</h3>
        {cfg.body && <p style={{ margin: '0 0 18px', fontSize: 14, opacity: 0.75, lineHeight: 1.55 }}>{cfg.body}</p>}

        {cfg.template === 'signup' ? (
          sent ? (
            <p style={{ fontSize: 14, fontWeight: 600 }}>Thanks - you&apos;re on the list. Talk soon!</p>
          ) : (
            <form onSubmit={submitSignup} onFocusCapture={onFirstInteract}
              onBlurCapture={funnel.handlers.onBlurCapture} onChangeCapture={funnel.handlers.onChangeCapture}
              style={{ display: 'grid', gap: 10 }}>
              <div className="promo-names">
                <input required name="firstName" placeholder="First name" autoComplete="given-name" value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })} style={inputStyle} />
                <input required name="lastName" placeholder="Last name" autoComplete="family-name" value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })} style={inputStyle} />
              </div>
              <input required type="email" name="email" placeholder="Email address" value={form.email}
                onChange={(e) => { setForm({ ...form, email: e.target.value }); setEmailErr(false) }}
                style={{ ...inputStyle, ...(emailErr ? { borderColor: '#D7262C' } : null) }} />
              <PhoneField required name="phone" digits={form.phone} country={country}
                onChange={({ digits, country: c }) => { setForm({ ...form, phone: digits }); setCountry(c); setPhoneErr(false) }}
                inputStyle={phoneErr ? { ...inputStyle, borderColor: '#D7262C' } : inputStyle} />
              <input name="company" placeholder="Company (optional)" value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })} style={inputStyle} />
              {phoneErr && (
                <p style={{ color: '#c0392b', fontSize: 12.5, margin: 0 }}>Please enter a valid phone number.</p>
              )}
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, lineHeight: 1.45, color: '#444', cursor: 'pointer' }}>
                <input type="checkbox" name="consent" checked={consent}
                  onChange={(e) => { setConsent(e.target.checked); setConsentErr(false) }}
                  style={{ marginTop: 2, width: 15, height: 15, flexShrink: 0 }} />
                <span>
                  I consent to sharing my personal details and agree to the{' '}
                  <a href="/terms" target="_blank" style={{ textDecoration: 'underline' }}>Terms</a> and{' '}
                  <a href="/privacy" target="_blank" style={{ textDecoration: 'underline' }}>Privacy Policy</a>.
                </span>
              </label>
              {consentErr && (
                <p style={{ color: '#c0392b', fontSize: 12.5, margin: 0 }}>Please tick the consent box to sign up.</p>
              )}
              {problem && <p role="alert" style={{ color: '#c0392b', fontSize: 12.5, margin: 0 }}>{problem}</p>}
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
      </div>
    </div>
  )
}

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(10,10,9,.72)', backdropFilter: 'blur(8px)', zIndex: 9999,
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
}
const card: React.CSSProperties = {
  position: 'relative', background: '#fff', color: '#0E0E0D', borderRadius: 0,
  padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 24px 80px rgba(0,0,0,.35)',
}
const closeBtn: React.CSSProperties = {
  position: 'absolute', top: 12, right: 12, background: 'transparent', border: 0,
  cursor: 'pointer', color: '#666', padding: 6,
}
const inputStyle: React.CSSProperties = {
  border: 0, borderBottom: '1px solid #0E0E0D', borderRadius: 0, padding: '10px 0', fontSize: 16, background: 'transparent', outline: 'none',
}
const primaryBtn: React.CSSProperties = {
  background: '#0E0E0D', color: '#fff', borderRadius: 999, padding: '13px 22px',
  fontSize: 14, fontWeight: 400, border: 0, cursor: 'pointer', textDecoration: 'none', display: 'inline-block',
}
const secondaryBtn: React.CSSProperties = {
  background: 'transparent', color: '#0E0E0D', borderRadius: 999, padding: '13px 22px',
  fontSize: 14, fontWeight: 400, border: '1px solid #0E0E0D', cursor: 'pointer', textDecoration: 'none', display: 'inline-block',
}
