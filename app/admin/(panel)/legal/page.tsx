'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import RichTextEditor from '@/components/admin/RichTextEditor'
import PageHeader from '@/components/admin/PageHeader'
import SaveBar from '@/components/admin/SaveBar'
import { HistoryButton } from '@/components/admin/HistoryDrawer'
import { loadSetting, saveSetting } from '@/lib/admin/client'
import { formatLegalDate } from '@/lib/admin/legal-defaults'
import { builtInLegal, joinLegal, LEGAL_PAGES, legalPage, splitLegal, type LegalDoc, type LegalFact, type LegalKey, type LegalSection } from '@/lib/legal'

type Part = LegalSection & { id: number }
type Draft = { intro: string; facts: LegalFact[]; parts: Part[]; updatedAt: string; saved: string }
let next = 1
const text = (d: Omit<Draft, 'saved' | 'updatedAt'>) => ({ intro: d.intro, facts: d.facts, html: joinLegal(d.parts) })
const toDraft = (doc: LegalDoc): Draft => {
  const facts = [0, 1, 2].map((i) => doc.facts[i] ?? { t: '', d: '' })
  const d = { intro: doc.intro, facts, parts: splitLegal(doc.html).map((s) => ({ ...s, id: next++ })) }
  return { ...d, updatedAt: doc.updatedAt, saved: JSON.stringify(text(d)) }
}

export default function LegalAdmin() {
  const [docs, setDocs] = useState<Partial<Record<LegalKey, Draft>>>({})
  const [key, setKey] = useState<LegalKey>('legal_privacy')
  const [open, setOpen] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    LEGAL_PAGES.forEach((p) => loadSetting<LegalDoc>(p.key).then((v) => (v ? setDocs((d) => ({ ...d, [p.key]: toDraft(v) })) : setFailed(true))).catch(() => setFailed(true)))
  }, [])

  const isDirty = (k: LegalKey) => { const d = docs[k]; return !!d && JSON.stringify(text(d)) !== d.saved }
  const dirty = LEGAL_PAGES.filter((p) => isDirty(p.key))
  const page = legalPage(key)
  const doc = docs[key]
  const edit = (change: Partial<Draft>) => setDocs((d) => ({ ...d, [key]: { ...d[key]!, ...change } }))
  const part = (id: number, change: Partial<Part>) => setDocs((d) => ({ ...d, [key]: { ...d[key]!, parts: d[key]!.parts.map((p) => (p.id === id ? { ...p, ...change } : p)) } }))
  const move = (i: number, by: number) => {
    const parts = [...doc!.parts]
    parts.splice(i + by, 0, ...parts.splice(i, 1))
    edit({ parts })
  }
  const remove = (p: Part) => edit({ parts: doc!.parts.filter((x) => x.id !== p.id) })
  const add = () => { const id = next++; edit({ parts: [...doc!.parts, { id, heading: 'New section', body: '<p></p>' }] }); setOpen(id) }

  async function save() {
    setBusy(true)
    for (const p of dirty) {
      const d = docs[p.key]!
      if (await saveSetting(p.key, text(d))) setDocs((all) => ({ ...all, [p.key]: { ...all[p.key]!, saved: JSON.stringify(text(d)), updatedAt: new Date().toISOString() } }))
    }
    setBusy(false)
  }
  async function discard() {
    for (const p of dirty) { const v = await loadSetting<LegalDoc>(p.key); if (v) setDocs((d) => ({ ...d, [p.key]: toDraft(v) })) }
    setOpen(null)
  }

  return (
    <div className="ad-page ad-lg">
      <PageHeader title="Legal pages" description="Each save puts a new date on the page and keeps the old wording in History."
        actions={<><HistoryButton key={key} settingKey={key} onRestored={(v) => { setDocs((d) => ({ ...d, [key]: toDraft({ ...builtInLegal(key), ...v }) })); setOpen(null) }} />
          <a href={page.path} target="_blank" className="ad-btn-ghost sm"><ExternalLink size={14} /> View page</a></>} />
      <div className="ad-tabs">
        {LEGAL_PAGES.map((p) => (
          <button key={p.key} type="button" className={`ad-tab${p.key === key ? ' active' : ''}`} aria-pressed={p.key === key} onClick={() => { setKey(p.key); setOpen(null) }}>
            {p.title}{isDirty(p.key) && <i className="un" aria-label="unsaved changes" />}
          </button>
        ))}
      </div>

      {!doc ? <p className="ad-mut" style={{ marginTop: 28 }}>{failed ? 'This page could not be loaded. Refresh to try again.' : 'Loading…'}</p> : (
        <div key={key}>
          <p className="ad-mut meta">Updated {formatLegalDate(doc.updatedAt)}. {page.note}{key === 'legal_deletion' && <> <Link href="/admin/data-requests">See the requests</Link></>}</p>

          <section>
            <h2>The short version</h2>
            <p className="ad-mut sub">What most people read. It sits at the top of the page.</p>
            <label className="ad-label" htmlFor="lg-intro">Under the title</label>
            <input id="lg-intro" className="ad-input" maxLength={200} value={doc.intro} onChange={(e) => edit({ intro: e.target.value })} />
            <div className="facts">
              {doc.facts.map((f, i) => {
                const set = (c: Partial<LegalFact>) => edit({ facts: doc.facts.map((x, j) => (j === i ? { ...x, ...c } : x)) })
                return (
                  <div key={i}>
                    <input className="ad-input t" maxLength={60} value={f.t} aria-label={`Point ${i + 1}, title`} placeholder="Title" onChange={(e) => set({ t: e.target.value })} />
                    <textarea className="ad-input" rows={3} maxLength={140} value={f.d} aria-label={`Point ${i + 1}, text`} placeholder="One short sentence" onChange={(e) => set({ d: e.target.value })} />
                  </div>
                )
              })}
            </div>
          </section>

          <section>
            <h2>The full text</h2>
            <p className="ad-mut sub">Open a section to edit it. The arrows change the order.</p>
            <div className="parts">
              {doc.parts.map((p, i) => (
                <div key={p.id} className={`part${open === p.id ? ' on' : ''}`}>
                  <div className="hd">
                    <button type="button" className="nm" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                      <ChevronDown size={17} aria-hidden="true" /> {p.heading || 'Opening text'}
                    </button>
                    <button type="button" className="ic" aria-label={`Move ${p.heading} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
                    <button type="button" className="ic" aria-label={`Move ${p.heading} down`} disabled={i === doc.parts.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
                  </div>
                  {open === p.id && (
                    <div className="bd">
                      <label className="ad-label" htmlFor={`h-${p.id}`}>Heading</label>
                      <input id={`h-${p.id}`} className="ad-input" maxLength={90} value={p.heading} onChange={(e) => part(p.id, { heading: e.target.value })} />
                      <RichTextEditor key={p.id} label={p.heading} initialHtml={p.body} onChange={(body) => part(p.id, { body })} />
                      <button type="button" className="ad-btn-ghost sm" onClick={() => remove(p)}><Trash2 size={14} /> Remove section</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="foot">
              <button type="button" className="ad-btn-ghost" onClick={add}><Plus size={15} /> Add a section</button>
              <button type="button" className="ad-link" onClick={() => { const b = toDraft(builtInLegal(key)); edit({ intro: b.intro, facts: b.facts, parts: b.parts }); setOpen(null) }}>Use the standard text</button>
            </div>
          </section>
        </div>
      )}
      <SaveBar dirty={dirty.length > 0} busy={busy} onSave={save} onDiscard={discard} label={dirty.length > 1 ? `Save ${dirty.length} pages` : 'Save and publish'} />
    </div>
  )
}
