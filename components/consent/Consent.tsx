'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { clearRefused, CONSENT_GROUPS, getConsent, openConsent, saveConsent, type ConsentState } from '@/lib/consent'

const DO_NOT_SELL = 'Do Not Sell or Share My Personal Information'
const HONORED = 'Opt-out request honored'

const EN = {
  accept: 'Accept', reject: 'Reject', choose: 'Choose', save: 'Save my choice', policy: 'Cookie Policy',
  groups: null as null | Record<string, [string, string]>,
}
/** Quebec visitors whose browser is set to French read the banner in French. */
const FR: typeof EN = {
  accept: 'Accepter', reject: 'Refuser', choose: 'Choisir', save: 'Enregistrer mon choix', policy: 'Politique sur les témoins (en anglais)',
  groups: {
    necessary: ['Nécessaires', 'Retiennent ce choix et font fonctionner le site.'],
    analytics: ['Mesure', 'Nous montrent quelles pages sont utiles.'],
    marketing: ['Publicité', 'Nous disent quelles annonces ont mené à une demande.'],
  },
}

function useConsent() {
  const [s, setS] = useState<ConsentState | null>(null)
  useEffect(() => {
    const sync = () => setS({ ...getConsent() })
    sync()
    window.addEventListener('mr:consent', sync)
    return () => window.removeEventListener('mr:consent', sync)
  }, [])
  return s
}
const isFrench = (s: ConsentState | null) => s?.region === 'quebec' && /^fr/i.test(navigator.language)

/** The three switches. Used in the banner and on the cookie page. */
export function ConsentChoices() {
  const s = useConsent()
  const [c, setC] = useState({ analytics: false, marketing: false })
  const [saved, setSaved] = useState(false)
  useEffect(() => { if (s) setC({ analytics: s.analytics, marketing: s.marketing }) }, [s])
  const t = isFrench(s) ? FR : EN

  return (
    <div className="v-ck-set">
      {s?.gpc && (
        <p className="gpc"><b>{HONORED}.</b> Your browser sends Global Privacy Control, so marketing stays off unless you turn it on here.</p>
      )}
      {CONSENT_GROUPS.map((g) => (
        <label key={g.key}>
          <span className="tx"><b>{t.groups?.[g.key][0] ?? g.name}</b><span>{t.groups?.[g.key][1] ?? g.short}</span></span>
          <input
            type="checkbox" role="switch"
            checked={g.key === 'necessary' || c[g.key]}
            disabled={g.key === 'necessary'}
            onChange={(e) => { setSaved(false); setC({ ...c, [g.key]: e.target.checked }) }}
          />
        </label>
      ))}
      <button type="button" className="v-ck-btn" onClick={() => { setSaved(true); saveConsent(c, 'settings') }}>{t.save}</button>
      <span className="ok" role="status">{saved ? 'Saved.' : ''}</span>
    </div>
  )
}

/** One line on the cookie page: which rules this visitor gets. */
export function ConsentRule() {
  const s = useConsent()
  if (!s) return null
  return <p>{s.optIn ? 'Where you are, optional cookies stay off until you say yes.' : 'Where you are, optional cookies are on until you switch them off.'}</p>
}

/** First visit, or reopened from the footer. Never blocks the page. */
export default function ConsentBanner() {
  const s = useConsent()
  const [open, setOpen] = useState(false)
  const [more, setMore] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    clearRefused()
    if (!getConsent().decided) setOpen(true)
    const reopen = () => { setMore(false); setOpen(true); requestAnimationFrame(() => box.current?.focus()) }
    const close = () => setOpen(false)
    window.addEventListener('mr:consent-open', reopen)
    window.addEventListener('mr:consent', close)
    return () => { window.removeEventListener('mr:consent-open', reopen); window.removeEventListener('mr:consent', close) }
  }, [])

  // the floating call button steps aside, and a hero lifts its text by the banner's height
  useEffect(() => {
    const root = document.documentElement
    root.toggleAttribute('data-consent-open', open)
    if (open && box.current) root.style.setProperty('--ck-h', `${box.current.offsetHeight}px`)
  }, [open, s])

  if (!open || !s) return null
  const t = isFrench(s) ? FR : EN
  const policy = <Link href="/cookies">{t.policy}</Link>
  const settings = <button type="button" className="v-ck-more" onClick={() => setMore(true)}>{s.optIn ? t.choose : 'Settings'}</button>
  // "OK" on a notice changes nothing; it records that the notice was seen
  const ok = <button type="button" className="v-ck-btn" onClick={() => saveConsent({ analytics: s.analytics, marketing: s.marketing }, 'notice')}>OK</button>

  return (
    <div className={`v-ck${more ? ' open' : ''}`} role="region" aria-label="Cookie choices" tabIndex={-1} ref={box}>
      <div className="tx">
        <span className="logo"><img src="/assets/marrelay-mark.png" alt="" width={20} height={20} />Marrelay</span>
        {s.region === 'quebec' && (t === FR
          ? <p><b>Vos témoins, votre choix.</b> Les témoins facultatifs restent désactivés tant que vous n&apos;acceptez pas. {policy}</p>
          : <p><b>Cookies, your call.</b> Optional cookies stay off until you say yes. {policy}</p>)}
        {s.region === 'gdpr' && <p><b>Cookies, your call.</b> With your yes, we use cookies for analytics, and Google, Meta and OpenAI use them to measure our ads. {policy}</p>}
        {!s.optIn && (s.gpc
          ? <p><b>{HONORED}.</b> Your browser asks sites not to sell or share your data, so marketing cookies are off. {policy}</p>
          : <p><b>This site uses cookies</b> to see what works and measure our ads. {policy}</p>)}
      </div>
      {more ? <ConsentChoices /> : (
        <div className={`row ${s.region}`}>
          {s.optIn ? (
            <>
              <button type="button" className="v-ck-btn" onClick={() => saveConsent({ analytics: false, marketing: false }, 'reject')}>{t.reject}</button>
              <button type="button" className="v-ck-btn" onClick={() => saveConsent({ analytics: true, marketing: true }, 'accept')}>{t.accept}</button>
            </>
          ) : s.region === 'california' ? (
            <>
              {!s.gpc && <button type="button" className="v-ck-dns" onClick={() => saveConsent({ analytics: s.analytics, marketing: false }, 'do_not_sell')}>{DO_NOT_SELL}</button>}
              {ok}
            </>
          ) : (
            <>
              <button type="button" className="v-ck-btn" onClick={() => saveConsent({ analytics: false, marketing: false }, 'reject')}>Opt out</button>
              {ok}
            </>
          )}
          {settings}
        </div>
      )}
    </div>
  )
}

/** Footer link. California law wants its own wording on this one. */
export function ConsentLink() {
  const s = useConsent()
  return <button type="button" onClick={openConsent}>{s?.region === 'california' ? DO_NOT_SELL : 'Cookie Settings'}</button>
}
