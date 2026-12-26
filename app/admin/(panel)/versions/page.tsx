'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, X } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import HistoryDrawer from '@/components/admin/HistoryDrawer'
import { Modal } from '@/components/admin/ui'
import { SETTING_LABELS, type SettingKey } from '@/lib/admin/settings-keys'
import { fmtDateTime, fmtRelative } from '@/lib/admin/dates'
import type { Release, Releases } from '@/lib/admin/releases'

type Change = { id: number; key: SettingKey; by: string | null; note: string | null; at: string; current: boolean }
type Site = Releases & { repo: string }

/** "fix(video): make it start" reads as "Make it start". */
const plain = (t: string) => { const x = t.replace(/^\w+(\([^)]*\))?!?:\s+/, ''); return x.charAt(0).toUpperCase() + x.slice(1) }

const get = async (query: string) => {
  const r = await fetch(`/api/admin/versions?${query}`, { cache: 'no-store' })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'This could not be loaded. Refresh to try again.')
  return d
}

export default function VersionsPage() {
  const [tab, setTab] = useState<'site' | 'content'>('site')
  return (
    <div className="ad-page">
      <PageHeader title="Version history" description="Every version of the website, and every saved change to its content. Go back to any of them." />
      <div className="ad-tools">
        <div className="ad-chips">
          <button type="button" className={tab === 'site' ? 'on' : ''} aria-pressed={tab === 'site'} onClick={() => setTab('site')}>Website versions</button>
          <button type="button" className={tab === 'content' ? 'on' : ''} aria-pressed={tab === 'content'} onClick={() => setTab('content')}>Content changes</button>
        </div>
      </div>
      {tab === 'site' ? <SiteVersions /> : <ContentChanges />}
    </div>
  )
}

function SiteVersions() {
  const [branch, setBranch] = useState('main')
  const [data, setData] = useState<Site | null>(null)
  const [page, setPage] = useState(1)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Release | null>(null)

  useEffect(() => {
    let on = true
    setErr(''); setBusy(true)
    get(`branch=${encodeURIComponent(branch)}&page=1`).then((d) => { if (on) { setData(d); setPage(1) } }, (e) => on && setErr(e.message)).finally(() => on && setBusy(false))
    return () => { on = false }
  }, [branch])

  async function more() {
    setBusy(true)
    try {
      const d: Site = await get(`branch=${encodeURIComponent(branch)}&page=${page + 1}`)
      setData((x) => x && { ...d, list: [...x.list, ...d.list.filter((r) => !x.list.some((y) => y.sha === r.sha))] })
      setPage(page + 1)
    } catch (e) { setErr((e as Error).message) }
    setBusy(false)
  }

  if (err && !data) return <div className="ad-alert err" role="alert">{err}</div>
  if (!data) return <p className="ad-mut">Loading…</p>
  const words = q.trim().toLowerCase()
  const shown = data.list.filter((r) => !words || `${r.title} ${r.details} ${r.sha}`.toLowerCase().includes(words))

  return (
    <>
      <div className="ad-tools">
        <label className="ad-inline">Show
          <select value={branch} onChange={(e) => setBranch(e.target.value)}>
            {data.places.map((p) => <option key={p.branch} value={p.branch}>{p.label}</option>)}
          </select>
        </label>
        <input className="ad-input" type="search" placeholder="Search versions" aria-label="Search versions" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {err && <div className="ad-alert err" role="alert">{err}</div>}
      <div className="ad-rows" aria-busy={busy}>
        {shown.map((r) => {
          const at = data.places.filter((p) => p.sha === r.sha)
          return (
            <button key={r.sha} type="button" className="ad-row ad-vr" onClick={() => setOpen(r)}>
              <span className="t"><b>{plain(r.title)}</b><small>{r.author}, {fmtRelative(r.date)}</small></span>
              <span className="ed">{at.map((p) => <span key={p.branch} className={`ad-badge ${p.branch === 'main' ? 'green' : 'grey'}`}>{p.branch === 'main' ? 'Live now' : p.label}</span>)}</span>
              <span className="m">{r.sha.slice(0, 7)}</span>
            </button>
          )
        })}
      </div>
      {!shown.length && <p className="ad-mut" style={{ marginTop: 18 }}>{words ? 'No version matches. Older ones may need loading first.' : 'No versions yet.'}</p>}
      {data.more && <button type="button" className="ad-btn-ghost" style={{ marginTop: 24 }} onClick={more} disabled={busy}>{busy ? 'Loading…' : 'Show older versions'}</button>}
      {open && <VersionModal r={open} repo={data.repo} live={data.places.some((p) => p.branch === 'main' && p.sha === open.sha)} onClose={() => setOpen(null)} />}
    </>
  )
}

function VersionModal({ r, repo, live, onClose }: { r: Release; repo: string; live: boolean; onClose: () => void }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  const [copied, setCopied] = useState(false)
  useEffect(() => { get(`url=${r.sha}`).then((d) => setUrl(d.url), () => setUrl(null)) }, [r.sha])

  return (
    <Modal onClose={onClose} wide>
      <button type="button" className="ad-icon-btn ad-modal-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
      <h3>{plain(r.title)}</h3>
      <p className="ad-mut">{r.author}, {fmtDateTime(r.date)}</p>
      {r.details && <p className="ad-vr-body">{r.details}</p>}
      <div className="ad-vr-links">
        {url && <a href={url} target="_blank" rel="noreferrer" className="ad-btn"><ExternalLink size={15} /> Open this version</a>}
        <a href={`https://github.com/${repo}/commit/${r.sha}`} target="_blank" rel="noreferrer" className="ad-btn-ghost"><ExternalLink size={15} /> See what changed</a>
        <button type="button" className="ad-btn-ghost" onClick={() => navigator.clipboard?.writeText(r.sha).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy version ID'}</button>
      </div>
      {url === undefined && <p className="ad-hint">Looking for a copy you can open…</p>}
      {url === null && <p className="ad-hint">There is no built copy of this version to open.</p>}
      {live ? <p className="ad-hint">This is the version visitors see now.</p> : (
        <div className="ad-vr-how">
          <h4>Bring this version back</h4>
          <ol>
            <li>Open this project in Vercel and go to <b>Deployments</b>.</li>
            <li>Filter by <b>Production</b> and find <b>{r.sha.slice(0, 7)}</b>.</li>
            <li>Open its menu and choose <b>Instant Rollback</b>. The newer version is kept, so you can return to it.</li>
          </ol>
          <p className="ad-hint">Only versions that were live before can be rolled back this way. Prices, leads and other saved content stay as they are.</p>
        </div>
      )}
    </Modal>
  )
}

function ContentChanges() {
  const [list, setList] = useState<Change[] | null>(null)
  const [err, setErr] = useState('')
  const [key, setKey] = useState('')
  const [open, setOpen] = useState<SettingKey | null>(null)
  const load = useCallback(() => { get('content=1').then((d) => setList(d.changes), (e) => setErr(e.message)) }, [])
  useEffect(load, [load])
  const keys = useMemo(() => [...new Set((list || []).map((c) => c.key))], [list])

  if (err) return <div className="ad-alert err" role="alert">{err}</div>
  if (!list) return <p className="ad-mut">Loading…</p>
  if (!list.length) return <div className="ad-empty"><b>No changes yet</b><span>Each time someone saves the top bar, a legal page, the company profile or another setting, the earlier copy is kept here.</span></div>
  const shown = list.filter((c) => !key || c.key === key)
  return (
    <>
      <div className="ad-tools">
        <label className="ad-inline">Show
          <select value={key} onChange={(e) => setKey(e.target.value)}>
            <option value="">Everything</option>
            {keys.map((k) => <option key={k} value={k}>{SETTING_LABELS[k]}</option>)}
          </select>
        </label>
      </div>
      <div className="ad-rows">
        {shown.map((c) => (
          <button key={`${c.key}-${c.id}`} type="button" className="ad-row ad-vr" onClick={() => setOpen(c.key)}>
            <span className="t"><b>{SETTING_LABELS[c.key]}</b><small>{c.by ? c.by.split('@')[0] : 'Before the first edit'}{c.note && c.note !== 'Before first edit' ? `, ${c.note}` : ''}</small></span>
            <span className="ed">{c.current && <span className="ad-badge green">In use</span>}</span>
            <span className="m" title={fmtDateTime(c.at)}>{fmtRelative(c.at)}</span>
          </button>
        ))}
      </div>
      <p className="ad-hint" style={{ marginTop: 24 }}>Open one to see earlier copies and restore them. Prices and jobs are edited on their own screens and are not kept here.</p>
      {open && <HistoryDrawer settingKey={open} onClose={() => setOpen(null)} onRestored={load} />}
    </>
  )
}
