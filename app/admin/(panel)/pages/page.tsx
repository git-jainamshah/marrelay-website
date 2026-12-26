'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ExternalLink, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import type { SitePage } from '@/lib/site-pages'

type P = SitePage & { views: number }
const FILTERS = [{ k: 'all', l: 'All' }, { k: 'search', l: 'In search' }, { k: 'hidden', l: 'Kept out of search' }] as const

export default function PagesPage() {
  const [pages, setPages] = useState<P[] | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [f, setF] = useState<(typeof FILTERS)[number]['k']>('all')
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    fetch('/api/admin/pages', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => setPages(d.pages))
      .catch(() => setErr('The pages could not be loaded. Refresh to try again.'))
  }, [])

  // opens every page the way a visitor would, four at a time
  async function check() {
    if (!pages) return
    setChecking(true); setChecks({})
    const queue = [...pages]
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let p = queue.shift(); p; p = queue.shift()) {
        const { path } = p
        const ok = await fetch(path, { cache: 'no-store', credentials: 'omit' }).then((r) => r.ok, () => false)
        setChecks((c) => ({ ...c, [path]: ok }))
      }
    }))
    setChecking(false)
  }

  if (err) return <div className="ad-alert err">{err}</div>
  if (!pages) return <p className="ad-mut">Loading…</p>
  const words = q.trim().toLowerCase()
  const shown = pages.filter((p) => (f === 'all' || (f === 'search') === !!p.search) && (!words || `${p.title} ${p.path} ${p.group}`.toLowerCase().includes(words)))
  const groups = [...new Set(shown.map((p) => p.group))]
  const done = Object.keys(checks).length
  const broken = pages.filter((p) => checks[p.path] === false)

  return (
    <div className="ad-page">
      <PageHeader title="Site map" description={`All ${pages.length} pages on the site. Search engines are given ${pages.filter((p) => p.search).length} of them. New jobs join by themselves.`}
        actions={<>
          <a href="/sitemap.xml" target="_blank" className="ad-btn-ghost"><ExternalLink size={15} /> sitemap.xml</a>
          <button type="button" className="ad-btn" onClick={check} disabled={checking}><RefreshCw size={15} className={checking ? 'spin' : ''} /> {checking ? `Checking ${done} of ${pages.length}` : 'Check every page'}</button>
        </>} />
      {!checking && done > 0 && (
        <div className={`ad-alert ${broken.length ? 'err' : 'ok'}`} role="status" style={{ marginBottom: 20 }}>
          {broken.length ? `${broken.length} did not open: ${broken.map((p) => p.path).join(', ')}` : `All ${pages.length} pages open correctly.`}
        </div>
      )}
      <div className="ad-tools">
        <div className="ad-chips">{FILTERS.map((x) => <button key={x.k} type="button" className={f === x.k ? 'on' : ''} aria-pressed={f === x.k} onClick={() => setF(x.k)}>{x.l}</button>)}</div>
        <input className="ad-input" type="search" placeholder="Find a page" aria-label="Find a page" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {groups.map((g) => {
        const list = shown.filter((p) => p.group === g)
        return (
          <section key={g}>
            <h2 className="ad-gh">{g}<span>{list.length}</span></h2>
            <div className="ad-rows">
              {list.map((p) => (
                <div key={p.path} className="ad-row ad-pg">
                  <span className="t"><b><a href={p.path} target="_blank">{p.title}</a></b><small>{p.path}{p.why ? `. ${p.why}` : ''}</small></span>
                  <span className="ed">{p.edit?.map((e) => <Link key={e.label} href={e.href}>{e.label}</Link>)}</span>
                  <span className="m" title="Page views in the last 30 days, from visitors who allowed analytics">{p.views.toLocaleString('en-CA')} views</span>
                  {p.path in checks
                    ? <span className={`ad-badge ${checks[p.path] ? 'green' : 'red'}`} style={{ justifySelf: 'end' }}>{checks[p.path] ? 'Opens' : 'Broken'}</span>
                    : <span className={`ad-badge ${p.search ? 'blue' : 'grey'}`} style={{ justifySelf: 'end' }}>{p.search ? 'In search' : 'Not in search'}</span>}
                </div>
              ))}
            </div>
          </section>
        )
      })}
      {shown.length === 0 && <p className="ad-mut">No page matches.</p>}
      <p className="ad-hint" style={{ marginTop: 28 }}>Views are for the last 30 days. The links on each row open the screen that changes that part of the page. Headlines and articles are part of the site code.</p>
    </div>
  )
}
