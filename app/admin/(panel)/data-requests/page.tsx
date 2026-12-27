'use client'

import { useCallback, useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import { Modal } from '@/components/admin/ui'
import { raiseToast } from '@/components/admin/Toast'
import { fmtDateTime } from '@/lib/admin/dates'
import type { DataRequest, Found, RequestStatus } from '@/lib/privacy-requests'

const NAMES: Record<RequestStatus, string> = { new: 'Waiting for them', confirmed: 'Ready', done: 'Done', closed: 'Closed' }
const TONES: Record<RequestStatus, string> = { new: 'grey', confirmed: 'red', done: 'green', closed: 'grey' }
const daysLeft = (r: DataRequest) => Math.ceil((new Date(r.created_at).getTime() + 30 * 864e5 - Date.now()) / 864e5)
const due = (r: DataRequest) => { const d = daysLeft(r); return d < 0 ? `${-d} days late` : d === 0 ? 'Due today' : `${d} days left` }
const s = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export default function DataRequestsPage() {
  const [list, setList] = useState<DataRequest[] | null>(null)
  const [err, setErr] = useState('')
  const [role, setRole] = useState('')
  const [open, setOpen] = useState<DataRequest | null>(null)
  const [found, setFound] = useState<Found | null>(null)
  const [more, setMore] = useState<{ leads: number[]; applicants: number[] }>({ leads: [], applicants: [] })
  const [sure, setSure] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await fetch('/api/admin/data-requests', { cache: 'no-store' })
    if (!r.ok) { setErr(r.status === 403 ? 'Only admins and editors can see these requests.' : 'The requests could not be loaded. Refresh to try again.'); return }
    setList((await r.json()).requests)
  }, [])
  useEffect(() => { load().catch(() => setErr('The requests could not be loaded. Refresh to try again.')); fetch('/api/admin/me').then((r) => r.json()).then((d) => setRole(d.user?.role || '')).catch(() => {}) }, [load])

  async function view(r: DataRequest) {
    setOpen(r); setFound(null); setSure(''); setMore({ leads: [], applicants: [] })
    if (r.status !== 'new' && r.status !== 'confirmed') return
    const d = await fetch(`/api/admin/data-requests/${r.id}`, { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).catch(() => null)
    if (d) setFound(d.found); else raiseToast({ kind: 'err', title: 'Could not search for their data. Try again.' })
  }
  async function act(what: 'confirm' | 'close' | 'delete' | 'tell') {
    if (!open) return
    setBusy(true)
    try {
      const r = await fetch(`/api/admin/data-requests/${open.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: what, ...more }) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { raiseToast({ kind: 'err', title: 'That did not work', detail: d.error }); return }
      setOpen(d.request); setSure('')
      const told = d.request.told
      if (what === 'delete') raiseToast(told ? { kind: 'ok', title: 'Deleted, and they have been told' } : { kind: 'err', title: 'Deleted, but the email did not send', detail: 'Use “Send the email again” below.' })
      if (what === 'tell') raiseToast(told ? { kind: 'ok', title: 'Email sent' } : { kind: 'err', title: 'The email did not send', detail: 'Check Lead alerts, then try again.' })
      await load()
    } catch { raiseToast({ kind: 'err', title: 'Network problem. Try again.' }) } finally { setBusy(false) }
  }
  const pick = (k: 'leads' | 'applicants', id: number) => setMore((m) => ({ ...m, [k]: m[k].includes(id) ? m[k].filter((x) => x !== id) : [...m[k], id] }))

  if (err) return <div className="ad-alert err">{err}</div>
  const admin = role === 'admin'
  const maybe: { id: number; name: string; email: string; created_at: string; k: 'leads' | 'applicants'; what: string }[] = found ? [...found.leads.maybe.map((l) => ({ ...l, k: 'leads' as const, what: 'enquiry' })), ...found.applicants.maybe.map((l) => ({ ...l, k: 'applicants' as const, what: 'job application' }))] : []
  const lines = found ? ([
    [found.leads.sure.length, s(found.leads.sure.length, 'enquiry', 'enquiries')], [found.notes, s(found.notes, 'note')], [found.applicants.sure.length, s(found.applicants.sure.length, 'job application')],
    [found.clients, s(found.clients, 'client record')], [found.views + found.forms, s(found.views + found.forms, 'page view or form step', 'page views and form steps')],
  ] as [number, string][]).filter(([n]) => n > 0) : []

  return (
    <div className="ad-page ad-dr">
      <PageHeader title="Deletion requests" description="People who asked you to delete their data. You have 30 days for each."
        actions={<a href="/data-deletion" target="_blank" className="ad-btn-ghost sm"><ExternalLink size={14} /> View the form</a>} />
      {!list ? <p className="ad-mut">Loading…</p> : list.length === 0 ? (
        <div className="ad-empty"><b>No requests.</b><span>They show here as soon as someone sends the form on the “Delete my data” page.</span></div>
      ) : (
        <div className="ad-rows">
          {list.map((r) => (
            <button key={r.id} type="button" className="ad-row" onClick={() => view(r)}>
              <span className="t"><b>{r.name || r.email}</b><small>{r.ref} · {r.name ? `${r.email} · ` : ''}{fmtDateTime(r.created_at)}</small></span>
              <span className="m">{r.status === 'new' || r.status === 'confirmed' ? due(r) : r.done_at && fmtDateTime(r.done_at)}</span>
              <span className={`ad-badge ${TONES[r.status]}`}>{r.status === 'done' && !r.told ? 'Email not sent' : NAMES[r.status]}</span>
            </button>
          ))}
        </div>
      )}

      {open && (
        <Modal onClose={() => setOpen(null)} wide>
          <div className="ad-dr">
            <h3>{open.name || open.ref}</h3>
            <p className="ad-mut">{[open.email, open.phone, open.social].filter(Boolean).join(' · ')}{open.name && ` · ${open.ref}`}</p>

            {open.status === 'done' || open.status === 'closed' ? (
              <>
                <p>{open.status === 'closed' ? 'Closed without deleting anything' : 'Deleted'} by {open.done_by}{open.done_at && `, ${fmtDateTime(open.done_at)}`}.</p>
                {open.result && <ul>{open.result.deleted.map(([k, n]) => <li key={k}>{k}: {n}</li>)}{open.result.kept.map(([k, n]) => <li key={k}>Kept: {k} ({n})</li>)}{!open.result.deleted.length && <li>Nothing was stored about them.</li>}</ul>}
                {open.status === 'done' && !open.told && admin && <button type="button" className="ad-btn" disabled={busy} onClick={() => act('tell')}>Send the email again</button>}
              </>
            ) : (
              <>
                {open.status === 'new' && <p className="ad-alert">They have not pressed the button in the email yet. Nothing can be deleted until they do, so nobody can delete someone else&apos;s data.</p>}
                <h4>On the website</h4>
                {!found ? <p className="ad-mut">Searching…</p> : (
                  <>
                    {lines.length ? <ul>{lines.map(([, t]) => <li key={t}>{t}</li>)}</ul> : <p>Nothing is stored under this email address.</p>}
                    {found.keptInvoices > 0 && <p><b>{s(found.keptInvoices, 'invoice')} will be kept,</b> with the client&apos;s details, because tax law requires it.</p>}
                    {maybe.length > 0 && (
                      <>
                        <h4>Same phone, different email</h4>
                        <p className="ad-mut">Phones are shared, so tick only what you are sure is theirs.</p>
                        {maybe.map((m) => <label key={m.k + m.id} className="ck"><input type="checkbox" checked={more[m.k].includes(m.id)} onChange={() => pick(m.k, m.id)} /><span>{m.name}, {m.email} <small>({m.what}, {fmtDateTime(m.created_at)})</small></span></label>)}
                      </>
                    )}
                    <h4>By hand, before you finish</h4>
                    <ul>
                      <li>Search the company mailboxes for {open.email} and delete the messages. Lead alerts and application emails are copies too.</li>
                      {open.social && <li>Delete the chat with {open.social} on Instagram or Facebook.</li>}
                      {found.gaIds.length > 0 && <li>In Google Analytics, open Explore, then User explorer, and delete: <code>{found.gaIds.join(', ')}</code></li>}
                      <li>Remove them from any customer list you uploaded to an ad platform.</li>
                    </ul>
                  </>
                )}
                {!admin && role && <p className="ad-mut">Only an admin can finish a request.</p>}
                {admin && found && (
                  <div className="acts">
                    {sure ? (
                      <>
                        <span>{sure === 'delete' ? 'This cannot be undone.' : sure === 'close' ? 'Nothing will be deleted, and they will not be emailed.' : 'Only if you checked in another way that it is really them.'}</span>
                        <button type="button" className="ad-btn-ghost" disabled={busy} onClick={() => setSure('')}>Cancel</button>
                        <button type="button" className={sure === 'delete' ? 'ad-btn-danger' : 'ad-btn'} disabled={busy} onClick={() => act(sure as 'delete')}>{busy ? 'One moment…' : sure === 'delete' ? 'Yes, delete for good' : sure === 'close' ? 'Yes, close it' : 'Yes, it is them'}</button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="ad-btn-ghost" onClick={() => setSure('close')}>Close without deleting</button>
                        {open.status === 'new'
                          ? <button type="button" className="ad-btn-ghost" onClick={() => setSure('confirm')}>I checked it is them</button>
                          : <button type="button" className="ad-btn" onClick={() => setSure('delete')}>Delete and tell them</button>}
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
