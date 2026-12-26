'use client'

import { ReactNode, useEffect, useState } from 'react'
import Link from 'next/link'

export type RoleCard = {
  id: string; title: string; field: string; type: string; setup: string
  city: string; province: string; country: string; pay: string; posted: string; deadline: string
}

const HOURS = ['Full-time', 'Part-time', 'Contract']
const SORTS = [['new', 'Newest first'], ['closing', 'Closing soon'], ['az', 'Title, A to Z']]
const NONE = { field: '', hours: '', setup: '', where: '' }
const FIRST = 6

/** A part-time contract answers to both Part-time and Contract. */
const hasHours = (r: RoleCard, h: string) => r.type.toLowerCase().includes(h.toLowerCase())
const uniq = (a: string[]) => Array.from(new Set(a))
const order: Record<string, (a: RoleCard, b: RoleCard) => number> = {
  new: (a, b) => b.posted.localeCompare(a.posted) || a.id.localeCompare(b.id),
  closing: (a, b) => a.deadline.localeCompare(b.deadline) || a.id.localeCompare(b.id),
  az: (a, b) => a.title.localeCompare(b.title),
}

/**
 * The open roles. Filters only offer what is actually open, and live in the address bar so a
 * filtered list can be shared and survives a trip to a role and back.
 */
export default function RoleList({ roles }: { roles: RoleCard[] }) {
  const [f, setF] = useState(NONE)
  const [sort, setSort] = useState('new')
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    setF({ field: q.get('field') ?? '', hours: q.get('hours') ?? '', setup: q.get('setup') ?? '', where: q.get('where') ?? '' })
    if (order[q.get('sort') ?? '']) setSort(q.get('sort')!)
  }, [])

  const save = (next: typeof NONE, by = sort) => {
    setF(next)
    setSort(by)
    const q = new URLSearchParams(window.location.search)
    for (const [k, v] of [...Object.entries(next), ['sort', by === 'new' ? '' : by]]) v ? q.set(k, v) : q.delete(k)
    const s = q.toString()
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${s ? `?${s}` : ''}`)
  }
  const pick = (k: keyof typeof NONE) => (v: string) => save({ ...f, [k]: v })

  const found = roles
    .filter((r) => (!f.field || r.field === f.field) && (!f.hours || hasHours(r, f.hours)) && (!f.setup || r.setup === f.setup) && (!f.where || [r.country, `${r.country}/${r.province}`].includes(f.where)))
    .sort(order[sort])
  const shown = all ? found : found.slice(0, FIRST)
  const on = Object.values(f).filter(Boolean).length
  const list = (a: string[]) => a.map((o) => <option key={o} value={o}>{o}</option>)

  return (
    <>
      <div className="v-jf">
        <button type="button" className={`tg${on ? ' on' : ''}`} aria-expanded={open} aria-controls="role-filters" onClick={() => setOpen(!open)}>
          {on ? `Filters (${on})` : 'Filters'} <span aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
        <div className={`set${open ? ' open' : ''}`} id="role-filters">
          <Pick label="Category" value={f.field} onChange={pick('field')}>{list(uniq(roles.map((r) => r.field)))}</Pick>
          <Pick label="Hours" value={f.hours} onChange={pick('hours')}>{list(HOURS.filter((h) => roles.some((r) => hasHours(r, h))))}</Pick>
          <Pick label="Work setup" value={f.setup} onChange={pick('setup')}>{list(uniq(roles.map((r) => r.setup)))}</Pick>
          <Pick label="Location" value={f.where} onChange={pick('where')}>
            {uniq(roles.map((r) => r.country)).map((c) => (
              <optgroup key={c} label={c}>
                <option value={c}>All of {c}</option>
                {uniq(roles.filter((r) => r.country === c).map((r) => r.province)).map((x) => <option key={x} value={`${c}/${x}`}>{x}</option>)}
              </optgroup>
            ))}
          </Pick>
        </div>
        <select className="sort" aria-label="Sort roles" value={sort} onChange={(e) => save(f, e.target.value)}>
          {SORTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </div>
      <p className="v-jcount" aria-live="polite">
        {found.length} {found.length === 1 ? 'role' : 'roles'}
        {on > 0 && <button type="button" onClick={() => save(NONE)}>Clear filters</button>}
      </p>
      <ul className="v-join">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={`/careers/${r.id.toLowerCase()}`}>
              <span className="t"><small>{r.field}</small><b>{r.title}</b></span>
              <span className="w">{r.city}, {r.country}<em>{r.setup}</em></span>
              <span className="p">{r.pay}<em>{r.type}</em></span>
              <i aria-hidden="true">→</i>
            </Link>
          </li>
        ))}
      </ul>
      {found.length === 0 && <p className="v-jnone">Nothing open with those filters.</p>}
      {found.length > shown.length && (
        <button type="button" className="v-jmore" onClick={() => setAll(true)}>Show all {found.length} roles</button>
      )}
    </>
  )
}

function Pick({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <select aria-label={label} value={value} className={value ? 'on' : undefined} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {children}
    </select>
  )
}
