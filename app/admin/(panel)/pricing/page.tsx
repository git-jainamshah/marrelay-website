'use client'

import { useCallback, useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import SaveBar from '@/components/admin/SaveBar'
import { Field } from '@/components/admin/ui'
import { raiseToast } from '@/components/admin/Toast'
import { fmtDateTime } from '@/lib/admin/dates'

type Row = {
  page_key: string; idx: number; name: string; price: string; price_note: string | null; billing: string | null
  description: string | null; tag: string | null; featured: number; items: string; cta_label: string | null; updated_at: string
}
type Pkg = { idx: number; name: string; price: string; priceNote: string; billing: string; description: string; tag: string; featured: boolean; items: string; ctaLabel: string }

/** Where each set of prices shows. The main plans use fewer fields than the service pages. */
const WHERE: Record<string, string> = {
  home: '/pricing', 'web-development': '/services/web-development', 'data-analytics': '/services/data-analytics',
  social: '/services/social', 'seo-ads': '/services/seo-ads', engineering: '/services/engineering',
}
const toPkg = (r: Row): Pkg => ({
  idx: r.idx, name: r.name, price: r.price, priceNote: r.price_note ?? '', billing: r.billing ?? '', description: r.description ?? '',
  tag: r.tag ?? '', featured: !!r.featured, items: (JSON.parse(r.items || '[]') as string[]).join('\n'), ctaLabel: r.cta_label ?? '',
})

export default function PricingAdminPage() {
  const [saved, setSaved] = useState<Record<string, Pkg[]> | null>(null)
  const [draft, setDraft] = useState<Record<string, Pkg[]>>({})
  const [labels, setLabels] = useState<Record<string, string>>({})
  const [when, setWhen] = useState<Record<string, string>>({})
  const [page, setPage] = useState('home')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const r = await fetch('/api/admin/packages', { cache: 'no-store' }).catch(() => null)
    if (!r?.ok) { setErr('The prices could not be loaded. Refresh to try again.'); return }
    const d = await r.json()
    const by: Record<string, Pkg[]> = {}, at: Record<string, string> = {}
    for (const k of Object.keys(d.pageLabels)) {
      const list = (d.packages as Row[]).filter((p) => p.page_key === k)
      by[k] = list.map(toPkg); at[k] = list.map((p) => p.updated_at).sort().pop() ?? ''
    }
    setSaved(by); setDraft(by); setLabels(d.pageLabels); setWhen(at)
  }, [])
  useEffect(() => { load() }, [load])

  if (err) return <div className="ad-alert err">{err}</div>
  if (!saved) return <p className="ad-mut">Loading…</p>

  const changed = Object.keys(draft).filter((k) => JSON.stringify(draft[k]) !== JSON.stringify(saved[k]))
  const set = (i: number, patch: Partial<Pkg>) => setDraft((d) => ({ ...d, [page]: d[page].map((p, n) => (n === i ? { ...p, ...patch } : p)) }))
  const main = page === 'home'

  async function save() {
    setBusy(true)
    const res = await Promise.all(changed.map((k) => fetch('/api/admin/packages', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageKey: k, packages: draft[k].map((p) => ({ ...p, items: p.items.split('\n').map((x) => x.trim()).filter(Boolean) })) }),
    }).then((r) => r.ok, () => false)))
    setBusy(false)
    if (res.every(Boolean)) { raiseToast({ kind: 'ok', title: 'Prices saved', detail: 'They show on the site within a minute.' }); load() }
    else raiseToast({ kind: 'err', title: 'Some prices were not saved', detail: 'Your changes are still on this page, so try again.' })
  }

  return (
    <div className="ad-page">
      <PageHeader title="Prices" description="The packages on the pricing page and on each service page."
        actions={<a href={WHERE[page]} target="_blank" className="ad-btn-ghost"><ExternalLink size={15} /> See it on the site</a>} />
      <div className="ad-tools"><div className="ad-chips">
        {Object.keys(labels).map((k) => <button key={k} type="button" className={page === k ? 'on' : ''} aria-pressed={page === k} onClick={() => setPage(k)}>{labels[k]}{changed.includes(k) ? ' (edited)' : ''}</button>)}
      </div></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: 16 }}>
        {(draft[page] ?? []).map((p, i) => (
          <section key={p.idx} className="ad-card" style={{ margin: 0, display: 'grid', gap: 14, alignContent: 'start' }} aria-label={`Package ${i + 1}`}>
            <Field label="Name"><input className="ad-input" value={p.name} onChange={(e) => set(i, { name: e.target.value })} /></Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Price"><input className="ad-input" value={p.price} onChange={(e) => set(i, { price: e.target.value })} /></Field>
              <Field label="Next to it"><input className="ad-input" value={p.priceNote} placeholder="from, /mo" onChange={(e) => set(i, { priceNote: e.target.value })} /></Field>
            </div>
            <Field label="Timing"><input className="ad-input" value={p.billing} onChange={(e) => set(i, { billing: e.target.value })} /></Field>
            <Field label="Description"><textarea rows={3} className="ad-input" value={p.description} onChange={(e) => set(i, { description: e.target.value })} /></Field>
            <Field label="What is included, one per line"><textarea rows={6} className="ad-input" value={p.items} onChange={(e) => set(i, { items: e.target.value })} /></Field>
            {!main && <Field label="Button"><input className="ad-input" value={p.ctaLabel} onChange={(e) => set(i, { ctaLabel: e.target.value })} /></Field>}
            {!main && <label style={{ display: 'flex', gap: 9, fontSize: 14, alignItems: 'center' }}><input type="checkbox" checked={p.featured} onChange={(e) => set(i, { featured: e.target.checked })} /> Highlight this package</label>}
          </section>
        ))}
      </div>
      {when[page] && <p className="ad-hint" style={{ marginTop: 18 }}>Last saved {fmtDateTime(when[page])}</p>}
      <SaveBar dirty={changed.length > 0} busy={busy} onSave={save} onDiscard={() => setDraft(saved)} label="Save prices" note={changed.map((k) => labels[k]).join(', ')} />
    </div>
  )
}
