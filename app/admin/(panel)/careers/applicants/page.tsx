'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Mail, Phone, Trash2 } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import { Modal } from '@/components/admin/ui'
import { raiseToast } from '@/components/admin/Toast'
import { fmtDateTime } from '@/lib/admin/dates'

type A = { id: number; name: string; email: string; phone: string; location: string; areas: string; hours: string; remote: string; linkedin: string; portfolio: string; other: string; note: string; status: string; created_at: string }
const NAMES: Record<string, string> = { new: 'New', contacted: 'Contacted', shortlisted: 'Shortlisted', not_now: 'Not now' }
const TONES: Record<string, string> = { new: 'blue', contacted: 'amber', shortlisted: 'green', not_now: 'grey' }
const url = (u: string) => (/^https?:\/\//i.test(u) ? u : `https://${u}`)

export default function ApplicantsPage() {
  const [list, setList] = useState<A[] | null>(null)
  const [err, setErr] = useState('')
  const [view, setView] = useState('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<A | null>(null)
  const [sure, setSure] = useState(false)

  useEffect(() => {
    fetch('/api/admin/applicants', { cache: 'no-store' }).then(async (r) => {
      if (r.status === 403) throw new Error('Only admins and editors can see applicants.')
      if (!r.ok) throw new Error('The applicants could not be loaded. Refresh to try again.')
      setList((await r.json()).applicants)
    }).catch((e) => setErr(e.message))
  }, [])

  async function move(a: A, status: string) {
    const r = await fetch(`/api/admin/applicants/${a.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    if (!r.ok) { raiseToast({ kind: 'err', title: 'The status was not saved' }); return }
    setList((l) => l!.map((x) => (x.id === a.id ? { ...x, status } : x)))
    setOpen((o) => (o ? { ...o, status } : o))
  }
  async function remove(a: A) {
    const r = await fetch(`/api/admin/applicants/${a.id}`, { method: 'DELETE' })
    if (!r.ok) { raiseToast({ kind: 'err', title: 'Not deleted. Try again.' }); return }
    setList((l) => l!.filter((x) => x.id !== a.id)); close()
    raiseToast({ kind: 'ok', title: 'Deleted for good' })
  }
  const close = () => { setOpen(null); setSure(false) }

  if (err) return <div className="ad-alert err">{err}</div>
  const words = q.trim().toLowerCase()
  const shown = (list ?? []).filter((a) => (view === 'all' || a.status === view) && (!words || Object.values(a).join(' ').toLowerCase().includes(words)))

  return (
    <div className="ad-page">
      <PageHeader title="Applicants" description="Everyone who filled in “Interested in working with us?”. People who apply for a specific job by email arrive in your inbox instead." />
      {!list ? <p className="ad-mut">Loading…</p> : list.length === 0 ? (
        <div className="ad-empty"><b>No one yet.</b><span>New people show here as soon as they send the form on the careers page.</span></div>
      ) : (
        <>
          <div className="ad-tools">
            <div className="ad-chips">{['all', ...Object.keys(NAMES)].map((k) => (
              <button key={k} type="button" className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => setView(k)}>{NAMES[k] ?? 'All'} {k === 'all' ? list.length : list.filter((a) => a.status === k).length}</button>
            ))}</div>
            <input className="ad-input" type="search" placeholder="Search name, skill or city" aria-label="Search applicants" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="ad-rows">
            {shown.map((a) => (
              <button key={a.id} type="button" className="ad-row" onClick={() => setOpen(a)}>
                <span className="t"><b>{a.name}</b><small>{[a.areas, a.hours, a.location].filter(Boolean).join(' · ')}</small></span>
                <span className="m">{fmtDateTime(a.created_at)}</span>
                <span className={`ad-badge ${TONES[a.status] ?? 'grey'}`}>{NAMES[a.status] ?? a.status}</span>
              </button>
            ))}
            {shown.length === 0 && <p className="ad-mut" style={{ padding: '20px 4px' }}>No one matches.</p>}
          </div>
        </>
      )}
      {open && (
        <Modal onClose={close} wide>
          <h3>{open.name}</h3>
          <p className="ad-mut" style={{ fontSize: 14 }}>{open.location} · {fmtDateTime(open.created_at)}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '18px 0' }}>
            <a className="ad-btn" href={`mailto:${open.email}`}><Mail size={15} /> {open.email}</a>
            {open.phone && <a className="ad-btn-ghost" href={`tel:${open.phone.replace(/[^+\d]/g, '')}`}><Phone size={15} /> {open.phone}</a>}
          </div>
          <dl style={{ display: 'grid', gap: 12, fontSize: 14.5, margin: 0 }}>
            {[['Areas', open.areas], ['Hours', open.hours], ['Fine with fully remote', open.remote], ['Note', open.note]].filter(([, v]) => v).map(([k, v]) => (
              <div key={k}><dt className="ad-soft" style={{ fontSize: 13.5 }}>{k}</dt><dd style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{v}</dd></div>
            ))}
          </dl>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', margin: '16px 0' }}>
            {([['LinkedIn', open.linkedin], ['Portfolio', open.portfolio], ['Other link', open.other]] as const).filter(([, v]) => v).map(([k, v]) => (
              <a key={k} href={url(v)} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 14.5, textDecoration: 'underline', textUnderlineOffset: 4 }}>{k} <ExternalLink size={13} /></a>
            ))}
          </div>
          <div className="ad-chips" role="group" aria-label="Status">{Object.entries(NAMES).map(([k, n]) => <button key={k} type="button" className={open.status === k ? 'on' : ''} aria-pressed={open.status === k} onClick={() => move(open, k)}>{n}</button>)}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 24, flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <button type="button" className="ad-btn-ghost" onClick={close}>Done</button>
            {sure
              ? <button type="button" className="ad-btn-danger" onClick={() => remove(open)}>Yes, delete for good</button>
              : <button type="button" className="ad-btn-ghost" onClick={() => setSure(true)}><Trash2 size={15} /> Delete</button>}
          </div>
        </Modal>
      )}
    </div>
  )
}
