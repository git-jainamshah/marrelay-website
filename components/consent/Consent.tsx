'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { announceConsent, CONSENT_GROUPS, openConsent, readConsent, saveConsent, type Consent } from '@/lib/consent'

/** The three switches. Used in the banner and on the cookie page. */
export function ConsentChoices({ onSaved }: { onSaved?: () => void }) {
  const [c, setC] = useState<Consent>({ analytics: false, marketing: false })
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    const sync = () => setC(readConsent() ?? { analytics: false, marketing: false })
    sync()
    window.addEventListener('mr:consent', sync)
    return () => window.removeEventListener('mr:consent', sync)
  }, [])

  return (
    <div className="v-ck-set">
      {CONSENT_GROUPS.map((g) => (
        <label key={g.key}>
          <span className="tx"><b>{g.name}</b><span>{g.short}</span></span>
          <input
            type="checkbox" role="switch"
            checked={g.key === 'necessary' || c[g.key]}
            disabled={g.key === 'necessary'}
            onChange={(e) => { setSaved(false); setC({ ...c, [g.key]: e.target.checked }) }}
          />
        </label>
      ))}
      <button type="button" className="v-ck-btn" onClick={() => { saveConsent(c); setSaved(true); onSaved?.() }}>Save my choice</button>
      <span className="ok" role="status">{saved ? 'Saved.' : ''}</span>
    </div>
  )
}

/** First visit, or reopened from the footer. Never blocks the page. */
export default function ConsentBanner() {
  const [open, setOpen] = useState(false)
  const [more, setMore] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const now = readConsent()
    if (now) announceConsent(now)
    else setOpen(true)
    const reopen = () => { setMore(true); setOpen(true); requestAnimationFrame(() => box.current?.focus()) }
    const close = () => setOpen(false)
    window.addEventListener('mr:consent-open', reopen)
    window.addEventListener('mr:consent', close)
    return () => { window.removeEventListener('mr:consent-open', reopen); window.removeEventListener('mr:consent', close) }
  }, [])

  // the sticky call bar steps aside while this is open
  useEffect(() => {
    document.documentElement.toggleAttribute('data-consent-open', open)
  }, [open])

  if (!open) return null
  return (
    <div className={`v-ck${more ? ' open' : ''}`} role="region" aria-label="Cookie choices" tabIndex={-1} ref={box}>
      <p><b>Cookies, your call.</b> They show us what works and which ads help. <Link href="/cookies">Cookie policy</Link></p>
      {more ? <ConsentChoices /> : (
        <div className="row">
          <button type="button" className="v-ck-btn" onClick={() => saveConsent({ analytics: false, marketing: false })}>Reject</button>
          <button type="button" className="v-ck-btn" onClick={() => saveConsent({ analytics: true, marketing: true })}>Accept</button>
          <button type="button" className="v-ck-more" onClick={() => setMore(true)}>Choose</button>
        </div>
      )}
    </div>
  )
}

export function ConsentLink() {
  return <button type="button" onClick={openConsent}>Cookie choices</button>
}
