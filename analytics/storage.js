/**
 * Consent-aware storage for everything the site's own analytics remembers.
 *
 * While analytics is not allowed, values live in memory only: they last while
 * the tab is open and nothing is written to the device. On "yes" they are saved;
 * on "no" anything saved earlier is removed. Consent itself: lib/consent.ts.
 */
const mem = { local: {}, session: {}, cookie: {} }

const OWN_LOCAL = ['mk_first_touch', 'mr_vid', 'mk_session_touch', 'mk_session_id', 'mk_session_last_seen', 'mk_session_views', 'mk_session_engaged']
// the mk_* names here were kept per tab until December 2026; still listed so a refusal clears them
const OWN_SESSION = ['mk_session_touch', 'mk_session_id', 'mk_session_last_seen', 'mr_sid']
const OWN_COOKIES = ['mk_sid', 'mk_first_touch', 'mk_session_touch', 'mk_cid', 'mk_last_sess', 'mk_sessions', 'mk_first_ts', 'mk_user_type', 'mk_uid']

export function analyticsAllowed() {
  return typeof window !== 'undefined' && !!window.mrConsent?.analytics
}

function area(kind) {
  const real = () => (kind === 'local' ? window.localStorage : window.sessionStorage)
  return {
    getItem: (k) => (analyticsAllowed() ? real().getItem(k) : mem[kind][k] ?? null),
    setItem: (k, v) => { if (analyticsAllowed()) real().setItem(k, v); else mem[kind][k] = String(v) },
    removeItem: (k) => { delete mem[kind][k]; if (analyticsAllowed()) real().removeItem(k) },
  }
}
export const local = area('local')
export const session = area('session')

function writeCookie(name, value, days) {
  const maxAge = days ? `; Max-Age=${Math.floor(days * 86400)}` : ''
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/${maxAge}; SameSite=Lax${secure}`
}

/** days = 0 makes a session cookie. */
export function setOwnCookie(name, value, days) {
  try {
    if (analyticsAllowed()) writeCookie(name, value, days)
    else mem.cookie[name] = { value: String(value), days }
  } catch { /* blocked - degrade */ }
}
/** The in-memory value of one of our own cookies, while consent is not given. */
export function memoryCookie(name) {
  return analyticsAllowed() ? '' : mem.cookie[name]?.value || ''
}
/** Our cookies must not be read back from an earlier visit without consent. */
export function isOwnCookie(name) {
  return OWN_COOKIES.includes(name)
}

/** Analytics was just allowed: save what this visit has gathered so far. */
export function saveMemory() {
  try {
    // who they are and how they first came is kept from before; this visit replaces an older one
    for (const [k, v] of Object.entries(mem.local)) if (k.startsWith('mk_session') || !localStorage.getItem(k)) localStorage.setItem(k, v)
    for (const [k, v] of Object.entries(mem.session)) sessionStorage.setItem(k, v)
    for (const [k, c] of Object.entries(mem.cookie)) writeCookie(k, c.value, c.days)
  } catch { /* storage blocked */ }
}

/** Remove first-party cookies by name, on this host and its parent domain. */
export function dropCookies(match) {
  const host = window.location.hostname
  const parent = '.' + host.split('.').slice(-2).join('.')
  document.cookie.split('; ').map((c) => c.split('=')[0]).filter(match).forEach((n) => {
    for (const d of ['', `; Domain=${host}`, `; Domain=${parent}`]) document.cookie = `${n}=; Path=/; Max-Age=0${d}`
  })
}

/** Analytics was refused or withdrawn: remove everything we had saved. */
export function forgetAnalytics() {
  try {
    OWN_LOCAL.forEach((k) => localStorage.removeItem(k))
    OWN_SESSION.forEach((k) => sessionStorage.removeItem(k))
    dropCookies((n) => isOwnCookie(n) || /^_ga(_|$)|^_gid$|^_gat/.test(n))
  } catch { /* storage blocked */ }
}

/**
 * The GA4 session, from the _ga_XXXX cookie. Two formats are in use:
 *   GS1.1.<id>.<number>.<engaged>...        until spring 2025
 *   GS2.1.s<id>$o<number>$g<engaged>$t...   since then
 */
export function gaSession() {
  const none = { sessionId: '', sessionNumber: '' }
  if (typeof document === 'undefined') return none
  const m = document.cookie.match(/(?:^|; )_ga_[A-Z0-9]+=([^;]+)/)
  if (!m) return none
  const v = decodeURIComponent(m[1])
  const two = v.match(/^GS2\.\d+\.(.+)$/)
  if (two) {
    const part = Object.fromEntries(two[1].split('$').map((x) => [x[0], x.slice(1)]))
    return { sessionId: part.s || '', sessionNumber: part.o || '' }
  }
  const one = v.split('.')
  return { sessionId: one[2] || '', sessionNumber: one[3] || '' }
}
