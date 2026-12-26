'use client'

import { FormEvent, useState } from 'react'
import { checkEmail, checkName, normalizeEmail, tidy, tidyMultiline } from '@/lib/form-validate'

const SETUPS = ['Remote', 'Hybrid', 'On-site']

/** Introduces a person to the studio by email. Kept apart from the sales leads on purpose. */
export default function InterestForm({ fields, types, email: to }: { fields: readonly string[]; types: readonly string[]; email: string }) {
  const [v, setV] = useState({ name: '', email: '', location: '', link: '', note: '', website: '' })
  const [areas, setAreas] = useState<string[]>([])
  const [hours, setHours] = useState<string[]>([])
  const [setup, setSetup] = useState<string[]>([])
  const [consent, setConsent] = useState(false)
  const [tried, setTried] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }))
  const flip = (list: string[], on: (n: string[]) => void, x: string) => on(list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

  const bad = {
    name: checkName(v.name).status !== 'ok',
    email: checkEmail(v.email).status !== 'ok',
    location: tidy(v.location).length < 2,
    areas: !areas.length,
    hours: !hours.length,
    consent: !consent,
  }
  const cls = (k: keyof typeof bad) => `field${tried && bad[k] ? ' invalid' : ''}`

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTried(true)
    const first = (Object.keys(bad) as (keyof typeof bad)[]).find((k) => bad[k])
    if (first) { document.getElementById(`w-${first}`)?.focus(); return }
    setState('sending')
    try {
      const r = await fetch('/api/careers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: tidy(v.name), email: normalizeEmail(v.email), location: tidy(v.location), link: tidy(v.link), note: tidyMultiline(v.note), website: v.website, areas, hours, setup, consent }),
      })
      setState(r.ok ? 'done' : 'failed')
    } catch {
      setState('failed')
    }
  }

  const fallback = `mailto:${to}?subject=${encodeURIComponent(`Interested in working with you - ${tidy(v.name)}`)}&body=${encodeURIComponent(
    [`Areas: ${areas.join(', ')}`, `Hours: ${hours.join(', ')}`, setup.length ? `Setup: ${setup.join(', ')}` : '', `Location: ${v.location}`, v.link ? `Work: ${v.link}` : '', '', v.note].filter((x, i) => x || i === 5).join('\n')
  )}`

  if (state === 'done') {
    return (
      <div className="lead-form v-wif" role="status">
        <h3>Thanks, {tidy(v.name).split(' ')[0]}.</h3>
        <p>We have your details. If something fits, we will email you.</p>
      </div>
    )
  }

  const chips = (id: string, all: readonly string[], list: string[], on: (n: string[]) => void) => (
    <div className="chips">
      {all.map((x, i) => (
        <label key={x} className={list.includes(x) ? 'checked' : undefined}>
          <input type="checkbox" id={i === 0 ? `w-${id}` : undefined} name={id} checked={list.includes(x)} onChange={() => flip(list, on, x)} />
          {x}
        </label>
      ))}
    </div>
  )

  return (
    <form className="lead-form v-wif" noValidate onSubmit={submit} id="careers-interest-form">
      <div className="form-row">
        <div className={cls('name')}>
          <label htmlFor="w-name">Full name <span className="req">*</span></label>
          <input type="text" id="w-name" name="name" autoComplete="name" value={v.name} onChange={set('name')} aria-invalid={tried && bad.name} />
          <span className="err">Please tell us your name.</span>
        </div>
        <div className={cls('email')}>
          <label htmlFor="w-email">Email <span className="req">*</span></label>
          <input type="email" id="w-email" name="email" autoComplete="email" value={v.email} onChange={set('email')} aria-invalid={tried && bad.email} />
          <span className="err">Please enter an email we can reply to.</span>
        </div>
      </div>
      <fieldset className={cls('areas')}>
        <legend>What can you help with? <span className="req">*</span></legend>
        {chips('areas', fields, areas, setAreas)}
        <span className="err">Pick at least one.</span>
      </fieldset>
      <fieldset className={cls('hours')}>
        <legend>Which hours suit you? <span className="req">*</span></legend>
        {chips('hours', types, hours, setHours)}
        <span className="err">Pick at least one.</span>
      </fieldset>
      <fieldset className="field">
        <legend>Where would you like to work? <span className="opt">(optional)</span></legend>
        {chips('setup', SETUPS, setup, setSetup)}
      </fieldset>
      <div className="form-row">
        <div className={cls('location')}>
          <label htmlFor="w-location">Your location <span className="req">*</span></label>
          <input type="text" id="w-location" name="location" placeholder="City, province, country" value={v.location} onChange={set('location')} aria-invalid={tried && bad.location} />
          <span className="err">Please tell us where you are based.</span>
        </div>
        <div className="field">
          <label htmlFor="w-link">Link to your work <span className="opt">(optional)</span></label>
          <input type="text" inputMode="url" id="w-link" name="link" placeholder="Portfolio or LinkedIn" value={v.link} onChange={set('link')} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="w-note">Anything else? <span className="opt">(optional)</span></label>
        <textarea id="w-note" name="note" rows={2} maxLength={2000} value={v.note} onChange={set('note')} />
      </div>
      <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
        <label htmlFor="w-website">Website</label>
        <input type="text" id="w-website" name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} />
      </div>
      <div className={cls('consent')}>
        <label htmlFor="w-consent" className="ok-box">
          <input type="checkbox" id="w-consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Marrelay may keep these details to contact me about work, as described in the <a href="/privacy" target="_blank">Privacy Policy</a>. <span className="req">*</span></span>
        </label>
        <span className="err">Please tick the box so we can keep your details.</span>
      </div>
      {state === 'failed' && (
        <p className="v-wif-no" role="alert">That did not send. <a href={fallback}>Email it to us instead</a>, your answers are already filled in.</p>
      )}
      <button type="submit" className="btn btn-dark" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send my details'} <span aria-hidden="true">→</span></button>
    </form>
  )
}
