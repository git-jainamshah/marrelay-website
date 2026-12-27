/**
 * =====================================================================
 * MARRELAY ANALYTICS - TRAFFIC IDENTIFICATION
 * =====================================================================
 * Single source of truth for how a visitor was acquired. Runs in the
 * browser only. Captures:
 *
 *  - Ad-platform click IDs: gclid, gbraid, wbraid (Google), fbclid (Meta),
 *    li_fat_id (LinkedIn), ttclid (TikTok), epik (Pinterest), msclkid
 *    (Microsoft), dclid (Display & Video 360), twclid (X/Twitter),
 *    sclid (Snapchat), irclickid (Impact), plus anything ending in
 *    "clid"/"click_id" is swept into otherClickIds.
 *  - UTM parameters (source / medium / campaign / term / content)
 *  - GA4 client ID + GA4 session ID (read from Google's _ga cookies)
 *  - Our own session ID (30-minute inactivity window, like GA4)
 *  - FIRST-touch attribution (persisted forever in localStorage)
 *  - SESSION-touch attribution (persisted for the visit)
 *  - Channel group for both, using GA4-style rules (see channelGroup())
 *  - The referrer URL and landing page
 *
 * "Direct" is only assigned when there is genuinely no signal: no UTMs,
 * no click IDs, and no external referrer.
 *
 * Usage:
 *   import { getTrafficData } from '@/analytics/traffic-identification'
 *   const traffic = getTrafficData()   // attach to lead submissions
 *
 * The dataLayer events that carry this are in datalayer.js and events.js.
 * =====================================================================
 */

import { local, local as sess, setOwnCookie, memoryCookie, isOwnCookie, analyticsAllowed, gaSession } from './storage'

const FIRST_KEY = 'mk_first_touch'      // localStorage - first ever visit
const SESSION_KEY = 'mk_session_touch'  // localStorage - this visit, across tabs
const SESSION_ID_KEY = 'mk_session_id'
const SESSION_LAST_SEEN = 'mk_session_last_seen'
const SESSION_TIMEOUT_MS = 30 * 60 * 1000 // 30 min, matching GA4 default

// Known ad click IDs we break out into named fields
const CLICK_ID_PARAMS = [
  'gclid', 'gbraid', 'wbraid', 'fbclid', 'li_fat_id', 'ttclid', 'epik',
  'msclkid', 'dclid', 'twclid', 'sclid', 'irclickid',
]

/**
 * Known sites. Matched on whole parts of the address, never on loose text:
 * "x.com" must not match netflix.com, nor "t.co" microsoft.com.
 * An entry with a dot is a domain; one without is a name with any ending
 * (google -> google.ca, www.google.co.uk).
 */
const AI_ASSISTANTS = [
  'chatgpt.com', 'chat.openai.com', 'gemini.google.com', 'copilot.microsoft.com', 'perplexity.ai',
  'claude.ai', 'grok.com', 'deepseek.com', 'meta.ai', 'mistral.ai',
]
const SEARCH_ENGINES = ['google', 'bing', 'duckduckgo', 'yahoo', 'baidu', 'yandex', 'ecosia', 'search.brave.com', 'qwant', 'startpage']
const NOT_SEARCH = ['mail.google.com', 'docs.google.com', 'drive.google.com', 'meet.google.com', 'calendar.google.com', 'classroom.google.com', 'sites.google.com', 'mail.yahoo.com', 'accounts.google.com']
const SOCIAL_SITES = [
  'facebook', 'instagram', 'linkedin', 'twitter', 'tiktok', 'pinterest', 'reddit', 'threads', 'snapchat',
  'x.com', 't.co', 'lnkd.in', 'fb.me', 'fb.com', 'bsky.app', 'pin.it',
]
const VIDEO_SITES = ['youtube', 'youtu.be', 'vimeo', 'twitch']
// short names people and ad platforms put in utm_source ("ig" and "fb" are what Meta fills in)
const AI_NAMES = ['chatgpt', 'openai', 'gemini', 'copilot', 'perplexity', 'claude', 'grok', 'deepseek']
const SOCIAL_NAMES = ['x', 'fb', 'ig', 'meta', 'li']

const onSite = (host, list) => list.some((d) => (d.includes('.')
  ? host === d || host.endsWith('.' + d)
  : host.split('.').slice(0, -1).includes(d)))

/** 'ai' | 'search' | 'social' | 'video' | '' for a referrer host or a utm_source. */
function kindOf(source) {
  const v = String(source || '').toLowerCase().replace(/^www\./, '')
  if (!v) return ''
  const named = (list, extra = []) => [...list.map((d) => (d.includes('.') ? '' : d)), ...extra].includes(v) || onSite(v, list)
  if (named(AI_ASSISTANTS, AI_NAMES)) return 'ai'
  if (named(SEARCH_ENGINES) && !onSite(v, NOT_SEARCH)) return 'search'
  if (named(SOCIAL_SITES, SOCIAL_NAMES)) return 'social'
  if (named(VIDEO_SITES)) return 'video'
  return ''
}

// Internal / debug referrers. Traffic that arrives from these is NOT real
// acquisition - it's us testing tags. tagassistant.google.com is the Google
// Tag Assistant preview; gtm-msr.appspot.com is GTM server preview. Flagged as
// its own "GTM Debug" channel so it can be excluded from reports.
const INTERNAL_REFERRERS = ['tagassistant.google.com', 'gtm-msr.appspot.com']
function isInternalRef(host) {
  return !!host && INTERNAL_REFERRERS.some((d) => host === d || host.endsWith('.' + d))
}

/* ------------------------------------------------------------------ */
/* small helpers                                                       */
/* ------------------------------------------------------------------ */

function isBrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

function getCookie(name) {
  if (isOwnCookie(name) && !analyticsAllowed()) return memoryCookie(name)
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
  return m ? decodeURIComponent(m[1]) : ''
}

/** Write a first-party cookie (days=0 -> session cookie). In memory until consent. */
const setCookie = setOwnCookie

/** Compact acquisition snapshot for cookie storage (small, server-readable). */
function compactTouch(t) {
  const sm = inferSourceMedium(t)
  return JSON.stringify({
    s: sm.source, m: sm.medium, c: t.campaign || '',
    ch: channelGroup(t), lp: t.landingPage || '', at: t.at || '',
  })
}

/** GA4 client id, from the _ga cookie: GA1.1.111111.222222 -> 111111.222222 */
function ga4ClientId() {
  const v = getCookie('_ga')
  const m = v.match(/\d+\.\d+$/)
  return m ? m[0] : ''
}

function uuid() {
  try {
    return crypto.randomUUID()
  } catch {
    return 'xxxx-4xxx-yxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
    }) + '-' + Date.now().toString(36)
  }
}

function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase() } catch { return '' }
}

function isExternalReferrer(ref) {
  if (!ref) return false
  const h = hostOf(ref)
  const ours = (x) => x === 'marrelay.com' || x.endsWith('.marrelay.com')
  return !!h && h !== window.location.hostname && !(ours(h) && ours(window.location.hostname))
}

/* ------------------------------------------------------------------ */
/* touch capture                                                       */
/* ------------------------------------------------------------------ */

/** Read UTMs + click IDs + referrer for the CURRENT page load. */
function captureTouch() {
  const qs = new URLSearchParams(window.location.search)
  const clickIds = {}
  const otherClickIds = {}

  for (const p of CLICK_ID_PARAMS) {
    const v = qs.get(p)
    if (v) clickIds[p] = v
  }
  // sweep unknown *clid / *click_id params too
  qs.forEach((v, k) => {
    const lk = k.toLowerCase()
    if ((lk.endsWith('clid') || lk.endsWith('click_id')) && !CLICK_ID_PARAMS.includes(lk)) {
      otherClickIds[lk] = v
    }
  })

  const ref = document.referrer || ''
  return {
    source: qs.get('utm_source') || '',
    medium: qs.get('utm_medium') || '',
    campaign: qs.get('utm_campaign') || '',
    term: qs.get('utm_term') || '',
    content: qs.get('utm_content') || '',
    clickIds,
    otherClickIds,
    referrer: isExternalReferrer(ref) ? ref : '',
    landingPage: window.location.pathname + window.location.search,
    at: new Date().toISOString(),
  }
}

/** True when this touch carries any acquisition signal at all. */
function hasSignal(t) {
  return !!(t.source || t.medium || t.campaign || Object.keys(t.clickIds).length ||
    Object.keys(t.otherClickIds).length || t.referrer)
}

/**
 * Infer source/medium when UTMs are missing, from click IDs + referrer.
 * Only falls back to direct/(none) when there is truly no signal.
 */
function inferSourceMedium(t) {
  let source = t.source
  let medium = t.medium

  // Internal GTM/Tag Assistant debug traffic is never real acquisition.
  if (t.referrer && isInternalRef(hostOf(t.referrer))) {
    return { source: 'gtm-debug', medium: 'internal' }
  }

  const paidSearch = t.clickIds.gclid || t.clickIds.gbraid || t.clickIds.wbraid
  if (!source) {
    const host = hostOf(t.referrer).replace(/^www\./, '')
    if (paidSearch) { source = 'google'; medium = medium || 'cpc' }
    else if (t.clickIds.msclkid) { source = 'bing'; medium = medium || 'cpc' }
    else if (t.clickIds.dclid) { source = 'dv360'; medium = medium || 'display' }
    // Meta adds fbclid to every link people tap, paid or not, so on its own it does not mean an ad.
    // Our ads must carry utm_medium=paid-social to be counted as paid.
    else if (t.clickIds.fbclid) { source = /instagram/.test(host) ? 'instagram' : 'facebook'; medium = medium || 'social' }
    else if (t.clickIds.li_fat_id) { source = 'linkedin'; medium = medium || 'paid-social' }
    else if (t.clickIds.ttclid) { source = 'tiktok'; medium = medium || 'paid-social' }
    else if (t.clickIds.epik) { source = 'pinterest'; medium = medium || 'paid-social' }
    else if (t.clickIds.twclid) { source = 'x'; medium = medium || 'paid-social' }
    else if (t.clickIds.sclid) { source = 'snapchat'; medium = medium || 'paid-social' }
    else if (host) source = host
  }
  if (source && !medium) {
    const kind = kindOf(source)
    medium = paidSearch || t.clickIds.msclkid ? 'cpc'
      : { ai: 'ai-assistant', search: 'organic', social: 'social', video: 'social' }[kind] || (t.source ? '' : 'referral')
  }

  if (!source) { source = '(direct)'; medium = '(none)' }
  if (!medium) medium = '(not set)'
  return { source, medium }
}

/**
 * GA4-style default channel grouping.
 * Direct is ONLY used when there is no source signal whatsoever.
 */
function channelGroup(t) {
  // Internal GTM/Tag Assistant debug traffic → its own channel, never Organic.
  if (t.referrer && isInternalRef(hostOf(t.referrer))) return 'GTM Debug'
  const { source, medium } = inferSourceMedium(t)
  const src = source.toLowerCase()
  const med = medium.toLowerCase()
  const paid = /^(.*cp.*|ppc|sem|retargeting|paid.*)$/.test(med)

  if (src === '(direct)' && med === '(none)') return 'Direct'
  const kind = kindOf(src)

  if (/^(display|banner|expandable|interstitial|cpm)$/.test(med)) return 'Display'
  if (kind === 'search' && paid) return 'Paid Search'
  if (kind === 'social' && paid) return 'Paid Social'
  if (kind === 'video' && paid) return 'Paid Video'
  if (paid) return 'Paid Other'
  if (kind === 'ai' || med === 'ai-assistant') return 'AI Assistant'
  if (med === 'email' || src === 'email' || med === 'e-mail') return 'Email'
  if (med === 'affiliate') return 'Affiliates'
  if (kind === 'search') return 'Organic Search'
  if (kind === 'video') return 'Organic Video'
  if (kind === 'social' || /^(social|social-network|social-media|sm)$/.test(med)) return 'Organic Social'
  if (med === 'referral' || t.referrer) return 'Referral'
  return 'Unassigned'
}

/* ------------------------------------------------------------------ */
/* session + first-touch persistence                                   */
/* ------------------------------------------------------------------ */

/** Initialize/refresh persistence. Safe to call on every page view. */
export function initTraffic() {
  if (!isBrowser()) return
  try {
    const now = Date.now()
    const touch = captureTouch()

    // --- our session id (30-min inactivity window) ---
    const lastSeen = Number(sess.getItem(SESSION_LAST_SEEN) || 0)
    const expired = now - lastSeen > SESSION_TIMEOUT_MS
    if (!sess.getItem(SESSION_ID_KEY) || expired) {
      sess.setItem(SESSION_ID_KEY, uuid())
      sess.removeItem(SESSION_KEY) // new session -> new session attribution
      sess.removeItem('mk_session_views')
      sess.removeItem('mk_session_engaged')
    }
    sess.setItem(SESSION_LAST_SEEN, String(now))
    // mirror session id into a session cookie so the server can read it
    setCookie('mk_sid', sess.getItem(SESSION_ID_KEY), 0)

    // --- first-touch: only set once, ever (localStorage + 400-day cookie) ---
    if (!local.getItem(FIRST_KEY)) {
      local.setItem(FIRST_KEY, JSON.stringify(touch))
    }
    // keep the first-touch cookie in sync (backfills if the cookie was cleared)
    if (!getCookie('mk_first_touch')) {
      const firstStored = JSON.parse(local.getItem(FIRST_KEY) || 'null') || touch
      setCookie('mk_first_touch', compactTouch(firstStored), 400)
    }

    // --- session-touch: first signal of the session wins; a NEW signal
    //     mid-session (e.g. user re-enters via an ad) overwrites it ---
    const existing = sess.getItem(SESSION_KEY)
    if (!existing || (hasSignal(touch) && !hasSignal(JSON.parse(existing)))) {
      sess.setItem(SESSION_KEY, JSON.stringify(touch))
    }
    // mirror session-touch into a session cookie (kept fresh each page)
    const sessStored = JSON.parse(sess.getItem(SESSION_KEY) || 'null') || touch
    setCookie('mk_session_touch', compactTouch(sessStored), 0)
  } catch { /* storage blocked - degrade silently */ }
}

/** Everything we know about how this visitor was acquired. */
export function getTrafficData() {
  if (!isBrowser()) return null
  try {
    initTraffic()
    const first = JSON.parse(local.getItem(FIRST_KEY) || 'null') || captureTouch()
    const session = JSON.parse(sess.getItem(SESSION_KEY) || 'null') || captureTouch()
    const firstSM = inferSourceMedium(first)
    const sessionSM = inferSourceMedium(session)

    return {
      // identifiers
      gaClientId: ga4ClientId(),
      gaSessionId: gaSession().sessionId,
      sessionId: sess.getItem(SESSION_ID_KEY) || '',
      // click ids (session touch has priority; falls back to first touch)
      clickIds: { ...first.clickIds, ...session.clickIds },
      otherClickIds: { ...first.otherClickIds, ...session.otherClickIds },
      // first touch
      firstSource: firstSM.source,
      firstMedium: firstSM.medium,
      firstCampaign: first.campaign || '',
      firstTerm: first.term || '',
      firstContent: first.content || '',
      firstChannelGroup: channelGroup(first),
      firstTouchAt: first.at || '',
      // session touch
      sessionSource: sessionSM.source,
      sessionMedium: sessionSM.medium,
      sessionCampaign: session.campaign || '',
      sessionTerm: session.term || '',
      sessionContent: session.content || '',
      sessionChannelGroup: channelGroup(session),
      // context
      referrerUrl: session.referrer || first.referrer || '',
      landingPage: session.landingPage || first.landingPage || '',
      userAgent: navigator.userAgent || '',
    }
  } catch {
    return null
  }
}
