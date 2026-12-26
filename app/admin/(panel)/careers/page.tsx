'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Copy, ExternalLink, Plus, Trash2 } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import SaveBar from '@/components/admin/SaveBar'
import { Field, Modal } from '@/components/admin/ui'
import { raiseToast } from '@/components/admin/Toast'
import { CURRENCIES, FIELDS, JOB_TYPES, SETUPS, deadlineOf, payShort, today, type Role } from '@/lib/careers'

type Status = 'draft' | 'open' | 'closed'
type Job = { role: Role; status: Status; updatedAt: string; updatedBy: string | null }

const VIEWS = [{ k: 'all', l: 'All' }, { k: 'open', l: 'Live' }, { k: 'draft', l: 'Drafts' }, { k: 'closed', l: 'Closed' }] as const
/** What a visitor sees decides the badge: an open job past its last day is off the site. */
const stateOf = (j: Job) => (j.status === 'open' && j.role.deadline < today() ? 'ended' : j.status)
const BADGE = { open: ['green', 'Live'], draft: ['grey', 'Draft'], closed: ['grey', 'Closed'], ended: ['amber', 'Deadline passed'] } as const

function Jobs() {
  const router = useRouter()
  const pick = useSearchParams().get('job')
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [canAddSamples, setCanAddSamples] = useState(false)
  const [role, setRole] = useState('viewer')
  const [view, setView] = useState<(typeof VIEWS)[number]['k']>('all')
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const r = await fetch('/api/admin/jobs', { cache: 'no-store' }).catch(() => null)
    if (!r?.ok) { setErr('The jobs could not be loaded. Refresh to try again.'); return }
    const d = await r.json()
    setJobs(d.jobs); setCanAddSamples(d.canAddSamples)
  }, [])
  useEffect(() => { load(); fetch('/api/admin/me').then((r) => r.json()).then((d) => setRole(d.user?.role || 'viewer')).catch(() => {}) }, [load])

  const canEdit = role === 'admin' || role === 'editor'
  const go = (id?: string) => router.push(id ? `/admin/careers?job=${id}` : '/admin/careers')

  if (err) return <div className="ad-alert err">{err}</div>
  if (!jobs) return <p className="ad-mut">Loading…</p>
  if (pick) {
    const job = pick === 'new' ? undefined : jobs.find((j) => j.role.id === pick)
    if (pick === 'new' || job) return <Editor key={pick} job={job} canEdit={canEdit} back={() => go()} done={async (id) => { await load(); go(id) }} />
  }

  const count = (k: string) => jobs.filter((j) => k === 'all' || j.status === k).length
  const shown = jobs.filter((j) => view === 'all' || j.status === view)
  const samples = async () => {
    const r = await fetch('/api/admin/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ samples: true }) })
    raiseToast(r.ok ? { kind: 'ok', title: 'Test jobs added', detail: 'They never show on the live site.' } : { kind: 'err', title: 'Could not add the test jobs' })
    load()
  }

  return (
    <div className="ad-page">
      <PageHeader title="Job postings" description="Live jobs show on the careers page and leave by themselves the day after their last day to apply."
        actions={<>
          <a href="/careers" target="_blank" className="ad-btn-ghost"><ExternalLink size={15} /> Careers page</a>
          {canEdit && <button type="button" className="ad-btn" onClick={() => go('new')}><Plus size={16} /> Post a job</button>}
        </>} />
      {jobs.length === 0 ? (
        <div className="ad-empty">
          <b>No jobs yet.</b>
          <span>Until you post one, visitors see “No open roles right now” and the careers form.</span>
          {canEdit && canAddSamples && <span><button type="button" className="ad-btn-ghost sm" style={{ marginTop: 8 }} onClick={samples}>Add the 11 test jobs</button></span>}
        </div>
      ) : (
        <>
          <div className="ad-tools"><div className="ad-chips">
            {VIEWS.map((v) => <button key={v.k} type="button" className={view === v.k ? 'on' : ''} aria-pressed={view === v.k} onClick={() => setView(v.k)}>{v.l} {count(v.k)}</button>)}
          </div></div>
          <div className="ad-rows">
            {shown.map((j) => {
              const [tone, label] = BADGE[stateOf(j)]
              return (
                <button key={j.role.id} type="button" className="ad-row" onClick={() => go(j.role.id)}>
                  <span className="t"><b>{j.role.title}{j.role.sample ? ' (test)' : ''}</b>
                    <small>{[j.role.id, j.role.field, j.role.type, [j.role.city, j.role.country].filter(Boolean).join(', '), j.role.pay.max > 0 && payShort(j.role)].filter(Boolean).join(' · ')}</small></span>
                  <span className="m">{j.role.deadline ? `Apply by ${deadlineOf(j.role)}` : 'No deadline yet'}</span>
                  <span className={`ad-badge ${tone}`}>{label}</span>
                </button>
              )
            })}
            {shown.length === 0 && <p className="ad-mut" style={{ padding: '20px 4px' }}>None here.</p>}
          </div>
        </>
      )}
    </div>
  )
}

type Draft = Omit<Role, 'id' | 'pay' | 'description' | 'qualifications' | 'plus' | 'duties'> & {
  min: string; max: string; per: 'year' | 'hour'; currency: 'CAD' | 'USD' | 'INR'
  description: string; qualifications: string; plus: string; duties: { t: string; items: string }[]
}
const toDraft = (r?: Role): Draft => ({
  title: r?.title ?? '', field: r?.field ?? FIELDS[0], type: r?.type ?? 'Full-time', setup: r?.setup ?? 'Remote',
  city: r?.city ?? 'Toronto', province: r?.province ?? 'Ontario', country: r?.country ?? 'Canada', summary: r?.summary ?? '',
  posted: r?.posted ?? today(), deadline: r?.deadline ?? '', vacancy: r?.vacancy ?? true, applyUrl: r?.applyUrl ?? '', sample: r?.sample,
  min: r?.pay.min ? String(r.pay.min) : '', max: r?.pay.max ? String(r.pay.max) : '', per: r?.pay.per ?? 'year', currency: r?.pay.currency ?? 'CAD',
  description: r?.description.join('\n\n') ?? '', qualifications: r?.qualifications.join('\n') ?? '', plus: r?.plus.join('\n') ?? '',
  duties: r?.duties.length ? r.duties.map((d) => ({ t: d.t, items: d.items.join('\n') })) : [{ t: 'Day to day', items: '' }],
})
const rows = (s: string) => s.split('\n').map((x) => x.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean)
const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0
const toRole = ({ min, max, per, currency, ...d }: Draft) => ({
  ...d, pay: { min: num(min), max: num(max), per, currency }, description: rows(d.description), qualifications: rows(d.qualifications), plus: rows(d.plus),
  duties: d.duties.map((x) => ({ t: x.t, items: rows(x.items) })),
})

function Editor({ job, canEdit, back, done }: { job?: Job; canEdit: boolean; back: () => void; done: (id?: string) => void }) {
  const [start, setStart] = useState(() => toDraft(job?.role))
  const [d, setD] = useState(start)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [asking, setAsking] = useState(false)
  const status: Status = job?.status ?? 'draft'
  const dirty = canEdit && JSON.stringify(d) !== JSON.stringify(start)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const wide = d.country.trim().toLowerCase() === 'canada' && d.per === 'year' && num(d.max) - num(d.min) > 50000

  async function save(next: Status, copy = false) {
    setBusy(true); setErr('')
    const id = copy ? undefined : job?.role.id
    const body = { status: next, role: copy ? { ...toRole(d), title: `${d.title} (copy)`, posted: today(), sample: undefined } : toRole(d) }
    const r = await fetch(id ? `/api/admin/jobs/${id}` : '/api/admin/jobs', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null)
    const j = await r?.json().catch(() => ({}))
    setBusy(false)
    if (!r?.ok) { setErr(j?.error || 'It was not saved. Your text is still here, so try again.'); window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    setStart(d)
    raiseToast({ kind: 'ok', title: copy ? 'Copied as a draft' : next === 'open' ? 'The job is live' : next === 'closed' ? 'The job is closed' : 'Draft saved', detail: next === 'open' ? 'It shows on the careers page within a minute.' : undefined })
    done(j.id)
  }
  async function remove() {
    const r = await fetch(`/api/admin/jobs/${job!.role.id}`, { method: 'DELETE' })
    if (r.ok) { raiseToast({ kind: 'ok', title: 'Job deleted' }); done() } else { setAsking(false); setErr('It was not deleted. Try again.') }
  }

  const text = (k: 'title' | 'city' | 'province' | 'country' | 'summary' | 'applyUrl', p: { max?: number; hint?: string } = {}) =>
    <input className="ad-input" value={d[k] ?? ''} maxLength={p.max ?? 120} placeholder={p.hint} onChange={(e) => set(k, e.target.value)} />
  const select = <K extends 'field' | 'type' | 'setup' | 'per' | 'currency'>(k: K, all: readonly string[], names?: Record<string, string>) =>
    <select value={d[k]} onChange={(e) => set(k, e.target.value as Draft[K])}>{all.map((x) => <option key={x} value={x}>{names?.[x] ?? x}</option>)}</select>
  const area = (k: 'description' | 'qualifications' | 'plus', n: number) =>
    <textarea className="ad-input" rows={n} value={d[k]} onChange={(e) => set(k, e.target.value)} />

  return (
    <div className="ad-page">
      <PageHeader title={job ? d.title || 'Untitled job' : 'Post a job'}
        description={job ? `${job.role.id} · ${BADGE[stateOf(job)][1]}${job.role.sample ? ' · Test job, never on the live site' : ''}` : 'Save it as a draft at any point. Nothing shows on the site until you put it live.'}
        actions={<>
          <button type="button" className="ad-btn-ghost" onClick={back}><ArrowLeft size={15} /> All jobs</button>
          {job && stateOf(job) === 'open' && <a href={`/careers/${job.role.id.toLowerCase()}`} target="_blank" className="ad-btn-ghost"><ExternalLink size={15} /> View</a>}
          {canEdit && status !== 'open' && <button type="button" className="ad-btn" disabled={busy} onClick={() => save('open')}>{status === 'closed' ? 'Open again' : 'Put it live'}</button>}
          {canEdit && status === 'open' && <button type="button" className="ad-btn-ghost" disabled={busy} onClick={() => save('closed')}>Close this job</button>}
        </>} />
      {err && <div className="ad-alert err" role="alert" style={{ marginBottom: 20 }}>{err}</div>}
      <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className="ad-form">
          <div className="w6"><Field label="Job title">{text('title', { hint: 'Front-End Developer' })}</Field></div>
          <div className="w6"><Field label="One-line summary">{text('summary', { max: 240, hint: 'Build fast, calm websites from first layout to launch.' })}</Field></div>
          <div className="w2"><Field label="Category">{select('field', FIELDS)}</Field></div>
          <div className="w2"><Field label="Hours">{select('type', JOB_TYPES)}</Field></div>
          <div className="w2"><Field label="Work setup">{select('setup', SETUPS)}</Field></div>
          <div className="w2"><Field label="City">{text('city')}</Field></div>
          <div className="w2"><Field label="Province or state">{text('province')}</Field></div>
          <div className="w2"><Field label="Country">{text('country')}</Field></div>

          <h2 className="w6">Pay and dates</h2>
          <div className="half"><Field label="Lowest pay"><input className="ad-input" inputMode="decimal" value={d.min} placeholder="65000" onChange={(e) => set('min', e.target.value)} /></Field></div>
          <div className="half"><Field label="Highest pay"><input className="ad-input" inputMode="decimal" value={d.max} placeholder="85000" onChange={(e) => set('max', e.target.value)} /></Field></div>
          <div className="half"><Field label="Currency">{select('currency', CURRENCIES)}</Field></div>
          <div className="half"><Field label="Paid by the">{select('per', ['year', 'hour'], { year: 'Year', hour: 'Hour' })}</Field></div>
          {wide && <p className="w6 h" role="status" style={{ color: '#7A5A1C', margin: 0 }}>This range is wider than $50,000. Ontario caps advertised ranges at that for employers with 25 or more staff.</p>}
          <div><Field label="Posted on"><input type="date" className="ad-input" value={d.posted} onChange={(e) => set('posted', e.target.value)} /></Field></div>
          <div><Field label="Last day to apply"><input type="date" className="ad-input" value={d.deadline} onChange={(e) => set('deadline', e.target.value)} /></Field></div>

          <h2 className="w6">The posting</h2>
          <div className="w6"><Field label="About the role">{area('description', 5)}</Field><span className="h">Each new line starts a new paragraph.</span></div>
          {d.duties.map((x, i) => (
            <div className="w6" key={i}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 8 }}>
                <div style={{ flex: 1 }}><Field label={i ? 'Another group of duties' : 'What they will do'}>
                  <input className="ad-input" value={x.t} placeholder="Heading, such as Working with clients" maxLength={80} aria-label="Group heading" onChange={(e) => set('duties', d.duties.map((y, n) => (n === i ? { ...y, t: e.target.value } : y)))} />
                </Field></div>
                {d.duties.length > 1 && canEdit && <button type="button" className="ad-icon-btn danger" aria-label="Remove this group" onClick={() => set('duties', d.duties.filter((_, n) => n !== i))}><Trash2 size={16} /></button>}
              </div>
              <textarea className="ad-input" rows={4} value={x.items} placeholder="One duty per line" aria-label="Duties, one per line" onChange={(e) => set('duties', d.duties.map((y, n) => (n === i ? { ...y, items: e.target.value } : y)))} />
            </div>
          ))}
          {canEdit && d.duties.length < 8 && <div className="w6"><button type="button" className="ad-btn-ghost sm" onClick={() => set('duties', [...d.duties, { t: '', items: '' }])}><Plus size={14} /> Add a group</button></div>}
          <div><Field label="What they need">{area('qualifications', 6)}</Field><span className="h">One per line.</span></div>
          <div><Field label="Nice to have">{area('plus', 6)}</Field><span className="h">One per line. Can be empty.</span></div>

          <h2 className="w6">How to apply</h2>
          <div className="w6"><Field label="Outside apply link, optional">{text('applyUrl', { max: 500, hint: 'https://www.linkedin.com/jobs/view/…' })}</Field>
            <span className="h">With a link, Apply now goes there. Without one, it shows the email steps.</span></div>
          <label className="w6 ck"><input type="checkbox" checked={d.vacancy} onChange={(e) => set('vacancy', e.target.checked)} /> <span>This job is open now. Untick it if you are collecting names for a future opening.</span></label>
        </div>
        {canEdit && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 34, paddingTop: 22, borderTop: '1px solid var(--rule)' }}>
            {!job && <button type="button" className="ad-btn-ghost" disabled={busy} onClick={() => save('draft')}>Save as draft</button>}
            {job && <button type="button" className="ad-btn-ghost" disabled={busy} onClick={() => save('draft', true)}><Copy size={15} /> Copy as a new draft</button>}
            {job && <button type="button" className="ad-btn-ghost" disabled={busy} onClick={() => setAsking(true)}><Trash2 size={15} /> Delete</button>}
          </div>
        )}
      </fieldset>
      {job && <SaveBar dirty={dirty} busy={busy} onSave={() => save(status)} onDiscard={() => setD(start)} note={status === 'open' ? 'This job is live. Saving updates it on the site.' : 'This job is not on the site.'} />}
      {asking && (
        <Modal onClose={() => setAsking(false)}>
          <h3>Delete {job!.role.title}?</h3>
          <p className="ad-mut" style={{ fontSize: 14 }}>It cannot be brought back. To take it off the site and keep a record, close it instead.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <button type="button" className="ad-btn-danger" onClick={remove}>Delete job</button>
            <button type="button" className="ad-btn-ghost" onClick={() => setAsking(false)}>Keep it</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default function JobsPage() {
  return <Suspense><Jobs /></Suspense>
}
