'use client'

import { useState, type FormEvent } from 'react'
import { local } from '@/analytics/storage'
import { trackFormFailed, trackFormSent } from '@/analytics/events'
import { checkEmail, normalizeEmail, tidy } from '@/lib/form-validate'

// counted only as "a request was sent": who asked is never passed to analytics
const ID = { formId: 'data-deletion-form', formType: 'privacy' }

/** The request form on /data-deletion. Asks only for what we need to find someone. */
export default function DeletionForm({ email: to }: { email: string }) {
  const [v, setV] = useState({ first: '', last: '', email: '', phone: '', social: '', website: '' })
  const [tried, setTried] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')
  const [why, setWhy] = useState('')
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }))
  const bad = { first: !tidy(v.first), last: !tidy(v.last), email: checkEmail(v.email).status !== 'ok' }
  const cls = (k: keyof typeof bad) => `field${tried && bad[k] ? ' invalid' : ''}`

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setTried(true)
    const gap = (Object.keys(bad) as (keyof typeof bad)[]).find((k) => bad[k])
    if (gap) { document.getElementById(`d-${gap}`)?.focus(); return }
    setState('sending')
    // the random number this browser was given, if any, so its visits can be found too
    let visitorId = ''
    try { visitorId = local.getItem('mr_vid') || '' } catch { /* storage blocked */ }
    try {
      const r = await fetch('/api/data-deletion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, email: normalizeEmail(v.email), visitorId }) })
      setWhy(r.ok ? '' : (await r.json().catch(() => ({}))).error || '')
      if (r.ok) trackFormSent(ID)
      else trackFormFailed({ ...ID, status: r.status })
      setState(r.ok ? 'done' : 'failed')
    } catch { setWhy(''); setState('failed') }
  }

  if (state === 'done') {
    return (
      <div className="lead-form v-wif v-lg-form" role="status" id="request">
        <h2>Check your email.</h2>
        <p>We sent a message to <b>{normalizeEmail(v.email)}</b>. Press the button in it to confirm, and we will take it from there. If it does not arrive in a few minutes, look in your spam folder or write to <a href={`mailto:${to}`}>{to}</a>.</p>
      </div>
    )
  }
  return (
    <form className="lead-form v-wif v-lg-form" noValidate onSubmit={submit} id="request">
      <h2>Your request</h2>
      <div className="form-row">
        <div className={cls('first')}>
          <label htmlFor="d-first">First name <span className="req">*</span></label>
          <input type="text" id="d-first" autoComplete="given-name" maxLength={60} value={v.first} onChange={set('first')} aria-invalid={tried && bad.first} />
          <span className="err">Please tell us your first name.</span>
        </div>
        <div className={cls('last')}>
          <label htmlFor="d-last">Last name <span className="req">*</span></label>
          <input type="text" id="d-last" autoComplete="family-name" maxLength={60} value={v.last} onChange={set('last')} aria-invalid={tried && bad.last} />
          <span className="err">Please tell us your last name.</span>
        </div>
      </div>
      <div className={cls('email')}>
        <label htmlFor="d-email">The email address you gave us <span className="req">*</span></label>
        <input type="email" id="d-email" autoComplete="email" maxLength={200} value={v.email} onChange={set('email')} aria-invalid={tried && bad.email} />
        <span className="err">Please enter a full email address.</span>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="d-phone">Phone <span className="opt">(optional)</span></label>
          <input type="tel" id="d-phone" autoComplete="tel" maxLength={40} value={v.phone} onChange={set('phone')} />
        </div>
        <div className="field">
          <label htmlFor="d-social">Instagram or Facebook name <span className="opt">(optional)</span></label>
          <input type="text" id="d-social" autoCapitalize="none" spellCheck={false} maxLength={100} value={v.social} onChange={set('social')} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
        <label htmlFor="d-website">Website</label>
        <input type="text" id="d-website" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} />
      </div>
      {state === 'failed' && <p className="v-wif-no" role="alert">{why || 'That did not send.'} You can also write to <a href={`mailto:${to}?subject=${encodeURIComponent('Delete my data')}`}>{to}</a>.</p>}
      <button type="submit" className="btn btn-dark" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send my request'} <span aria-hidden="true">→</span></button>
      <p className="fine">We use these details only to handle this request.</p>
    </form>
  )
}
