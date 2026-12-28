/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next'
import Link from 'next/link'
import { siteSearch } from '@/lib/site-search'
import { getOpenRoles } from '@/lib/careers-store'
import { getSlots } from '@/lib/media-slots-server'
import { rimg } from '@/lib/img'
import SearchTrack from '@/components/SearchTrack'

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search services, guides, worked examples and open roles.',
  robots: { index: false, follow: true },
}

const POPULAR = ['New website', 'Redesign', 'Tracking', 'Google ads', 'CAD drawings', 'Pricing', 'Jobs']

/** Bold the words that matched. */
function Mark({ text, terms }: { text: string; terms: string[] }) {
  const t = terms.filter((x) => x.length > 2)
  if (!t.length) return <>{text}</>
  const re = new RegExp(`(\\b(?:${t.join('|')})[a-z0-9]*)`, 'gi')
  return <>{text.split(re).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</>
}

export default async function SearchPage({ searchParams }: { searchParams: { q?: string | string[] } }) {
  const q = String([searchParams.q ?? ''].flat()[0] ?? '').trim().slice(0, 80)
  const [roles, slots] = await Promise.all([getOpenRoles(), getSlots()])
  const r = siteSearch(q, roles)
  let pos = 0

  return (
    <section className="v-wrap v-top-sm v-sr">
      <form action="/search" role="search">
        <h1><label htmlFor="sr-q">{q ? 'Results for' : 'What are you looking for?'}</label></h1>
        <div className="f">
          <input id="sr-q" key={q} name="q" type="search" defaultValue={q} placeholder="Try “redesign”" autoComplete="off" spellCheck={false} enterKeyHint="search" maxLength={80} required />
          <button type="submit" className="btn btn-dark">Search</button>
        </div>
      </form>

      <SearchTrack term={q} count={r.count}>
        {!q && <p className="v-sr-pop">{POPULAR.map((p) => <Link key={p} href={`/search?q=${encodeURIComponent(p.toLowerCase())}`}>{p}</Link>)}</p>}

        {q && r.count > 0 && (
          <p className="n" role="status">
            {r.corrected ? <>Showing results for <b>{r.corrected}</b>. </> : null}
            {r.count === 1 ? '1 result' : `${r.count} results`}
          </p>
        )}

        {q && !r.count && !r.meanings.length && (
          <div className="v-sr-none">
            <h2>Nothing matches that.</h2>
            <p>Try one simple word, or just ask us. A person replies.</p>
            <div className="ctas">
              <Link href="/contact" className="btn btn-dark">Ask us <span aria-hidden="true">→</span></Link>
              <Link href="/services" className="v-link">See services</Link>
            </div>
            <p className="v-sr-pop">{POPULAR.map((p) => <Link key={p} href={`/search?q=${encodeURIComponent(p.toLowerCase())}`}>{p}</Link>)}</p>
          </div>
        )}

        {r.meanings.length > 0 && (
          <div className="v-sr-mean">
            <h2>Which one do you need?</h2>
            <ul>
              {r.meanings.map((m) => (
                <li key={m.url}>
                  <Link href={m.url} data-pos={pos++}>
                    <span className="m"><img {...rimg(slots[m.slot], '(max-width: 760px) 34vw, 31vw')} alt="" decoding="async" /></span>
                    <span className="tx"><b>{m.title}</b><small>{m.text}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {r.groups.map((g) => {
          const row = (h: (typeof g.hits)[number]) => (
            <li key={h.url}>
              <Link href={h.url} data-pos={pos++}>
                <span className="tx"><span className="t">{h.title}</span><span className="d"><Mark text={h.text} terms={r.terms} /></span></span>
                {h.slot && slots[h.slot] ? <span className="m"><img {...rimg(slots[h.slot], '180px')} alt="" loading="lazy" decoding="async" /></span> : <span className="ar" aria-hidden="true">→</span>}
              </Link>
            </li>
          )
          return (
            <div className="v-sr-g" key={g.name}>
              <h2>{g.name}</h2>
              <div>
                <ul>{g.hits.slice(0, 3).map(row)}</ul>
                {g.hits.length > 3 && <details><summary>{g.hits.length - 3} more</summary><ul>{g.hits.slice(3).map(row)}</ul></details>}
              </div>
            </div>
          )
        })}
      </SearchTrack>
    </section>
  )
}
