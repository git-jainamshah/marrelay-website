/**
 * Cookie consent, Marrelay's own. Replaces Cookiebot.
 *
 * One cookie, `mr_consent` = "1.<analytics><marketing>" (1 = allowed), kept six
 * months. Raise CONSENT_VERSION to ask everyone again; the pattern in
 * analytics/storage.js and CONSENT_HEAD both read the same value.
 *
 * Tag Manager is not loaded until something optional is allowed (SiteScripts
 * queues it in window.mrTags). Consent Mode v2 then tells it what: everything
 * starts denied in CONSENT_HEAD, the first script in <head>.
 */
import { dropCookies, forgetAnalytics, saveMemory } from '@/analytics/storage'

export const CONSENT_COOKIE = 'mr_consent'
export const CONSENT_VERSION = '1'
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 182
/** Pattern source: the cookie allows analytics, marketing or both. */
export const CONSENT_GIVEN = `/(?:^|; )${CONSENT_COOKIE}=${CONSENT_VERSION}\\.(1[01]|01)/`
export type Consent = { analytics: boolean; marketing: boolean }

export const CONSENT_HEAD = `(function(w,d){w.dataLayer=w.dataLayer||[];w.gtag=w.gtag||function(){w.dataLayer.push(arguments)};var m=d.cookie.match(/(?:^|; )${CONSENT_COOKIE}=${CONSENT_VERSION}\\.([01])([01])/),a=m&&m[1]==='1'?'granted':'denied',k=m&&m[2]==='1'?'granted':'denied';w.gtag('consent','default',{analytics_storage:a,ad_storage:k,ad_user_data:k,ad_personalization:k,personalization_storage:'denied',functionality_storage:'granted',security_storage:'granted'});w.gtag('set','ads_data_redaction',true);w.dataLayer.push({consent_manager:'marrelay',consent_analytics:a,consent_marketing:k})})(window,document);`

export function readConsent(): Consent | null {
  if (typeof document === 'undefined') return null
  const m = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=${CONSENT_VERSION}\\.([01])([01])`))
  return m ? { analytics: m[1] === '1', marketing: m[2] === '1' } : null
}

const word = (b: boolean) => (b ? 'granted' : 'denied')

/** Tell Tag Manager. The event names match the ones Cookiebot used to send. */
export function announceConsent(c: Consent) {
  const w = window as any
  w.dataLayer = w.dataLayer || []
  const state = { consent_analytics: word(c.analytics), consent_marketing: word(c.marketing) }
  w.dataLayer.push({ event: 'cookie_consent_update', ...state })
  if (c.analytics) w.dataLayer.push({ event: 'cookie_consent_statistics' })
  if (c.marketing) w.dataLayer.push({ event: 'cookie_consent_marketing' })
}

export function saveConsent(c: Consent) {
  const value = `${CONSENT_VERSION}.${c.analytics ? 1 : 0}${c.marketing ? 1 : 0}`
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${CONSENT_COOKIE}=${value}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`
  // Safari shortens cookies set by scripts to a week, so the server sets it again.
  fetch('/api/public/consent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c), keepalive: true }).catch(() => {})

  const w = window as any
  const state = {
    analytics_storage: word(c.analytics), ad_storage: word(c.marketing),
    ad_user_data: word(c.marketing), ad_personalization: word(c.marketing),
  }
  if ((c.analytics || c.marketing) && w.mrTags?.length) {
    // Tag Manager has not loaded yet: start it with this choice already in place,
    // exactly like a returning visitor, so this page's own view is counted too.
    const first = w.dataLayer.find((e: any) => e?.[0] === 'consent' && e[1] === 'default')
    if (first) Object.assign(first[2], state)
    w.mrTags.splice(0).forEach((load: () => void) => load())
  } else {
    w.gtag?.('consent', 'update', state)
  }
  if (c.analytics) saveMemory()
  else forgetAnalytics()
  if (!c.marketing) dropCookies((n: string) => /^_gcl_|^_fbp$|^_fbc$|^__opp/.test(n))
  announceConsent(c)
  window.dispatchEvent(new CustomEvent('mr:consent', { detail: c }))
}

/** Reopen the choices from anywhere, e.g. the footer. */
export const openConsent = () => window.dispatchEvent(new Event('mr:consent-open'))

/** Shown in the choices and on /cookies. Keep in step with what is really used. */
export const CONSENT_GROUPS: {
  key: 'necessary' | 'analytics' | 'marketing'; name: string; short: string; items: [name: string, who: string, why: string, kept: string][]
}[] = [
  {
    key: 'necessary', name: 'Necessary', short: 'Remembers this choice and keeps the site working.',
    items: [
      ['mr_consent', 'Marrelay', 'Remembers your cookie choice', '6 months'],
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
