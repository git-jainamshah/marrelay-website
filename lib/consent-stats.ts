/**
 * How many people say yes or no, by place. Server only.
 * Counts and nothing else: no visitor, no id, no address, so there is nothing personal to protect or delete.
 */
import { q, run } from '@/lib/admin/pg'
import type { ConsentRegion } from '@/lib/consent-region'

/** shown = the banner on arrival; later_* = someone changing an earlier answer. */
export const CONSENT_COUNTS = ['shown', 'yes', 'some', 'no', 'later_yes', 'later_some', 'later_no'] as const
export type ConsentCount = (typeof CONSENT_COUNTS)[number]

let ready: Promise<unknown> | null = null
const ensure = () => (ready ??= run(`CREATE TABLE IF NOT EXISTS consent_counts (
  day DATE NOT NULL, country TEXT NOT NULL, area TEXT NOT NULL, rules TEXT NOT NULL, gpc BOOLEAN NOT NULL, what TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, country, area, rules, gpc, what))`).catch((e) => { ready = null; throw e }))

export async function countConsent(what: ConsentCount, at: { country: string; area: string; rules: ConsentRegion; gpc: boolean }) {
  await ensure()
  await run(`INSERT INTO consent_counts (day, country, area, rules, gpc, what, n) VALUES ((now() AT TIME ZONE 'America/Toronto')::date, $1, $2, $3, $4, $5, 1)
    ON CONFLICT (day, country, area, rules, gpc, what) DO UPDATE SET n = consent_counts.n + 1`, [at.country, at.area, at.rules, at.gpc, what])
}

export type ConsentRow = { country: string; area: string; rules: ConsentRegion } & Record<ConsentCount, number> & { gpc: number }
export async function consentReport(days: number): Promise<ConsentRow[]> {
  await ensure()
  return q<ConsentRow>(`SELECT country, area, rules, ${CONSENT_COUNTS.map((c) => `COALESCE(SUM(n) FILTER (WHERE what = '${c}'), 0)::int AS ${c}`).join(', ')},
      COALESCE(SUM(n) FILTER (WHERE gpc AND what = 'shown'), 0)::int AS gpc
    FROM consent_counts WHERE day > (now() AT TIME ZONE 'America/Toronto')::date - $1::int
    GROUP BY country, area, rules ORDER BY shown DESC, yes DESC, country, area`, [days])
}
