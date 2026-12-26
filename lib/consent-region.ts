/**
 * Which consent rules a visitor gets. middleware.ts works this out from the
 * country Vercel reports and hands it to the page in the `mr_region` cookie.
 *
 *   global      US (outside California), Canada (outside Quebec), rest of world: on until refused
 *   california  on until refused, with "Do Not Sell or Share My Personal Information"
 *   quebec      off until accepted (Law 25)
 *   gdpr        EU, EEA, UK, Switzerland: off until accepted
 *
 * An unknown location gets the strictest rules.
 */
export type ConsentRegion = 'global' | 'california' | 'quebec' | 'gdpr'
export const REGIONS: ConsentRegion[] = ['global', 'california', 'quebec', 'gdpr']
export const REGION_COOKIE = 'mr_region'

const GDPR = new Set(
  // EU members, then EEA + Switzerland + UK, then their territories with a country code of their own
  ('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE ' +
   'IS LI NO CH GB GG JE IM GI AX GF GP MQ RE YT MF').split(' '),
)

export function regionFor(country?: string | null, subdivision?: string | null): ConsentRegion {
  if (!country || GDPR.has(country)) return 'gdpr'
  // Vercel cannot always tell the state or province: then the stricter of the two applies
  if (country === 'CA' && (!subdivision || subdivision === 'QC')) return 'quebec'
  if (country === 'US' && (!subdivision || subdivision === 'CA')) return 'california'
  return 'global'
}
