/**
 * Cookie consent, Marrelay's own. Replaces Cookiebot.
 *
 * 1. middleware.ts sets `mr_region`: which rules apply, and the GPC signal.
 * 2. consentHead(), the first script in <head>, turns that plus any saved choice
 *    into window.mrConsent. Everything else reads that one object: Google
 *    Consent Mode, the Tag Manager loader, our own analytics and the banner.
 * 3. saveConsent() records a choice and tells them all.
 *
 * The choice cookie: `mr_consent` = "2.<analytics><marketing>.<model><gpc>", e.g.
 * "2.10.i0". model: i = asked first (opt-in rules), o = on until refused.
 */
import { dropCookies, forgetAnalytics, saveMemory } from '@/analytics/storage'
import { EDIT_FRAME } from '@/lib/editing'
import { SIGNALS, type ConsentCfg } from '@/lib/consent-settings'
import { REGION_COOKIE, type ConsentRegion } from '@/lib/consent-region'

export const CONSENT_COOKIE = 'mr_consent'
export const CONSENT_PATTERN = /^2\.[01]{2}\.[io][01]$/
/** Six months where we ask first; a year where we may not ask again sooner (California). */
export const consentMaxAge = (value: string) => 60 * 60 * 24 * (value[5] === 'o' ? 365 : 182)
/** Script source: something optional is allowed, so Tag Manager may load. */
export const CONSENT_GIVEN = '(w.mrConsent&&(w.mrConsent.analytics||w.mrConsent.marketing))'

export type Consent = { analytics: boolean; marketing: boolean }
export type ConsentState = Consent & {
  region: ConsentRegion
  /** true where the law wants a yes first: Quebec, EU, UK */
  optIn: boolean
  /** the browser sends Global Privacy Control, and the admin has not switched it off */
  gpc: boolean
  /** the visitor has made a choice that still counts here */
  decided: boolean
}
export type ConsentSource = 'accept' | 'reject' | 'settings' | 'do_not_sell'

/*
 * Notes on the rules below:
 * - Accept on a notice whose cookies were already on is not the yes that Quebec and the EU ask for, so a choice made
 *   under "on until refused" rules only counts there when it was a no.
 * - GPC switches marketing off everywhere, also over an older yes. Only a yes given
 *   while the signal was on (last digit 1) stands.
 * - A host can add a Tag Manager of its own above this script (Cloudflare's "Google tag gateway" does). Its events are
 *   then already waiting, so the consent defaults move to the front of the queue: no tag runs before it knows the choice.
 */
export const consentHead = (cfg: ConsentCfg) => `(function(w,d,n,cfg){w.mrConsentCfg=cfg;var g=function(k,p){var m=d.cookie.match(new RegExp('(?:^|; )'+k+'='+p));return m||[]},r=g('${REGION_COOKIE}','(global|california|quebec|gdpr)\\\\.([01])'),c=g('${CONSENT_COOKIE}','2\\\\.([01])([01])\\\\.([io])([01])'),region=r[1]||'gdpr',gpc=cfg.gpc&&(r[2]==='1'||n.globalPrivacyControl===true),optIn=region==='quebec'||region==='gdpr',a=c[1]==='1',m=c[2]==='1',ok=!!c[0]&&!(optIn&&c[3]==='o'&&(a||m));if(!ok)a=m=!optIn;if(gpc&&!(ok&&c[4]==='1'))m=false;if(w.name==='${EDIT_FRAME}'&&w.parent!==w){ok=true;a=m=false}w.mrConsent={region:region,optIn:optIn,gpc:gpc,decided:ok,analytics:a,marketing:m};var G=function(b){return b?'granted':'denied'};w.dataLayer=w.dataLayer||[];w.gtag=w.gtag||function(){w.dataLayer.push(arguments)};var S={};Object.keys(cfg.gcm).forEach(function(k){var v=cfg.gcm[k];S[k]=G(v==='always'||(v==='analytics'&&a)||(v==='marketing'&&m))});w.gtag('consent','default',S);var q=w.dataLayer;if(q.length>1&&!w.google_tag_manager)q.unshift(q.pop());w.gtag('set','ads_data_redaction',true);w.dataLayer.push({event:'consent_loaded',consent_manager:'marrelay',consent_region:region,consent_model:optIn?'opt_in':'opt_out',consent_gpc:gpc,consent_decided:ok,consent_analytics:G(a),consent_marketing:G(m),consent_groups:',C0001,'+(a?'C0002,':'')+(m?'C0004,':'')})})(window,document,navigator,${JSON.stringify(cfg).replace(/</g, '\\u003c')});`

const STRICT: ConsentState = { region: 'gdpr', optIn: true, gpc: false, decided: false, analytics: false, marketing: false }

/** What applies right now on this page. */
export function getConsent(): ConsentState {
  return (typeof window !== 'undefined' && (window as any).mrConsent) || STRICT
}

const word = (b: boolean) => (b ? 'granted' : 'denied')

/** The settings this page was built with. */
export const consentCfg = (): ConsentCfg => (window as any).mrConsentCfg
/** The visitor's choice in Google's terms, by the admin's mapping. */
const googleState = (c: Consent) => Object.fromEntries(SIGNALS.map((s) => {
  const rule = consentCfg().gcm[s]
  return [s, word(rule === 'always' || (rule !== 'never' && c[rule]))]
}))

/** Add one to the tally in Admin > Cookie banner. */
const post = (body: object) => { fetch('/api/public/consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(() => {}) }
let counted = false
/** The banner is counted once per arrival: not on a reload or a second page. Needs nothing saved on the device. */
export function countShown() {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  let inside = false
  try { inside = new URL(document.referrer).host === location.host } catch { /* no referrer */ }
  if (counted || inside || (nav && nav.type !== 'navigate')) return
  counted = true
  post({ what: 'shown' })
}

/** Remove what is not allowed, including anything saved on an earlier visit. */
export function clearRefused(c: Consent = getConsent()) {
  if (!c.analytics) forgetAnalytics()
  if (!c.marketing) dropCookies((n: string) => /^_gcl_|^_fbp$|^_fbc$|^__opp/.test(n))
}

/**
 * Record a choice. Unless the admin chose otherwise, the page reloads when something
 * that was already running is switched off, because a loaded script cannot be unloaded.
 */
export function saveConsent(c: Consent, source: ConsentSource) {
  const w = window as any
  const before = getConsent()
  const value = `2.${c.analytics ? 1 : 0}${c.marketing ? 1 : 0}.${before.optIn ? 'i' : 'o'}${before.gpc ? 1 : 0}`
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${consentMaxAge(value)}; SameSite=Lax${secure}`
  // Safari shortens cookies set by scripts to a week, so the server sets it again.
  const answer = source === 'accept' ? 'yes' : source !== 'settings' ? 'no' : c.analytics && c.marketing ? 'yes' : c.analytics || c.marketing ? 'some' : 'no'
  post({ value, what: before.decided ? `later_${answer}` : answer })
  w.mrConsent = { ...before, ...c, decided: true }

  const state = googleState(c)
  const { reload } = consentCfg()
  const changed = before.analytics !== c.analytics || before.marketing !== c.marketing
  const lost = (before.analytics && !c.analytics) || (before.marketing && !c.marketing)
  const restart = (reload === 'always' && changed) || (reload === 'withdraw' && lost)
  const details = {
    consent_source: source, consent_decided: true,
    consent_analytics: word(c.analytics), consent_marketing: word(c.marketing),
    consent_groups: `,C0001,${c.analytics ? 'C0002,' : ''}${c.marketing ? 'C0004,' : ''}`,
  }
  // Already running although we did not start it (see the note above): tell it, starting it again would do nothing.
  const running = !!w.google_tag_manager
  if ((c.analytics || c.marketing) && w.mrTags?.length && !restart && !running) {
    // Tag Manager has not loaded yet: start it with this choice already in place,
    // exactly like a returning visitor, so this page's own view is counted too.
    const first = w.dataLayer.find((e: any) => e?.[0] === 'consent' && e[1] === 'default')
    if (first) Object.assign(first[2], state)
    w.mrTags.splice(0).forEach((load: () => void) => load())
  } else {
    w.gtag?.('consent', 'update', state)
  }
  w.dataLayer?.push({ event: 'consent_update', ...details })
  if (c.analytics) saveMemory()
  clearRefused(c)

  if (restart) {
    // a moment for the update to reach the tags that are still running
    setTimeout(() => location.reload(), 150)
    return
  }
  window.dispatchEvent(new CustomEvent('mr:consent', { detail: c }))
}

/** Open the settings panel from anywhere, e.g. the footer. */
export const openConsent = () => window.dispatchEvent(new Event('mr:consent-open'))

/** Shown in the choices and on /cookies. Keep in step with what is really used. */
export const CONSENT_GROUPS: {
  key: 'necessary' | 'analytics' | 'marketing'; name: string; short: string; items: [name: string, who: string, why: string, kept: string][]
}[] = [
  {
    key: 'necessary', name: 'Necessary', short: 'Remembers this choice and keeps the site working.',
    items: [
      ['mr_consent', 'Marrelay', 'Remembers your cookie choice', '6 months, or 12 where cookies are on by default'],
      ['mr_region', 'Marrelay', 'Which privacy rules apply where you are, and whether your browser asks not to be tracked', 'Until you close the browser'],
      ['marrelay_promo_seen', 'Marrelay', 'Stops an offer showing twice in one visit', 'Until you close the tab'],
      ['Currency choice', 'Marrelay', 'Remembers the currency you picked in an article', 'Until you clear it'],
    ],
  },
  {
    key: 'analytics', name: 'Analytics', short: 'Shows us which pages help and which do not.',
    items: [
      ['_ga, _ga_*', 'Google Analytics', 'Counts visits and tells new visitors from returning ones', 'Up to 2 years'],
      ['mr_vid, mr_sid', 'Marrelay', 'A random number that groups page views into one visit', 'Until you clear it, or close the tab'],
      ['mk_*', 'Marrelay', 'How you first found us, and how many visits you have made', 'Up to 400 days'],
    ],
  },
  {
    key: 'marketing', name: 'Marketing', short: 'Tells us which of our ads led to an enquiry.',
    items: [
      ['_gcl_*', 'Google Ads', 'Links a visit to the ad that was clicked', '90 days'],
      ['IDE', 'Google (doubleclick.net)', 'Measures ads and limits how often you see them', 'Up to 2 years'],
      ['_fbp, _fbc', 'Meta', 'Measures and improves our Facebook and Instagram ads', '90 days'],
      ['__oppref', 'OpenAI', 'Links a visit to one of our ads in ChatGPT', 'Set by OpenAI'],
    ],
  },
]
