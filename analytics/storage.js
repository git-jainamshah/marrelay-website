/**
 * Consent-aware storage for everything the site's own analytics remembers.
 *
 * Until a visitor allows analytics, values live in memory only: they last while
 * the tab is open and nothing is written to the device. On "yes" they are saved;
 * on "no" anything saved earlier is removed. Consent itself: lib/consent.ts.
 */
const mem = { local: {}, session: {}, cookie: {} }

const OWN_LOCAL = ['mk_first_touch', 'mr_vid']
const OWN_SESSION = ['mk_session_touch', 'mk_session_id', 'mk_session_last_seen', 'mr_sid']
const OWN_COOKIES = ['mk_sid', 'mk_first_touch', 'mk_session_touch', 'mk_cid', 'mk_last_sess', 'mk_sessions', 'mk_first_ts', 'mk_user_type', 'mk_uid']

export function analyticsAllowed() {
  return typeof document !== 'undefined' && /(?:^|; )mr_consent=1\.1/.test(document.cookie)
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
    for (const [k, v] of Object.entries(mem.local)) if (!localStorage.getItem(k)) localStorage.setItem(k, v)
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
