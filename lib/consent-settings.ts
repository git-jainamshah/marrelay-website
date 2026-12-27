/**
 * What the admin can change about the cookie banner (Admin > Cookie banner).
 * Plain data, used by the server, the banner and the admin screen alike.
 * Which rules a place gets is law, not a setting: see lib/consent-region.ts.
 */
export const DO_NOT_SELL = 'Do Not Sell or Share My Personal Information'

export type BannerText = { lead: string; optIn: string; optOut: string; accept: string; reject: string; choose: string; save: string }
export type BannerButton = 'accept' | 'reject' | 'choose'
/** Which of the visitor's choices switches a Google signal on. */
export type SignalRule = 'analytics' | 'marketing' | 'always' | 'never'

export const SIGNALS = ['analytics_storage', 'ad_storage', 'ad_user_data', 'ad_personalization', 'personalization_storage', 'functionality_storage', 'security_storage'] as const
export type Signal = (typeof SIGNALS)[number]
/** Anything that tracks must wait for a choice, so "always" is only offered where nothing is tracked. */
export const signalRules = (s: Signal): SignalRule[] =>
  s === 'security_storage' || s === 'functionality_storage' ? ['always', 'analytics', 'marketing', 'never'] : ['analytics', 'marketing', 'never']

export type ConsentCfg = {
  en: BannerText
  fr: BannerText
  order: BannerButton[]
  gpc: boolean
  reload: 'withdraw' | 'always' | 'never'
  gcm: Record<Signal, SignalRule>
}

export const CONSENT_DEFAULTS: ConsentCfg = {
  en: {
    lead: 'We and our partners use cookies to see what works and measure our ads.',
    optIn: 'Optional ones stay off until you accept.', optOut: 'You can say no at any time.',
    accept: 'Accept', reject: 'Reject', choose: 'Settings', save: 'Save my choice',
  },
  fr: {
    lead: 'Nos partenaires et nous utilisons des témoins pour voir ce qui fonctionne et mesurer nos publicités.',
    optIn: 'Les témoins facultatifs restent désactivés tant que vous n\'acceptez pas.', optOut: 'Vous pouvez refuser à tout moment.',
    accept: 'Accepter', reject: 'Refuser', choose: 'Paramètres', save: 'Enregistrer mon choix',
  },
  order: ['accept', 'reject', 'choose'],
  gpc: true,
  reload: 'withdraw',
  gcm: {
    analytics_storage: 'analytics', ad_storage: 'marketing', ad_user_data: 'marketing', ad_personalization: 'marketing',
    personalization_storage: 'never', functionality_storage: 'always', security_storage: 'always',
  },
}

const LIMIT: Record<keyof BannerText, number> = { lead: 200, optIn: 140, optOut: 140, accept: 24, reject: 24, choose: 24, save: 32 }

/** Fills gaps and drops anything unexpected, so a bad save can never break the banner. */
export function cleanConsentCfg(v: any): ConsentCfg {
  const d = CONSENT_DEFAULTS
  const text = (x: any, base: BannerText) => Object.fromEntries((Object.keys(base) as (keyof BannerText)[]).map((k) => {
    const s = typeof x?.[k] === 'string' ? x[k].replace(/\s*\u2014\s*/g, ', ').replace(/\s+/g, ' ').trim().slice(0, LIMIT[k]) : ''
    return [k, s || base[k]]
  })) as BannerText
  const order = [...new Set(Array.isArray(v?.order) ? v.order : [])].filter((b): b is BannerButton => d.order.includes(b as BannerButton))
  return {
    en: text(v?.en, d.en), fr: text(v?.fr, d.fr),
    order: order.length === 3 ? order : d.order,
    gpc: v?.gpc !== false,
    reload: ['withdraw', 'always', 'never'].includes(v?.reload) ? v.reload : d.reload,
    gcm: Object.fromEntries(SIGNALS.map((s) => [s, signalRules(s).includes(v?.gcm?.[s]) ? v.gcm[s] : d.gcm[s]])) as ConsentCfg['gcm'],
  }
}
