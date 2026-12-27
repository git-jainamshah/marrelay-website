/**
 * Server-side readers for admin-managed site settings (company profile,
 * social links) with hardcoded fallbacks so the public site never breaks
 * if the database is unavailable.
 */
import { SOCIALS as SOCIAL_DEFAULTS } from './social'
import { LEGAL_EMAIL } from './legal'
import { cleanConsentCfg, type ConsentCfg } from './consent-settings'

export type Company = {
  name: string; tagline: string
  addressLine1: string; addressLine2: string
  email: string; phone: string
  /** Legal and privacy matters. */
  legalEmail: string
  logoFull: string; logoIcon: string
}

export type SocialEntry = { platform: string; label: string; href: string; enabled: boolean }

export const COMPANY_DEFAULTS: Company = {
  name: 'Marrelay',
  tagline: 'Digital studio',
  addressLine1: 'Toronto, ON',
  addressLine2: 'Canada',
  email: 'hello@marrelay.com',
  legalEmail: LEGAL_EMAIL,
  phone: '',
  logoFull: '/assets/marrelay-header.png',
  logoIcon: '/assets/marrelay-mark.png',
}

export async function getCompany(): Promise<Company> {
  try {
    const { getSetting } = require('./admin/db') as typeof import('./admin/db')
    const c = await getSetting<Company>('company')
    return { ...COMPANY_DEFAULTS, ...(c ?? {}), legalEmail: c?.legalEmail || LEGAL_EMAIL }
  } catch {
    return COMPANY_DEFAULTS
  }
}

/** Enabled socials only - what the live site should show. */
export async function getEnabledSocials(): Promise<SocialEntry[]> {
  try {
    const { getSetting } = require('./admin/db') as typeof import('./admin/db')
    const s = await getSetting<SocialEntry[]>('socials')
    if (!s) throw new Error('none')
    return s.filter((x) => x.enabled && x.href)
  } catch {
    return SOCIAL_DEFAULTS.map((s) => ({ platform: s.name, label: s.label, href: s.href, enabled: true }))
  }
}

/** The cookie banner as set in Admin > Cookie banner. */
export async function getConsentCfg(): Promise<ConsentCfg> {
  try {
    const { getSetting } = require('./admin/db') as typeof import('./admin/db')
    return cleanConsentCfg(await getSetting('consent'))
  } catch {
    return cleanConsentCfg(null)
  }
}
