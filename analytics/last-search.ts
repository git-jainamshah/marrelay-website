import { trackSiteSearch } from './events'

/** One search, one event: the header search and the results page can both see the same term. */
let last = ''
export function trackSearchOnce(term: string, count: number) {
  const t = term.trim().toLowerCase()
  if (t.length < 2 || t === last) return
  last = t
  trackSiteSearch(term.trim(), count)
}
