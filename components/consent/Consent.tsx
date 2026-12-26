'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { clearRefused, CONSENT_GROUPS, getConsent, openConsent, saveConsent, type ConsentState } from '@/lib/consent'

const DO_NOT_SELL = 'Do Not Sell or Share My Personal Information'

// One message everywhere; only the second sentence follows the local rule. No platform
// names here: those change, and live in CONSENT_GROUPS (lib/consent.ts), shown on /cookies.
const EN = {
  lead: 'We and our partners use cookies to see what works and measure our ads.',
  optIn: 'Optional ones stay off until you accept.', optOut: 'You can say no at any time.',
  accept: 'Accept', reject: 'Reject', choose: 'Choose', save: 'Save my choice', policy: 'Cookie Policy',
  settings: 'Cookie Settings', close: 'Close', honored: 'Opt-out signal honored',
  groups: null as null | Record<string, [string, string]>,
}
/** Quebec visitors whose browser is set to French read the banner in French. */
const FR: typeof EN = {
  lead: 'Nos partenaires et nous utilisons des témoins pour voir ce qui fonctionne et mesurer nos publicités.',
  optIn: 'Les témoins facultatifs restent désactivés tant que vous n\'acceptez pas.', optOut: 'Vous pouvez refuser à tout moment.',
  accept: 'Accepter', reject: 'Refuser', choose: 'Choisir', save: 'Enregistrer mon choix', policy: 'Politique sur les témoins (en anglais)',
  settings: 'Paramètres des témoins', close: 'Fermer', honored: 'Signal de refus respecté',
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

/** Shown whenever the browser sends Global Privacy Control. */
const Honored = ({ text }: { text: string }) => (
  <span className="v-ck-gpc">
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 7.5 5.5 11 12 3.5" /></svg>
    {text}
  </span>
)

/** The three switches. Used in the banner's panel and on the cookie page. */
export function ConsentChoices({ inBanner = false }: { inBanner?: boolean }) {
  const s = useConsent()
  const [c, setC] = useState({ analytics: false, marketing: false })
  const [saved, setSaved] = useState(false)
  useEffect(() => { if (s) setC({ analytics: s.analytics, marketing: s.marketing }) }, [s])
  const t = isFrench(s) ? FR : EN

  return (
    <div className="v-ck-set">
      {s?.gpc && !inBanner && <Honored text={t.honored} />}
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

/** The banner on a first visit; the footer link opens its settings panel directly. Never blocks the page. */
export default function ConsentBanner() {
  const s = useConsent()
  const [open, setOpen] = useState(false)
  const [more, setMore] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    clearRefused()
    if (!getConsent().decided) setOpen(true)
    const reopen = () => { setMore(true); setOpen(true); requestAnimationFrame(() => box.current?.focus()) }
    const close = () => setOpen(false)
    window.addEventListener('mr:consent-open', reopen)
    window.addEventListener('mr:consent', close)
    return () => { window.removeEventListener('mr:consent-open', reopen); window.removeEventListener('mr:consent', close) }
  }, [])

  // the floating call button steps aside, and a hero lifts its text by the banner's height
  useEffect(() => {
    const root = document.documentElement
    root.toggleAttribute('data-consent-open', open)
    if (!open || more || !box.current) return
    const el = box.current
    const watch = new ResizeObserver(() => root.style.setProperty('--ck-h', `${el.offsetHeight}px`))
    watch.observe(el)
    return () => watch.disconnect()
  }, [open, more, s])

  if (!open || !s) return null
  const t = isFrench(s) ? FR : EN
  const policy = <Link href="/cookies">{t.policy}</Link>
  const settings = <button type="button" className="v-ck-more" onClick={() => setMore(true)}>{s.optIn ? t.choose : 'Settings'}</button>
  // With the privacy signal on, Accept keeps marketing off; only the switch in settings turns it on.
  const accept = () => saveConsent({ analytics: true, marketing: !s.gpc }, 'accept')
  const reject = () => (s.region === 'california'
    ? saveConsent({ analytics: s.analytics, marketing: false }, 'do_not_sell')
    : saveConsent({ analytics: false, marketing: false }, 'reject'))
  // leaving the panel without saving: back to the banner if there is still a choice to make
  const leave = () => { setMore(false); if (s.decided) setOpen(false) }

  return (
    <div className={`v-ck${more ? ' open' : ''}`} role="region" aria-label={more ? t.settings : 'Cookie choices'} tabIndex={-1} ref={box}
      onKeyDown={(e) => { if (more && e.key === 'Escape') leave() }}>
      <div className="tx">
        <div className="top">
          <span className="logo"><img src="/assets/marrelay-mark.png" alt="" width={20} height={20} />Marrelay</span>
          {s.gpc && <Honored text={t.honored} />}
          {more && (
            <button type="button" className="x" aria-label={t.close} onClick={leave}>
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2 2l12 12M14 2 2 14" /></svg>
            </button>
          )}
        </div>
        {more ? <h2>{t.settings}</h2> : (
          <p><b>{t.lead}</b> {s.optIn ? t.optIn : t.optOut} {policy}</p>
        )}
      </div>
      {more ? <ConsentChoices inBanner /> : (
        <div className={`row ${s.region}`}>
          <button type="button" className="v-ck-btn yes" onClick={accept}>{t.accept}</button>
          <button type="button" className="v-ck-btn no" onClick={reject}>{s.region === 'california' ? DO_NOT_SELL : t.reject}</button>
          {settings}
        </div>
      )}
    </div>
  )
}

/** Footer link, straight to the settings panel. California law wants its own wording on this one. */
export function ConsentLink() {
  const s = useConsent()
  return <button type="button" onClick={openConsent}>{s?.region === 'california' ? DO_NOT_SELL : 'Cookie Settings'}</button>
}
