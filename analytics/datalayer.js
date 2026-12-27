/**
 * =====================================================================
 * MARRELAY ANALYTICS - DATALAYER CORE
 * =====================================================================
 * The single chokepoint for every dataLayer event. Guarantees:
 *   - window.dataLayer exists
 *   - a unique event_id (dedupe / server-side matching)
 *   - a consistent set of BASE PARAMS on every event (identity, acquisition,
 *     page, device, consent)
 *   - page_view first: anything a page fires while it is still opening waits
 *     for that page's page_view, so tags see events in the right order
 *   - nothing for advertising (click ids, hashed contact details) unless the
 *     visitor allows marketing
 * Nothing should push to window.dataLayer directly - always go through dlPush.
 * The full list of events and fields is in README.md.
 * =====================================================================
 */

import { getIdentity } from './identity.js'
import { getTrafficData } from './traffic-identification.js'
import { isEditing } from '@/lib/editing'

function isBrowser() {
  return typeof window !== 'undefined'
}

function uuid() {
  try { return crypto.randomUUID() } catch { return 'e-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) }
}

function deviceType() {
  const w = isBrowser() ? window.innerWidth : 0
  if (w && w < 768) return 'mobile'
  if (w && w < 1024) return 'tablet'
  return 'desktop'
}

export const marketingAllowed = () => isBrowser() && !!window.mrConsent?.marketing

/** The address without anything private in it: an emailed link's code, or details someone put in the URL. */
const PRIVATE = /^(token|code|key|password|email|e-?mail|phone|tel|name|first_?name|last_?name)$/i
export function cleanUrl(href) {
  try {
    const u = new URL(href)
    for (const k of [...u.searchParams.keys()]) if (PRIVATE.test(k) || /@|%40/.test(u.searchParams.get(k))) u.searchParams.set(k, 'removed')
    return u.href
  } catch { return href || '' }
}

/** The page before this one, including moves inside the site, which document.referrer never shows. */
let previous = null
let current = null

const word = (b) => (b ? 'granted' : 'denied')
function consentParams() {
  const c = window.mrConsent || {}
  return { consent_analytics: word(c.analytics), consent_marketing: word(c.marketing), consent_region: c.region || '' }
}

/** Flatten the acquisition object into GTM-friendly top-level params. */
function acquisitionParams() {
  const t = getTrafficData() || {}
  const clickIds = marketingAllowed() ? { ...(t.clickIds || {}), ...(t.otherClickIds || {}) } : {}
  return {
    first_source: t.firstSource || '',
    first_medium: t.firstMedium || '',
    first_campaign: t.firstCampaign || '',
    first_channel_group: t.firstChannelGroup || '',
    first_touch_at: t.firstTouchAt || '',
    session_source: t.sessionSource || '',
    session_medium: t.sessionMedium || '',
    session_campaign: t.sessionCampaign || '',
    session_channel_group: t.sessionChannelGroup || '',
    landing_page: t.landingPage || '',
    referrer_url: t.referrerUrl || '',
    ...clickIds, // gclid, fbclid, li_fat_id, msclkid, ttclid, ...
  }
}

/** Base params merged into EVERY event. */
export function baseParams() {
  if (!isBrowser()) return {}
  const id = getIdentity()
  return {
    event_id: uuid(),
    event_time: new Date().toISOString(),
    // Which deployment produced this hit. Lets GA4/GTM keep QA and DEV traffic
    // out of production reporting (filter on environment !== 'production').
    // Unset => 'production', so live behaviour is unchanged.
    environment: (process.env.NEXT_PUBLIC_APP_ENV || 'production').toLowerCase(),
    page_location: cleanUrl(window.location.href),
    page_path: window.location.pathname,
    page_title: document.title,
    page_referrer: previous ?? cleanUrl(document.referrer),
    language: navigator.language || '',
    device_type: deviceType(),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    ...consentParams(),
    ...id,
    ...acquisitionParams(),
  }
}

// Events that arrived before their page's page_view.
let waiting = []
let timer

function send(event, params) {
  window.dataLayer = window.dataLayer || []
  // GTM keeps the last ecommerce object: clear it so items never leak into the next event
  if (params.ecommerce) window.dataLayer.push({ ecommerce: null })
  const payload = { event, ...baseParams(), ...params }
  window.dataLayer.push(payload)
  if (isDebug()) {
    // eslint-disable-next-line no-console
    console.log('%c[DL]', 'color:#8B5A8C;font-weight:bold', event, payload)
  }
}
function release() {
  clearTimeout(timer)
  waiting.splice(0).forEach(([e, p]) => send(e, p))
}

/**
 * Push an event to the dataLayer with base params merged in.
 * @param {string} event  event name
 * @param {object} params event-specific params (override base if same key)
 */
export function dlPush(event, params = {}) {
  if (!isBrowser() || isEditing()) return
  if (event === 'page_view') {
    if (current) previous = current.url
    current = { path: window.location.pathname, url: cleanUrl(window.location.href) }
    send(event, params)
    release()
  } else if (current?.path === window.location.pathname) {
    send(event, params)
  } else {
    waiting.push([event, params])
    clearTimeout(timer)
    timer = setTimeout(release, 1500) // never lose one if page_view does not come
  }
}

let _debug
function isDebug() {
  if (_debug !== undefined) return _debug
  try {
    _debug = new URLSearchParams(window.location.search).has('dl_debug') ||
      localStorage.getItem('mk_dl_debug') === '1'
  } catch { _debug = false }
  return _debug
}
