'use client'

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, Copy, ExternalLink, File as FileIcon, Film, Play, RotateCcw, Search, Trash2, Upload, X } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import { Modal } from '@/components/admin/ui'
import { useToast } from '@/components/admin/Toast'
import { fmtDate } from '@/lib/admin/dates'
import { fmtBytes, GB, MB } from '@/lib/admin/bytes'
import { loadSetting, saveSetting } from '@/lib/admin/client'
import { type StorageCfg } from '@/lib/admin/settings-keys'
import { extOf, UPLOAD_TYPES, type FileKind, type FilesResponse, type SiteFile } from '@/lib/admin/files-types'
import { uploadFile } from '@/lib/admin/upload'
import { rimg } from '@/lib/img'

type Tab = 'overview' | FileKind | 'deleted'
type Filter = 'all' | 'used' | 'unused' | 'big'
type Sort = 'new' | 'big' | 'name'

const KINDS: { k: FileKind; label: string; color: string }[] = [
  { k: 'photo', label: 'Photos', color: '#D7262C' },
  { k: 'video', label: 'Videos', color: '#3F5EA8' },
  { k: 'file', label: 'Files', color: '#2F8F6B' },
]
const DB_COLOR = '#8A5FB0'
/** Past these sizes a file is worth a second look. */
const BIG: Record<FileKind, number> = { photo: MB, video: 15 * MB, file: 10 * MB }

const sum = (xs: SiteFile[]) => xs.reduce((n, f) => n + f.size, 0)
const unused = (f: SiteFile) => !f.links.length
const big = (f: SiteFile) => f.size / (f.kind === 'video' ? f.parts || 1 : 1) > BIG[f.kind]
const count = (n: number, one = 'file') => `${n.toLocaleString('en-CA')} ${one}${n === 1 ? '' : 's'}`
const pct = (a: number, b: number) => { const p = (a / b) * 100; return p > 0 && p < 1 ? 'Under 1%' : `${Math.round(p)}%` }
const isLogo = (f: SiteFile) => /\.(svg|png|gif)$/i.test(f.relPath)
const month = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { month: 'long', year: 'numeric', timeZone: 'America/Toronto' })

function Thumb({ f, big: large }: { f: SiteFile; big?: boolean }) {
  if (f.kind === 'video') return <video src={`${f.relPath}#t=0.1`} muted playsInline preload="metadata" controls={large} loop={large} />
  if (f.kind === 'file') return <span className="ad-fx"><FileIcon size={large ? 34 : 18} strokeWidth={1.4} />{large && <b>{extOf(f.relPath).toUpperCase() || 'LISTS'}</b>}</span>
  return <img {...(large ? { src: f.relPath } : rimg(f.relPath, '180px'))} alt="" loading="lazy" className={isLogo(f) ? 'fit' : ''} />
}

function Bar({ used, limit, color }: { used: number; limit: number; color: string }) {
  const p = Math.min(100, (used / limit) * 100)
  return <div className="ad-room" role="img" aria-label={`${pct(used, limit)} used`}><i style={{ width: `${used ? Math.max(p, 0.6) : 0}%`, background: p >= 90 ? 'var(--brand)' : color }} /></div>
}

export default function FilesPage() {
  const { toast } = useToast()
  const [data, setData] = useState<FilesResponse | null>(null)
  const [failed, setFailed] = useState('')
  const [role, setRole] = useState('')
  const [tab, setTab] = useState<Tab>('overview')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('new')
  const [find, setFind] = useState('')
  const [picking, setPicking] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const [open, setOpen] = useState<SiteFile | null>(null)
  const [ask, setAsk] = useState<{ files: SiteFile[]; forever?: boolean } | null>(null)
  const [help, setHelp] = useState(false)
  const [limitGb, setLimitGb] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState<{ name: string; pct: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const load = useCallback(async (refresh = false) => {
    try {
      const r = await fetch(`/api/admin/media${refresh ? '?refresh=1' : ''}`, { cache: 'no-store' })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error)
      setData(d); setFailed('')
      return d as FilesResponse
    } catch (e: any) { setFailed(e?.message || 'The files could not be loaded.'); return null }
  }, [])
  useEffect(() => {
    load()
    fetch('/api/admin/me').then((r) => r.json()).then((d) => setRole(d.user?.role || '')).catch(() => {})
  }, [load])

  const canEdit = role === 'admin' || role === 'editor'
  const here = useMemo(() => (data?.media || []).filter((f) => !f.deleted), [data])
  const gone = useMemo(() => (data?.media || []).filter((f) => f.deleted), [data])
  const goneCount = gone.length + (data?.leftOut.length || 0)
  const idle = here.filter(unused)

  const go = (t: Tab, f: Filter = 'all', s: Sort = 'new') => { setTab(t); setFilter(f); setSort(s); setFind(''); setPicking(false); setPicked([]); window.scrollTo({ top: 0 }) }

  const shown = useMemo(() => {
    const words = find.trim().toLowerCase()
    return here
      .filter((f) => f.kind === tab)
      .filter((f) => (filter === 'all' ? true : filter === 'used' ? !unused(f) : filter === 'unused' ? unused(f) : big(f)))
      .filter((f) => !words || `${f.filename} ${f.links.map((l) => l.label).join(' ')}`.toLowerCase().includes(words))
      .sort((a, b) => (sort === 'big' ? b.size - a.size : sort === 'name' ? a.filename.localeCompare(b.filename) : b.addedAt.localeCompare(a.addedAt) || a.filename.localeCompare(b.filename)))
  }, [here, tab, filter, sort, find])

  const groups = useMemo(() => {
    if (sort !== 'new' || tab === 'file') return [['', shown] as const]
    const by = new Map<string, SiteFile[]>()
    for (const f of shown) by.set(month(f.addedAt), [...(by.get(month(f.addedAt)) || []), f])
    return [...by]
  }, [shown, sort, tab])

  async function change(action: 'delete' | 'restore' | 'forever', paths: string[]) {
    setBusy(true)
    const r = await fetch('/api/admin/media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, paths }) }).catch(() => null)
    const d = await r?.json().catch(() => null)
    setBusy(false); setAsk(null); setOpen(null); setPicking(false); setPicked([])
    if (!r?.ok) toast({ kind: 'err', title: 'Nothing was changed', detail: d?.error || 'Please try again.' })
    else {
      const n = paths.length - d.refused.length
      if (n) toast({ title: `${count(n)} ${action === 'delete' ? 'deleted' : action === 'restore' ? 'restored' : 'removed for good'}`, detail: action === 'delete' ? 'You can bring it back from Recently deleted.' : undefined })
      if (d.refused.length) toast({ kind: 'err', title: `${count(d.refused.length)} kept`, detail: `${d.refused[0].name}. ${d.refused[0].why}` })
    }
    load()
  }

  async function send(list: FileList | null) {
    const files = Array.from(list || [])
    if (!files.length) return
    let last: SiteFile | null = null
    for (const f of files) {
      setSending({ name: f.name, pct: 0 })
      try { last = await uploadFile(f, (p) => setSending({ name: f.name, pct: p })) } catch (e: any) { toast({ kind: 'err', title: `${f.name} was not uploaded`, detail: e.message }) }
    }
    setSending(null)
    if (last) { toast({ title: 'Uploaded', detail: files.length > 1 ? undefined : last.filename }); go(last.kind); load() }
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); toast({ title: 'Link copied' }) } catch { toast({ kind: 'err', title: 'Could not copy', detail: text }) }
  }

  if (!data) {
    return (
      <div className="ad-page">
        <PageHeader title="Files" />
        {failed ? <div className="ad-empty"><b>Files did not load</b><span>{failed}</span><button className="ad-btn-ghost sm" onClick={() => load()}>Try again</button></div> : <div className="ad-skel" style={{ height: 320 }} />}
      </div>
    )
  }

  const { uploads, database, missing } = data.storage
  const dbUsed = database?.used || 0
  const total = sum(data.media) + dbUsed
  const limit = uploads.limit
  const free = Math.max(0, limit - total)
  const uploaded = uploads.used + uploads.elsewhere
  const site = data.media.filter((f) => f.source === 'site')
  const parts = [
    ...KINDS.map((k) => { const xs = here.filter((f) => f.kind === k.k); return { ...k, key: k.k as string, n: xs.length, bytes: sum(xs), go: () => go(k.k) } }),
    ...(database ? [{ key: 'db', label: 'Database', color: DB_COLOR, n: 0, bytes: dbUsed, go: () => document.getElementById('database')?.scrollIntoView({ behavior: 'smooth' }) }] : []),
    ...(gone.length ? [{ key: 'gone', label: 'Recently deleted', color: '#A3A3A3', n: gone.length, bytes: sum(gone), go: () => go('deleted') }] : []),
  ]
  const tips = [
    ...KINDS.map((k) => ({ k, xs: idle.filter((f) => f.kind === k.k) })).filter((t) => t.xs.length).map(({ k, xs }) => ({ title: `${count(xs.length, k.k === 'file' ? 'file' : k.k)} not used anywhere`, note: 'Safe to delete.', bytes: sum(xs), go: () => go(k.k, 'unused', 'big') })),
    ...KINDS.map((k) => ({ k, xs: here.filter((f) => f.kind === k.k && big(f) && !unused(f)) })).filter((t) => t.xs.length).map(({ k, xs }) => ({ title: `${count(xs.length, `large ${k.k}`)} in use`, note: k.k === 'video' ? 'Visitors download these. Smaller copies load faster.' : 'A smaller copy would do.', bytes: sum(xs), go: () => go(k.k, 'big', 'big') })),
    ...(gone.some((f) => f.source === 'upload') ? [{ title: `${count(gone.filter((f) => f.source === 'upload').length, 'deleted upload')} still taking space`, note: 'Remove for good to free it.', bytes: sum(gone.filter((f) => f.source === 'upload')), go: () => go('deleted') }] : []),
  ].sort((a, b) => b.bytes - a.bytes)
  const pickable = shown.filter(unused)
  const pickedFiles = here.filter((f) => picked.includes(f.relPath))
  const tapped = (f: SiteFile) => { if (!picking) return setOpen(f); if (unused(f)) setPicked((p) => (p.includes(f.relPath) ? p.filter((x) => x !== f.relPath) : [...p, f.relPath])) }

  return (
    <div className="ad-page ad-files">
      <PageHeader title="Files" description="What your site stores, how much room is left, and what you can clear."
        actions={canEdit && <>
          <input ref={input} type="file" multiple hidden accept={Object.keys(UPLOAD_TYPES).map((x) => `.${x}`).join(',')} onChange={(e) => { send(e.target.files); e.target.value = '' }} />
          <button className="ad-btn" disabled={!!sending} onClick={() => (uploads.on ? input.current?.click() : setHelp(true))}><Upload size={15} /> {sending ? `Uploading ${sending.pct}%` : 'Upload'}</button>
        </>} />

      <div className="ad-tabs" role="tablist" aria-label="Files">
        {([['overview', 'Overview', null], ...KINDS.map((k) => [k.k, k.label, here.filter((f) => f.kind === k.k).length]), ['deleted', 'Recently deleted', goneCount || null]] as [Tab, string, number | null][]).map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`ad-tab${tab === k ? ' active' : ''}`} onClick={() => go(k)}>{label}{n !== null && <small>{n}</small>}</button>
        ))}
      </div>
      {sending && <p className="ad-mut" role="status">Uploading {sending.name}, {sending.pct}%. Keep this page open.</p>}

      {tab === 'overview' && (
        <>
          <section>
            <div className="ad-big"><b>{fmtBytes(total)}</b><span>of {fmtBytes(limit)} used</span>{role === 'admin' && <button className="ad-link" onClick={() => setLimitGb(String(+(limit / GB).toFixed(2)))}>Change limit</button>}</div>
            <div className="ad-stack" role="img" aria-label={[...parts.map((p) => `${p.label} ${fmtBytes(p.bytes)}`), `Free ${fmtBytes(free)}`].join(', ')}>
              {parts.filter((p) => p.bytes).map((p) => <i key={p.key} title={`${p.label}: ${fmtBytes(p.bytes)}, ${pct(p.bytes, limit)} of your limit`} style={{ flexGrow: p.bytes, background: p.color }} />)}
              {free > 0 && <i className="free" title={`Free: ${fmtBytes(free)}`} style={{ flexGrow: free }} />}
            </div>
            <ul className="ad-lines">
              {parts.map((p) => (
                <li key={p.key}><button onClick={p.go}>
                  <i style={{ background: p.color }} /><b>{p.label}</b><span>{p.n ? p.n.toLocaleString('en-CA') : ''}</span><em>{fmtBytes(p.bytes)}<small>{pct(p.bytes, limit)}</small></em><ChevronRight size={16} />
                </button></li>
              ))}
              <li><div className="free"><i /><b>Free</b><em>{fmtBytes(free)}<small>{pct(free, limit)}</small></em></div></li>
            </ul>
            {total >= limit * 0.9 && <p className="ad-over" role="status">{total > limit ? `You are ${fmtBytes(total - limit)} over your limit.` : 'You are close to your limit.'} See ways to save space below.</p>}
          </section>

          <section>
            <div className="ad-files-h"><h2>Where it’s kept</h2><button className="ad-link" disabled={busy} onClick={async () => { setBusy(true); const d = await load(true); setBusy(false); if (d) toast(d.storage.uploads.error ? { kind: 'err', title: 'Partly updated', detail: d.storage.uploads.error } : { title: 'Up to date' }) }}>{busy ? 'Checking' : 'Check now'}</button></div>
            <div className="ad-rooms">
              <div>
                <h3>Uploads</h3>
                {uploads.on ? <>
                  <p className="n">{fmtBytes(Math.max(0, uploads.limit - uploaded))} <span>free of {fmtBytes(uploads.limit)}</span></p>
                  <Bar used={uploaded} limit={uploads.limit} color="#3F5EA8" />
                  <p>{fmtBytes(uploads.used)} used here{uploads.elsewhere ? `, ${fmtBytes(uploads.elsewhere)} by your other sites` : ''}. {uploads.checkedAt ? `Checked with Vercel ${fmtDate(uploads.checkedAt)}.` : ''}</p>
                </> : <>
                  <p className="n">Off</p>
                  <Bar used={0} limit={1} color="#3F5EA8" />
                  <p>Your free Vercel plan includes 1 GB. {canEdit && <button className="ad-link" onClick={() => setHelp(true)}>Turn on uploads</button>}</p>
                </>}
              </div>
              <div>
                <h3>Database</h3>
                {database ? <>
                  <p className="n">{fmtBytes(Math.max(0, database.limit - database.used))} <span>free of {fmtBytes(database.limit)}</span></p>
                  <Bar used={database.used} limit={database.limit} color={DB_COLOR} />
                  <p>{fmtBytes(database.used)} used, {pct(database.used, database.limit).toLowerCase()}. {database.limitIsLive ? 'Measured just now.' : 'The limit is Neon’s free plan.'}</p>
                </> : <p>The database did not answer. Try again in a minute.</p>}
              </div>
              <div>
                <h3>Built into the site</h3>
                <p className="n">{fmtBytes(sum(site))} <span>in {count(site.reduce((n, f) => n + (f.parts || 1), 0))}</span></p>
                <p>Released with the site’s code, so they don’t use up your uploads.</p>
              </div>
            </div>
          </section>

          <section>
            <div className="ad-files-h"><h2>Ways to save space</h2></div>
            {tips.length || missing.length ? (
              <ul className="ad-lines tips">
                {tips.map((t) => <li key={t.title}><button onClick={t.go}><b>{t.title}<small>{t.note}</small></b><em>{fmtBytes(t.bytes)}</em><ChevronRight size={16} /></button></li>)}
                {missing.map((m) => <li key={m.path}><div><b>{m.path.split('/').pop()} is missing<small>Wanted by {m.uses[0]?.label}.</small></b></div></li>)}
              </ul>
            ) : <p className="ad-mut">Nothing to clear. Every file is in use.</p>}
          </section>

          {database && (
            <section id="database">
              <div className="ad-files-h"><h2>Inside the database</h2></div>
              <ul className="ad-dbs">
                {database.groups.filter((g) => g.bytes).map((g) => (
                  <li key={g.label}><span>{g.label}</span><i><u style={{ width: `${Math.max(0.6, (g.bytes / Math.max(...database.groups.map((x) => x.bytes))) * 100)}%` }} /></i><em>{fmtBytes(g.bytes)}</em></li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {(tab === 'photo' || tab === 'video' || tab === 'file') && (
        <section>
          <div className="ad-files-bar">
            <label className="find"><Search size={16} /><input type="search" className="ad-input" placeholder="Search by name or page" aria-label="Search files" value={find} onChange={(e) => setFind(e.target.value)} /></label>
            <select className="ad-select-sm" aria-label="Show" value={filter} onChange={(e) => { setFilter(e.target.value as Filter); setPicked([]) }}>
              <option value="all">All</option><option value="used">In use</option><option value="unused">Not used</option><option value="big">Large</option>
            </select>
            <select className="ad-select-sm" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="new">Newest</option><option value="big">Largest</option><option value="name">Name</option>
            </select>
            {canEdit && (pickable.length > 0 || picking) && <button className="ad-link" onClick={() => { setPicking(!picking); setPicked([]) }}>{picking ? 'Cancel' : 'Select'}</button>}
          </div>
          <p className="ad-mut ad-files-sum">
            {count(shown.length, tab)}, {fmtBytes(sum(shown))}
            {picking && <> · Files in use can’t be picked. <button className="ad-link" onClick={() => setPicked(picked.length === pickable.length ? [] : pickable.map((f) => f.relPath))}>{picked.length === pickable.length ? 'Pick none' : `Pick all ${pickable.length} not used`}</button></>}
          </p>
          {!shown.length && <div className="ad-empty"><b>Nothing here</b><span>{find || filter !== 'all' ? 'Try another search or filter.' : 'Upload something to see it here.'}</span></div>}
          {groups.map(([title, xs]) => (
            <div key={title || 'all'}>
              {title && <h3 className="ad-month">{title}</h3>}
              {tab === 'file' ? (
                <ul className="ad-docs">
                  {xs.map((f) => (
                    <li key={f.relPath}><button onClick={() => tapped(f)} disabled={picking && !unused(f)} aria-pressed={picking ? picked.includes(f.relPath) : undefined}>
                      {picking ? <span className={`tick${picked.includes(f.relPath) ? ' on' : ''}`}>{picked.includes(f.relPath) && <Check size={13} />}</span> : <Thumb f={f} />}
                      <b>{f.filename}<small>{unused(f) ? 'Not used' : f.links[0].label}</small></b><em>{fmtBytes(f.size)}</em>
                    </button></li>
                  ))}
                </ul>
              ) : (
                <div className="ad-gal">
                  {xs.map((f) => (
                    <button key={f.relPath} onClick={() => tapped(f)} disabled={picking && !unused(f)} aria-pressed={picking ? picked.includes(f.relPath) : undefined} className={picked.includes(f.relPath) ? 'on' : ''} aria-label={`${f.filename}, ${fmtBytes(f.size)}, ${unused(f) ? 'not used' : 'in use'}`}>
                      <span className="pic"><Thumb f={f} />{f.kind === 'video' && <i className="play"><Play size={12} fill="currentColor" strokeWidth={0} /></i>}{picking && unused(f) && <i className={`tick${picked.includes(f.relPath) ? ' on' : ''}`}>{picked.includes(f.relPath) && <Check size={13} />}</i>}</span>
                      <span className="cap"><b>{f.filename}</b><small>{fmtBytes(f.size)}{unused(f) && <em>Not used</em>}</small></span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {picking && picked.length > 0 && (
            <div className="ad-pickbar"><span>{count(picked.length)}, {fmtBytes(sum(pickedFiles))}</span><button className="ad-btn" onClick={() => setAsk({ files: pickedFiles })}><Trash2 size={15} /> Delete</button></div>
          )}
        </section>
      )}

      {tab === 'deleted' && (
        <section>
          {!goneCount && <div className="ad-empty"><b>Nothing deleted</b><span>Files you delete wait here, so you can bring them back.</span></div>}
          <ul className="ad-docs gone">
            {gone.map((f) => (
              <li key={f.relPath}><div>
                <span className="mini"><Thumb f={f} /></span>
                <b>{f.filename}<small>{f.links.length ? 'In use again, so it stays on the site.' : f.source === 'site' ? 'Leaves the site at the next release.' : 'Still taking space until removed for good.'} Deleted {fmtDate(f.deleted!.at)}{f.deleted!.by ? ` by ${f.deleted!.by}` : ''}.</small></b>
                <em>{fmtBytes(f.size)}</em>
                {canEdit && <span className="acts"><button className="ad-btn-ghost sm" disabled={busy} onClick={() => change('restore', [f.relPath])}><RotateCcw size={14} /> Restore</button>
                  {f.source === 'upload' && !f.links.length && <button className="ad-btn-ghost sm" disabled={busy} onClick={() => setAsk({ files: [f], forever: true })}>Remove for good</button>}</span>}
              </div></li>
            ))}
            {data.leftOut.map((f) => (
              <li key={f.path}><div>
                <span className="mini"><span className="ad-fx"><FileIcon size={18} strokeWidth={1.4} /></span></span>
                <b>{f.path.split('/').pop()}<small>Gone from the site. Restoring brings it back at the next release.</small></b><em />
                {canEdit && <span className="acts"><button className="ad-btn-ghost sm" disabled={busy} onClick={() => change('restore', [f.path])}><RotateCcw size={14} /> Restore</button></span>}
              </div></li>
            ))}
          </ul>
        </section>
      )}

      {open && (
        <Modal wide onClose={() => setOpen(null)}>
          <div className="ad-look">
            <button className="ad-icon-btn x" onClick={() => setOpen(null)} aria-label="Close"><X size={18} /></button>
            <div className="big"><Thumb f={open} big /></div>
            <div>
              <h3>{open.filename}</h3>
              <p className="ad-mut">{fmtBytes(open.size)}{(open.parts || 1) > 1 ? ` in ${open.parts} ${open.kind === 'video' ? 'versions for different screens' : 'files'}` : ''}. Added {fmtDate(open.addedAt)}.</p>
              <h4>{unused(open) ? 'Not used anywhere' : 'Where it’s used'}</h4>
              {unused(open) ? <p className="ad-mut">Safe to delete, unless you’ve shared its link in an email or ad.</p> : (
                <ul>{open.links.slice(0, 8).map((l) => <li key={l.label}>{l.href ? <a href={l.href} target="_blank" rel="noopener">{l.label}</a> : l.label}</li>)}{open.links.length > 8 && <li>and {open.links.length - 8} more</li>}</ul>
              )}
              {!unused(open) && open.source === 'site' && open.links.some((l) => l.label.includes(': ')) && <p className="ad-mut">To use a different one, open the spot above and pick another.</p>}
              <div className="acts">
                {!open.relPath.endsWith('/') && <>
                  <a className="ad-btn-ghost sm" href={open.relPath} target="_blank" rel="noopener"><ExternalLink size={14} /> Open</a>
                  <button className="ad-btn-ghost sm" onClick={() => copy(new URL(open.relPath, location.origin).href)}><Copy size={14} /> Copy link</button>
                </>}
                {canEdit && unused(open) && <button className="ad-btn-ghost sm" onClick={() => { setAsk({ files: [open] }); setOpen(null) }}><Trash2 size={14} /> Delete</button>}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {ask && (
        <Modal onClose={() => !busy && setAsk(null)}>
          <h3>{ask.forever ? 'Remove for good?' : `Delete ${ask.files.length === 1 ? ask.files[0].filename : count(ask.files.length)}?`}</h3>
          <p className="ad-mut">
            {ask.forever ? `${ask.files[0].filename} will be erased from Vercel and ${fmtBytes(sum(ask.files))} freed. This can’t be undone.`
              : ask.files.some((f) => f.source === 'site') ? `${ask.files.length === 1 ? 'It leaves' : 'They leave'} the site at the next release, making it ${fmtBytes(sum(ask.files))} lighter. You can restore from Recently deleted at any time.`
                : 'It moves to Recently deleted. Its link keeps working until you remove it for good.'}
          </p>
          <div className="ad-ask"><button className="ad-btn-ghost" disabled={busy} onClick={() => setAsk(null)}>Keep</button><button className="ad-btn-danger" disabled={busy} onClick={() => change(ask.forever ? 'forever' : 'delete', ask.files.map((f) => f.relPath))}>{busy ? 'Working' : ask.forever ? 'Remove for good' : 'Delete'}</button></div>
        </Modal>
      )}

      {help && (
        <Modal onClose={() => setHelp(false)}>
          <h3>Turn on uploads</h3>
          <p className="ad-mut">Uploads need a place to live on Vercel. It takes two minutes, and your plan includes 1 GB.</p>
          <ol className="ad-steps">
            <li>In Vercel, open your project, then <b>Storage</b>.</li>
            <li>Choose <b>Create</b>, then <b>Blob</b>, and set access to <b>Public</b>.</li>
            <li>Connect it to this project for Production, Preview and Development.</li>
            <li>Redeploy, then come back here.</li>
          </ol>
          <div className="ad-ask"><button className="ad-btn-ghost" onClick={() => setHelp(false)}>Close</button><a className="ad-btn" href="https://vercel.com/dashboard/stores" target="_blank" rel="noopener">Open Vercel <ExternalLink size={14} /></a></div>
        </Modal>
      )}

      {limitGb !== null && (
        <Modal onClose={() => setLimitGb(null)}>
          <h3>Storage limit</h3>
          <p className="ad-mut">The graph counts photos, videos, files and the database towards this. Uploads stop here too: Vercel’s free plan includes 1 GB of them and cuts them off for 30 days if you go over, so raise it only after you upgrade.</p>
          <label className="ad-label" htmlFor="gb">Limit in GB</label>
          <input id="gb" className="ad-input" inputMode="decimal" autoFocus value={limitGb} onChange={(e) => setLimitGb(e.target.value.replace(/[^\d.]/g, ''))} />
          <div className="ad-ask"><button className="ad-btn-ghost" onClick={() => setLimitGb(null)}>Cancel</button><button className="ad-btn" disabled={busy || !(Number(limitGb) > 0)} onClick={async () => {
            setBusy(true)
            const now = await loadSetting<StorageCfg>('storage')
            const ok = await saveSetting('storage', { ...now, limitBytes: Math.round(Number(limitGb) * GB) }, { detail: 'The graph and new uploads follow it straight away.' })
            setBusy(false); if (ok) { setLimitGb(null); load() }
          }}>Save</button></div>
        </Modal>
      )}
    </div>
  )
}
