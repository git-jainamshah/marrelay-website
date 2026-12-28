'use client'

import { useEffect } from 'react'
import { trackSiteSearchSelect } from '@/analytics/events'
import { trackSearchOnce } from '@/analytics/last-search'

/** Reports the search, and which result was opened. Links inside carry data-pos. */
export default function SearchTrack({ term, count, children }: { term: string; count: number; children: React.ReactNode }) {
  useEffect(() => { if (term) trackSearchOnce(term, count) }, [term, count])
  return (
    <div onClick={(e) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-pos]')
      if (a && term) trackSiteSearchSelect(term, a.getAttribute('href') ?? '', Number(a.dataset.pos), count)
    }}>{children}</div>
  )
}
