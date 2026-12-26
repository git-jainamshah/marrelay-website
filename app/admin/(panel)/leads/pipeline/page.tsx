'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Users, Flame, Snowflake, AlarmClock, UserPlus, Settings2 } from 'lucide-react'
import { shortAge, COLD_AFTER_DAYS, STALE_AFTER_DAYS, HOT_BUDGET } from '@/lib/admin/pipeline'
import { isProduction } from '@/lib/env'

/**
 * Pipeline: who owns what, what is overdue, and what is going cold.
 *
 * The default view is "needs action, oldest first" rather than newest-first.
 * A list sorted by newest hides exactly the leads this page exists to surface.
 */

type Lead = {
  id: number; publicId: string | null; name: string | null; company: string | null
  email: string | null; status: string; ownerId: number | null; ownerName: string | null
  budgetMax: number | null; timeline: string | null; lastActivityAt: string
  idleDays: number | null; openMentions: number; temperature: 'hot' | 'warm' | 'cold'
  needsAction: boolean
}
type Owner = { id: number; first_name: string; last_name: string; role: string }
type OwnerRow = { ownerId: number | null; ownerName: string; total: number; needsAction: number; hot: number; cold: number; oldestIdleDays: number }

const TEMP_BADGE: Record<string, string> = { hot: 'ad-badge red', warm: 'ad-badge amber', cold: 'ad-badge blue' }
const STATUS_LABELS: Record<string, string> = {
  new: 'New', contacted: 'Contacted', qualified: 'Qualified', won: 'Won', lost: 'Lost',
}

export default function PipelinePage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [byOwner, setByOwner] = useState<OwnerRow[]>([])
  const [owners, setOwners] = useState<Owner[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [defaultOwnerId, setDefaultOwnerId] = useState<number | null>(null)
  const [canAssign, setCanAssign] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [ownerFilter, setOwnerFilter] = useState<string>('all')
  const [view, setView] = useState<'action' | 'hot' | 'cold' | 'all'>('action')
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/admin/leads/pipeline', { cache: 'no-store' })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) return
      setLeads(d.leads || []); setByOwner(d.byOwner || []); setOwners(d.owners || [])
      setSummary(d.summary); setDefaultOwnerId(d.defaultOwnerId ?? null)
      setCanAssign(!!d.canAssign); setIsAdmin(!!d.isAdmin)
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const shown = useMemo(() => {
    let out = leads.filter((l) => l.status !== 'won' && l.status !== 'lost')
    if (ownerFilter !== 'all') {
      out = ownerFilter === 'none'
        ? out.filter((l) => !l.ownerId)
        : out.filter((l) => String(l.ownerId) === ownerFilter)
    }
    if (view === 'action') out = out.filter((l) => l.needsAction)
    if (view === 'hot') out = out.filter((l) => l.temperature === 'hot')
    if (view === 'cold') out = out.filter((l) => l.temperature === 'cold')
    // Oldest first: the whole point is what has been sitting longest.
    return out.sort((a, b) => (b.idleDays ?? 0) - (a.idleDays ?? 0))
  }, [leads, ownerFilter, view])

  async function reassign(leadId: number, ownerUserId: string) {
    const body = { ownerUserId: ownerUserId === 'none' ? null : Number(ownerUserId) }
    setLeads((prev) => prev.map((l) => l.id === leadId
      ? { ...l, ownerId: body.ownerUserId, ownerName: owners.find((o) => o.id === body.ownerUserId)
          ? `${owners.find((o) => o.id === body.ownerUserId)!.first_name} ${owners.find((o) => o.id === body.ownerUserId)!.last_name}` : null }
      : l))
    const r = await fetch(`/api/admin/leads/${leadId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    if (!r.ok) { setToast('Could not reassign - reloading'); load(); return }
    setToast('Lead reassigned')
    load()
  }

  async function saveDefaultOwner(v: string) {
    const id = v === 'none' ? null : Number(v)
    setDefaultOwnerId(id)
    const r = await fetch('/api/admin/leads/pipeline', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ defaultOwnerId: id }),
    })
    setToast(r.ok ? 'Default assignee saved' : 'Could not save the default assignee')
    if (!r.ok) load()
  }

  const Stat = ({ icon: Icon, label, value, tone, onClick, active }: any) => (
    <button
      onClick={onClick}
      className="ad-card"
      style={{
        textAlign: 'left', color: 'var(--ink)', cursor: onClick ? 'pointer' : 'default',
        borderTopColor: active ? 'var(--ink)' : undefined, boxShadow: active ? '0 -1px 0 0 var(--ink)' : undefined, minWidth: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: tone, marginBottom: 6 }}>
        <Icon size={15} />
        <span className="ad-kicker" style={{ color: 'inherit' }}>{label}</span>
      </div>
      <div style={{ fontSize: 36, fontWeight: 500, lineHeight: 1.05, letterSpacing: '-.05em' }}>{value}</div>
    </button>
  )

  return (
    <div>
      {toast && <div className="ad-toast" role="status"><span className="dot" />{toast}</div>}

      <div style={{ marginBottom: 20 }}>
        <div className="ad-page-head"><div className="ad-page-head-main">
        <h1>Pipeline</h1>
        <p className="ad-page-desc">
          Who owns what, what is overdue, and what is going cold. Sorted by how long
          each lead has been sitting - longest first.
        </p>
        </div></div>
      </div>

      {isAdmin && (
        <div className="ad-card" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Settings2 size={15} className="ad-mut" />
          <span style={{ fontSize: 13.5 }}>New leads are assigned to</span>
          <select className="ad-input ad-select-sm" value={defaultOwnerId ?? 'none'} onChange={(e) => saveDefaultOwner(e.target.value)}>
            <option value="none">Nobody (leave unassigned)</option>
            {owners.map((o) => <option key={o.id} value={o.id}>{o.first_name} {o.last_name}</option>)}
          </select>
          <span className="ad-soft" style={{ fontSize: 12.5 }}>
            Applies to new leads only. Existing leads keep their current owner.
          </span>
          {/* Bulk assign is non-production only - the API refuses it on
              production too, so this is a convenience, not the guard. */}
          {!isProduction && summary?.unassigned > 0 && (
            <button className="ad-btn-ghost" style={{ marginLeft: 'auto' }} disabled={!defaultOwnerId}
              title={defaultOwnerId ? undefined : 'Pick a default assignee first'}
              onClick={async () => {
                if (!confirm(`Assign all ${summary.unassigned} unassigned leads to the default owner?`)) return
                const r = await fetch('/api/admin/leads/pipeline', { method: 'POST' })
                const d = await r.json().catch(() => ({}))
                setToast(r.ok ? `${d.assigned} leads assigned` : (d.error || 'Could not bulk assign'))
                load()
              }}>
              Assign {summary.unassigned} unassigned
            </button>
          )}
        </div>
      )}

      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 18 }}>
          <Stat icon={AlarmClock} label="Needs action" value={summary.needsAction} tone="var(--brand)"
            onClick={() => setView('action')} active={view === 'action'} />
          <Stat icon={Flame} label="Hot" value={summary.hot} tone="var(--brand-ink)"
            onClick={() => setView('hot')} active={view === 'hot'} />
          <Stat icon={Snowflake} label="Cold" value={summary.cold} tone="#4a6fa5"
            onClick={() => setView('cold')} active={view === 'cold'} />
          <Stat icon={UserPlus} label="Unassigned" value={summary.unassigned} tone="var(--ink-mut)"
            onClick={() => { setOwnerFilter('none'); setView('all') }} active={ownerFilter === 'none'} />
          <Stat icon={Users} label="All open" value={summary.open} tone="var(--ink-mut)"
            onClick={() => setView('all')} active={view === 'all'} />
        </div>
      )}

      {byOwner.length > 0 && (
        <div className="ad-card" style={{ marginBottom: 18, overflowX: 'auto' }}>
          <h2 style={{ marginBottom: 8 }}>By owner</h2>
          <table className="ad-table">
            <thead>
              <tr>
                <th>Owner</th>
                <th>Open</th>
                <th>Needs action</th>
                <th>Hot</th>
                <th>Cold</th>
                <th>Oldest</th>
              </tr>
            </thead>
            <tbody>
              {byOwner.map((o) => (
                <tr key={String(o.ownerId ?? 'none')} className="clickable"
                  onClick={() => { setOwnerFilter(o.ownerId ? String(o.ownerId) : 'none'); setView('all') }}>
                  <td style={{ fontWeight: 500 }}>{o.ownerName}</td>
                  <td>{o.total}</td>
                  <td style={{ color: o.needsAction ? 'var(--brand)' : undefined, fontWeight: 400 }}>
                    {o.needsAction}
                  </td>
                  <td>{o.hot}</td>
                  <td>{o.cold}</td>
                  <td className="ad-soft">{o.oldestIdleDays}d</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <span className="ad-kicker">Filter by owner</span>
        <select className="ad-input ad-select-sm" value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)}>
          <option value="all">Everyone</option>
          <option value="none">Unassigned</option>
          {owners.map((o) => <option key={o.id} value={o.id}>{o.first_name} {o.last_name}</option>)}
        </select>
        <span className="ad-soft" style={{ fontSize: 13, marginLeft: 'auto' }}>
          {shown.length} shown · cold after {COLD_AFTER_DAYS}d idle · nudge after {STALE_AFTER_DAYS}d · hot at ${(HOT_BUDGET / 1000)}k+
        </span>
      </div>

      <div className="ad-table-wrap">
        <table className="ad-table">
          <thead>
            <tr>
              <th>Lead</th>
              <th>Owner</th>
              <th>Status</th>
              <th>Temp</th>
              <th>Idle</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} style={{ padding: 18 }} className="ad-soft">Loading…</td></tr>}
            {!loading && shown.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 18 }} className="ad-soft">
                Nothing here. {view === 'action' ? 'No leads need action right now.' : 'Try a different filter.'}
              </td></tr>
            )}
            {shown.map((l) => (
              <tr key={l.id} style={{ borderBottom: '1px solid var(--rule)' }}>
                <td>
                  <div style={{ fontWeight: 500 }}>{l.name || l.publicId}</div>
                  <div className="ad-soft" style={{ fontSize: 12.5 }}>
                    {[l.company, l.email].filter(Boolean).join(' · ')}
                  </div>
                  {l.openMentions > 0 && (
                    <span className="ad-badge amber" style={{ marginTop: 4, display: 'inline-block' }}>
                      {l.openMentions} open {l.openMentions === 1 ? 'tag' : 'tags'}
                    </span>
                  )}
                </td>
                <td>
                  {canAssign ? (
                    <select className="ad-input ad-select-sm" value={l.ownerId ?? 'none'}
                      onChange={(e) => reassign(l.id, e.target.value)}>
                      <option value="none">Unassigned</option>
                      {owners.map((o) => <option key={o.id} value={o.id}>{o.first_name} {o.last_name}</option>)}
                    </select>
                  ) : (l.ownerName || <span className="ad-soft">Unassigned</span>)}
                </td>
                <td>{STATUS_LABELS[l.status] ?? l.status}</td>
                <td>
                  <span className={TEMP_BADGE[l.temperature]}>{l.temperature}</span>
                </td>
                <td style={{ fontWeight: l.needsAction ? 700 : 400, color: l.needsAction ? 'var(--brand)' : undefined }}>
                  {shortAge(l.lastActivityAt)}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <button className="ad-btn-ghost" onClick={() => router.push(`/admin/leads?lead=${l.id}`)}>Open</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
