'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { trackFormError, trackFormFailed, trackFormSent, trackFormStart, trackFormView } from '@/analytics/events'
import { onSeen } from '@/analytics/seen'
import PhoneField from '@/components/forms/PhoneField'
import LocationFields, { Place, placeGaps } from '@/components/careers/LocationFields'
import { checkEmail, checkName, checkPhone, checkUrl, countryByCode, DEFAULT_COUNTRY, normalizeEmail, tidy, tidyMultiline, toStoredPhone } from '@/lib/form-validate'

const ID = { formId: 'careers-interest-form', formType: 'careers' }
const LINKS = [
  { k: 'linkedin', label: 'LinkedIn', hint: 'linkedin.com/in/you' },
  { k: 'portfolio', label: 'Portfolio', hint: 'yoursite.com' },
  { k: 'other', label: 'Other link', hint: 'Resume on Drive, GitHub' },
] as const

/** Introduces a person to the studio by email. Kept apart from the sales leads on purpose. */
export default function InterestForm({ fields, types, email: to }: { fields: readonly string[]; types: readonly string[]; email: string }) {
  const [v, setV] = useState({ first: '', last: '', email: '', linkedin: '', portfolio: '', other: '', note: '', website: '' })
  const [phone, setPhone] = useState({ digits: '', country: DEFAULT_COUNTRY })
  const [place, setPlace] = useState<Place>({ country: '', region: '', city: '' })
  const [hasRegions, setHasRegions] = useState(true)
  const [areas, setAreas] = useState<string[]>([])
  const [hours, setHours] = useState<string[]>([])
  const [remote, setRemote] = useState('')
  const [consent, setConsent] = useState(false)
  const [tried, setTried] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')

  const formRef = useRef<HTMLFormElement>(null)
  const started = useRef(false)
  useEffect(() => onSeen(formRef.current, () => trackFormView({ ...ID, location: 'careers' })), [])
  const start = () => { if (!started.current) { started.current = true; trackFormStart(ID) } }

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }))
  const flip = (list: string[], on: (n: string[]) => void, x: string) => on(list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

  // in the order they appear, so the first gap is the one we jump to
  const bad = {
    first: checkName(v.first).status !== 'ok',
    last: checkName(v.last).status !== 'ok',
    email: checkEmail(v.email).status !== 'ok',
    phone: checkPhone(phone.digits, phone.country).status !== 'ok',
    ...placeGaps(place, hasRegions),
    areas: !areas.length,
    hours: !hours.length,
    remote: !remote,
    linkedin: checkUrl(v.linkedin).status === 'error',
    portfolio: checkUrl(v.portfolio).status === 'error',
    other: checkUrl(v.other).status === 'error',
    consent: !consent,
  }
  const cls = (k: keyof typeof bad) => `field${tried && bad[k] ? ' invalid' : ''}`

  const name = tidy(`${v.first} ${v.last}`)
  const location = [place.city, place.region, place.country && countryByCode(place.country).name].map(tidy).filter(Boolean).join(', ')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setTried(true)
    const first = (Object.keys(bad) as (keyof typeof bad)[]).find((k) => bad[k])
    if (first) {
      trackFormError({ ...ID, errorFields: Object.keys(bad).filter((k) => bad[k as keyof typeof bad]) })
      document.getElementById(`w-${first}`)?.focus()
      return
    }
    setState('sending')
    try {
      const r = await fetch('/api/careers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first: tidy(v.first), last: tidy(v.last), email: normalizeEmail(v.email), phone: toStoredPhone(phone.digits, phone.country),
          location, areas, hours, remote, linkedin: tidy(v.linkedin), portfolio: tidy(v.portfolio), other: tidy(v.other),
          note: tidyMultiline(v.note), website: v.website, consent,
        }),
      })
      if (r.ok) trackFormSent(ID)
      else trackFormFailed({ ...ID, status: r.status })
      setState(r.ok ? 'done' : 'failed')
    } catch {
      trackFormFailed({ ...ID, status: 0 })
      setState('failed')
    }
  }

  const fallback = `mailto:${to}?subject=${encodeURIComponent(`Interested in working with you - ${name}`)}&body=${encodeURIComponent(
    [
      `Phone: ${toStoredPhone(phone.digits, phone.country)}`, `Location: ${location}`, `Areas: ${areas.join(', ')}`, `Hours: ${hours.join(', ')}`, `Fine with fully remote: ${remote}`,
      ...LINKS.filter((l) => v[l.k]).map((l) => `${l.label}: ${v[l.k]}`), '', v.note,
    ].join('\n')
  )}`

  if (state === 'done') {
    return (
      <div className="lead-form v-wif" role="status">
        <h3>Thanks, {tidy(v.first)}.</h3>
        <p>We have your details. If something fits, we will be in touch.</p>
      </div>
    )
  }

  const chips = (id: string, all: readonly string[], list: string[], on: (x: string) => void, one = false) => (
    <div className="chips">
      {all.map((x, i) => (
        <label key={x} className={list.includes(x) ? 'checked' : undefined}>
          <input type={one ? 'radio' : 'checkbox'} id={i === 0 ? `w-${id}` : undefined} name={id} checked={list.includes(x)} onChange={() => on(x)} />
          {x}
        </label>
      ))}
    </div>
  )

  return (
    <form className="lead-form v-wif" noValidate onSubmit={submit} onFocusCapture={start} ref={formRef} id="careers-interest-form">
      <div className="form-row">
        <div className={cls('first')}>
          <label htmlFor="w-first">First name <span className="req">*</span></label>
          <input type="text" id="w-first" name="first" autoComplete="given-name" value={v.first} onChange={set('first')} aria-invalid={tried && bad.first} />
          <span className="err">Please tell us your first name.</span>
        </div>
        <div className={cls('last')}>
          <label htmlFor="w-last">Last name <span className="req">*</span></label>
          <input type="text" id="w-last" name="last" autoComplete="family-name" value={v.last} onChange={set('last')} aria-invalid={tried && bad.last} />
          <span className="err">Please tell us your last name.</span>
        </div>
      </div>
      <div className="form-row">
        <div className={cls('email')}>
          <label htmlFor="w-email">Email <span className="req">*</span></label>
          <input type="email" id="w-email" name="email" autoComplete="email" value={v.email} onChange={set('email')} aria-invalid={tried && bad.email} />
          <span className="err">Please enter an email we can reply to.</span>
        </div>
        <div className={cls('phone')}>
          <label htmlFor="w-phone">Phone <span className="req">*</span></label>
          <PhoneField id="w-phone" digits={phone.digits} country={phone.country} onChange={setPhone} status={tried && bad.phone ? 'error' : 'idle'} />
          <span className="err">Please enter a full phone number.</span>
        </div>
      </div>
      <LocationFields
        value={place}
        tried={tried}
        onRegions={setHasRegions}
        onChange={(p) => {
          // the dialling code follows the country until a number has been typed
          if (p.country !== place.country && !phone.digits) setPhone({ digits: '', country: p.country })
          setPlace(p)
        }}
      />
      <fieldset className={cls('areas')}>
        <legend>What can you help with? <span className="req">*</span></legend>
        {chips('areas', fields, areas, (x) => flip(areas, setAreas, x))}
        <span className="err">Pick at least one.</span>
      </fieldset>
      <fieldset className={cls('hours')}>
        <legend>Which hours suit you? <span className="req">*</span></legend>
        {chips('hours', types, hours, (x) => flip(hours, setHours, x))}
        <span className="err">Pick at least one.</span>
      </fieldset>
      <fieldset className={cls('remote')}>
        <legend>You would likely work fully remote. Is that fine with you? <span className="req">*</span></legend>
        {chips('remote', ['Yes', 'No'], [remote], setRemote, true)}
        <span className="err">Please pick yes or no.</span>
      </fieldset>
      <fieldset className="links">
        <legend>Links to your work <span className="opt">(optional)</span></legend>
        <div className="form-row three">
          {LINKS.map((l) => (
            <div key={l.k} className={cls(l.k)}>
              <label htmlFor={`w-${l.k}`}>{l.label}</label>
              <input type="text" inputMode="url" autoCapitalize="none" spellCheck={false} id={`w-${l.k}`} name={l.k} placeholder={l.hint} maxLength={300} value={v[l.k]} onChange={set(l.k)} aria-invalid={tried && bad[l.k]} />
              <span className="err">That does not look like a web address.</span>
            </div>
          ))}
        </div>
      </fieldset>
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
