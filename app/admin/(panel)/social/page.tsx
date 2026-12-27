'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Plus } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import { Field, Modal } from '@/components/admin/ui'
import { raiseToast } from '@/components/admin/Toast'
import { fmtDateTimeShort } from '@/lib/admin/dates'
import { CHANNELS, CHANNEL_NAMES, PHOTOS, captionFor, type Channel, type Draft, type PostStatus, type SocialComment, type SocialPost, type Tone } from '@/lib/social-types'

type Data = { posts: SocialPost[]; missing: Record<Channel, string[]>; cron: boolean; live: boolean; site: string; today: string }
type Editing = { id: string | null; publish_on: string; draft: Draft }

const STATUS: Record<PostStatus, [string, string]> = { draft: ['Needs approval', 'amber'], approved: ['Approved', 'green'], posting: ['Going out', 'blue'], posted: ['Posted', 'grey'], failed: ['Did not go out', 'red'] }
const TONE_NAMES: Record<Tone, string> = { ink: 'Black', red: 'Red', paper: 'White', photo: 'Photo' }
const BLANK: Draft = { kicker: '', headline: '', points: [], tone: 'ink', caption: '', tags: '', link: '', channels: [...CHANNELS] }
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })
const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

async function call(url: string, method = 'GET', body?: unknown) {
  const r = await fetch(url, { method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'Something went wrong. Try again.')
  return d
}
const oops = (e: unknown) => raiseToast({ kind: 'err', title: 'That did not work', detail: e instanceof Error ? e.message : undefined })
/** Posting can half succeed, so a refusal from one network has to be said out loud. */
const send = (id: string) => call(`/api/admin/social/${id}`, 'POST', { do: 'send' }).then((d) => {
  if (d.post.status === 'failed') throw new Error('Some networks refused it. Open the post to see why.')
})

export default function SocialPostsPage() {
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [canEdit, setCanEdit] = useState(false)
  const [edit, setEdit] = useState<Editing | null>(null)
  const [open, setOpen] = useState<SocialPost | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => call('/api/admin/social').then(setData).catch(() => setErr('The posts could not be loaded. Refresh to try again.')), [])
  useEffect(() => { load(); call('/api/admin/me').then((d) => setCanEdit(['admin', 'editor'].includes(d.user?.role))).catch(() => {}) }, [load])

  async function act(fn: () => Promise<any>, done: string | ((d: any) => string)) {
    setBusy(true)
    try { const d = await fn(); raiseToast({ kind: 'ok', title: typeof done === 'string' ? done : done(d) }); return true } catch (e) { oops(e); return false } finally { await load(); setBusy(false) }
  }
  const queue = (what: string, done: (n: number) => string) => act(() => call('/api/admin/social', 'POST', { do: what }), (d) => done(d.count))

  if (err) return <div className="ad-alert err">{err}</div>
  if (!data) return <p className="ad-mut">Loading…</p>

  const next = data.posts.filter((p) => p.status !== 'posted')
  const past = data.posts.filter((p) => p.status === 'posted').reverse()
  const drafts = next.filter((p) => p.status === 'draft' && p.publish_on >= data.today).length
  const approved = next.filter((p) => p.status === 'approved').length
  const freeDay = () => {
    const d = new Date(`${data.today}T12:00:00Z`); const taken = new Set(next.map((p) => p.publish_on))
    do d.setUTCDate(d.getUTCDate() + 1); while ([0, 6].includes(d.getUTCDay()) || taken.has(d.toISOString().slice(0, 10)))
    return d.toISOString().slice(0, 10)
  }
  const show = (p: SocialPost) => (canEdit && (p.status === 'draft' || p.status === 'approved') ? setEdit({ id: p.id, publish_on: p.publish_on, draft: p.draft }) : setOpen(p))
  const setup = [...CHANNELS.filter((c) => data.missing[c].length).map((c) => `${CHANNEL_NAMES[c]}: add ${data.missing[c].join(' and ')}`), ...(data.cron ? [] : ['Daily posting: add CRON_SECRET'])]
  const editing = edit && data.posts.find((p) => p.id === edit.id)

  const row = (p: SocialPost) => (
    <button key={p.id} type="button" className="ad-row ad-so-row" onClick={() => show(p)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/social-card/${p.id}?v=${new Date(p.updated_at).getTime()}`} alt="" loading="lazy" width={56} height={70} />
      <span className="t"><b>{p.draft.headline}</b><small>{day(p.publish_on)} · {p.draft.channels.map((c) => CHANNEL_NAMES[c]).join(', ')}</small></span>
      <span className="m">{p.status === 'posted' && `${count(p.visits, 'visit')} · ${count(p.leads, 'lead')}`}</span>
      <span className={`ad-badge ${STATUS[p.status][1]}`}>{p.status === 'draft' && p.publish_on < data.today ? 'Day has passed' : STATUS[p.status][0]}</span>
    </button>
  )

  return (
    <div className="ad-page">
      <PageHeader title="Social posts" description="One approved post goes out each morning to LinkedIn, Facebook and Instagram. Nothing is posted until you approve it."
        actions={canEdit && <button type="button" className="ad-btn" onClick={() => setEdit({ id: null, publish_on: freeDay(), draft: BLANK })}><Plus size={14} /> Write a post</button>} />

      {setup.length > 0 && <div className="ad-alert ad-so-setup"><b>Not connected yet</b><ul>{setup.map((s) => <li key={s}>{s}</li>)}</ul><span>These go in Vercel, under Environment Variables. SOCIAL.md in the repository has the steps.</span></div>}
      {!data.live && <div className="ad-alert ad-so-setup">You can write and preview here, but posts and replies only go out from the live site.</div>}

      {canEdit && <Comments connected={!data.missing.facebook.length || !data.missing.instagram.length} />}

      <div className="ad-so-head">
        <h2>Coming up</h2>
        {canEdit && (
          <div>
            {approved > 0 && <button type="button" className="ad-btn-ghost sm" disabled={busy} onClick={() => queue('pause', (n) => `${count(n, 'post')} moved back to drafts`)}>Pause all</button>}
            {drafts > 0 && <button type="button" className="ad-btn-ghost sm" disabled={busy} onClick={() => queue('approve', (n) => `${count(n, 'post')} approved`)}>Approve all {drafts}</button>}
          </div>
        )}
      </div>
      {next.length ? <div className="ad-rows">{next.map(row)}</div> : (
        <div className="ad-empty"><b>Nothing planned.</b><span>Write a post, or load four weeks of drafts written from your journal and pricing.</span></div>
      )}
      {canEdit && data.posts.length === 0 && <button type="button" className="ad-btn" style={{ marginTop: 16 }} disabled={busy} onClick={() => queue('starters', (n) => `${count(n, 'draft')} added`)}>Load the starter posts</button>}

      {past.length > 0 && <><h2 className="ad-gh">Posted</h2><div className="ad-rows">{past.map(row)}</div></>}

      {edit && <Editor start={edit} site={data.site} today={data.today} canUndo={!!editing?.canUndo} canSend={data.live && editing?.status === 'approved'} busy={busy} act={act} close={() => setEdit(null)} />}
      {open && <Sent post={data.posts.find((p) => p.id === open.id) || open} canEdit={canEdit} busy={busy} close={() => setOpen(null)} retry={() => act(() => send(open.id), 'Posted')} />}
    </div>
  )
}

function Editor({ start, site, today, canUndo, canSend, busy, act, close }: {
  start: Editing; site: string; today: string; canUndo: boolean; canSend: boolean; busy: boolean
  act: (fn: () => Promise<any>, done: string) => Promise<boolean>; close: () => void
}) {
  const [d, setD] = useState<Draft>(start.draft)
  const [points, setPoints] = useState(start.draft.points.join('\n'))
  const [on, setOn] = useState(start.publish_on)
  const [see, setSee] = useState<Channel>('linkedin')
  const [img, setImg] = useState('')
  const [sure, setSure] = useState('')
  const last = useRef('')
  const set = (x: Partial<Draft>) => setD((o) => ({ ...o, ...x }))
  const draft = { ...d, points: points.split('\n').map((p) => p.trim()).filter(Boolean) }
  const dirty = JSON.stringify([draft, on]) !== JSON.stringify([start.draft, start.publish_on])
  const { kicker, headline, tone, photo } = draft
  const look = JSON.stringify({ kicker, headline, points: draft.points, tone, photo })

  useEffect(() => {
    let live = true
    const t = setTimeout(async () => {
      const r = await fetch('/api/admin/social/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: look }).catch(() => null)
      if (!live) return
      const url = r?.ok ? URL.createObjectURL(await r.blob()) : ''
      if (last.current) URL.revokeObjectURL(last.current)
      last.current = url; setImg(url)
    }, 450)
    return () => { live = false; clearTimeout(t) }
  }, [look])

  const url = `/api/admin/social${start.id ? `/${start.id}` : ''}`
  const run = async (fn: () => Promise<any>, done: string) => { if (await act(fn, done)) close() }
  const save = (approve: boolean) => run(() => call(url, start.id ? 'PUT' : 'POST', { publish_on: on, draft, approve }), approve ? 'Approved' : 'Saved as a draft')

  return (
    <Modal onClose={dirty || busy ? undefined : close} wide>
      <div className="ad-dr ad-so-edit">
        <h3>{start.id ? 'Edit post' : 'Write a post'}</h3>
        <div className="cols">
          <div className="form">
            <Field label="Day"><input type="date" className="ad-input" aria-label="Day" min={today} value={on} onChange={(e) => setOn(e.target.value)} /></Field>
            <Field label="Small label on the graphic"><input className="ad-input" aria-label="Small label" maxLength={40} value={d.kicker} onChange={(e) => set({ kicker: e.target.value })} /></Field>
            <Field label="Headline on the graphic"><textarea className="ad-input" aria-label="Headline" rows={2} maxLength={120} value={d.headline} onChange={(e) => set({ headline: e.target.value })} /></Field>
            <Field label="Short points on the graphic, one per line (optional)"><textarea className="ad-input" aria-label="Short points" rows={3} value={points} onChange={(e) => setPoints(e.target.value)} /></Field>
            <Field label="Background">
              <select aria-label="Background" value={d.tone} onChange={(e) => set({ tone: e.target.value as Tone, photo: e.target.value === 'photo' ? d.photo || PHOTOS[0] : undefined })}>{Object.entries(TONE_NAMES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
            </Field>
            {d.tone === 'photo' && <Field label="Photo"><select aria-label="Photo" value={d.photo} onChange={(e) => set({ photo: e.target.value })}>{PHOTOS.map((p) => <option key={p} value={p}>{p.replace('-hd', '').replace(/-/g, ' ')}</option>)}</select></Field>}
            <Field label="Caption"><textarea className="ad-input" aria-label="Caption" rows={10} maxLength={1900} value={d.caption} onChange={(e) => set({ caption: e.target.value })} /></Field>
            <Field label="Hashtags"><input className="ad-input" aria-label="Hashtags" value={d.tags} onChange={(e) => set({ tags: e.target.value })} /></Field>
            <Field label="Page to link to, such as /pricing (optional)"><input className="ad-input" aria-label="Page to link to" value={d.link} onChange={(e) => set({ link: e.target.value })} /></Field>
            <div className="nets">{CHANNELS.map((c) => <label key={c} className="ck"><input type="checkbox" checked={d.channels.includes(c)} onChange={() => set({ channels: CHANNELS.filter((x) => (x === c) !== d.channels.includes(x)) })} /><span>{CHANNEL_NAMES[c]}</span></label>)}</div>
          </div>
          <div className="look">
            <select aria-label="Preview for" value={see} onChange={(e) => setSee(e.target.value as Channel)}>{CHANNELS.map((c) => <option key={c} value={c}>As seen on {CHANNEL_NAMES[c]}</option>)}</select>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="pic">{img ? <img src={img} alt="Preview of the graphic" /> : <span>The graphic shows here once there is a headline.</span>}</div>
            <p className="cap">{captionFor(see, draft, start.id || 'post', site)}</p>
          </div>
        </div>
        <div className="acts">
          {sure ? (
            <>
              <span>{sure === 'delete' ? 'This deletes the post for good.' : 'This posts it publicly right now.'}</span>
              <button type="button" className="ad-btn-ghost" disabled={busy} onClick={() => setSure('')}>Cancel</button>
              {sure === 'delete'
                ? <button type="button" className="ad-btn-danger" disabled={busy} onClick={() => run(() => call(url, 'DELETE'), 'Deleted')}>Yes, delete it</button>
                : <button type="button" className="ad-btn" disabled={busy} onClick={async () => { await act(() => send(start.id!), 'Posted'); close() }}>{busy ? 'Posting…' : 'Yes, post it now'}</button>}
            </>
          ) : (
            <>
              <span className="more">
                {start.id && <button type="button" className="ad-link-btn" disabled={busy} onClick={() => setSure('delete')}>Delete</button>}
                {canUndo && !dirty && <button type="button" className="ad-link-btn" disabled={busy} onClick={() => run(() => call(url, 'POST', { do: 'undo' }), 'The version before your last edit is back')}>Undo last edit</button>}
                {canSend && !dirty && <button type="button" className="ad-link-btn" disabled={busy} onClick={() => setSure('send')}>Post now</button>}
              </span>
              <button type="button" className="ad-btn-ghost" disabled={busy} onClick={close}>{dirty ? 'Discard' : 'Close'}</button>
              <button type="button" className="ad-btn-ghost" disabled={busy} onClick={() => save(false)}>Save as draft</button>
              <button type="button" className="ad-btn" disabled={busy} onClick={() => save(true)}>Approve</button>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}

/** A post that has gone out, or tried to. */
function Sent({ post, canEdit, busy, close, retry }: { post: SocialPost; canEdit: boolean; busy: boolean; close: () => void; retry: () => void }) {
  const stuck = post.status === 'posting' && Date.now() - new Date(post.updated_at).getTime() > 10 * 60 * 1000
  return (
    <Modal onClose={close}>
      <div className="ad-dr">
        <h3>{post.draft.headline}</h3>
        <p className="ad-mut">{post.posted_at ? fmtDateTimeShort(post.posted_at) : day(post.publish_on)} · {count(post.visits, 'visit')} · {count(post.leads, 'lead')}</p>
        <ul>
          {post.draft.channels.map((c) => {
            const r = post.results[c]
            return <li key={c}>{CHANNEL_NAMES[c]}: {r?.ok ? (r.url ? <a href={r.url} target="_blank" rel="noreferrer">see the post <ExternalLink size={12} /></a> : 'posted') : r?.error || 'not sent yet'}</li>
          })}
        </ul>
        {stuck && <p className="ad-alert">This stopped half way. Look at each network first: one of them may already have it.</p>}
        <div className="acts">
          <button type="button" className="ad-btn-ghost" onClick={close}>Close</button>
          {canEdit && (post.status === 'failed' || stuck) && <button type="button" className="ad-btn" disabled={busy} onClick={retry}>{busy ? 'Trying…' : 'Try the missing ones again'}</button>}
        </div>
      </div>
    </Modal>
  )
}

function Comments({ connected }: { connected: boolean }) {
  const [list, setList] = useState<{ comments: SocialComment[]; problems: string[] } | null>(null)
  const [text, setText] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  useEffect(() => { if (connected) call('/api/admin/social/comments').then(setList).catch(() => setList({ comments: [], problems: ['Comments could not be loaded. Refresh to try again.'] })) }, [connected])
  if (!connected) return null
  async function reply(c: SocialComment) {
    setBusy(c.id)
    try {
      await call('/api/admin/social/comments', 'POST', { channel: c.channel, id: c.id, text: text[c.id] })
      setList((l) => l && { ...l, comments: l.comments.filter((x) => x.id !== c.id) })
      raiseToast({ kind: 'ok', title: 'Reply sent' })
    } catch (e) { oops(e) } finally { setBusy('') }
  }
  return (
    <section className="ad-so-comments">
      <h2>Waiting for a reply</h2>
      {!list && <p className="ad-mut">Checking…</p>}
      {list?.problems.map((p) => <div key={p} className="ad-alert err">{p}</div>)}
      {list && !list.comments.length && !list.problems.length && <p className="ad-mut">Every recent comment on Facebook and Instagram has an answer.</p>}
      {list?.comments.map((c) => (
        <div key={c.id} className="one">
          <p><b>{c.who}</b> {c.text}</p>
          <small>{CHANNEL_NAMES[c.channel]} · {fmtDateTimeShort(c.at)} · <a href={c.href} target="_blank" rel="noreferrer">{c.post || 'the post'}</a></small>
          <form onSubmit={(e) => { e.preventDefault(); reply(c) }}>
            <input className="ad-input" aria-label={`Reply to ${c.who}`} placeholder="Write a reply" maxLength={1000} value={text[c.id] || ''} onChange={(e) => setText((t) => ({ ...t, [c.id]: e.target.value }))} />
            <button type="submit" className="ad-btn sm" disabled={busy === c.id || !text[c.id]?.trim()}>Reply</button>
          </form>
        </div>
      ))}
      <p className="ad-mut">LinkedIn does not share its comments with websites. <a href="https://www.linkedin.com/company/marrelay/admin/" target="_blank" rel="noreferrer">Answer those on LinkedIn</a>.</p>
    </section>
  )
}
