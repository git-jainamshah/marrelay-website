'use client'

import { ReactNode, useState } from 'react'
import Link from 'next/link'
import { TYPES } from '@/lib/careers'

export type RoleCard = { id: string; title: string; field: string; type: string; setup: string; place: string; province: string; country: string; pay: string; summary: string }

/** A part-time contract answers to both Part-time and Contract. */
const hasHours = (r: RoleCard, h: string) => r.type.toLowerCase().includes(h.toLowerCase())
const uniq = (a: string[]) => Array.from(new Set(a))

/** The open roles, with three filters that only offer what is actually open. */
export default function RoleList({ roles }: { roles: RoleCard[] }) {
  const [field, setField] = useState('')
  const [type, setType] = useState('')
  const [where, setWhere] = useState('')
  const shown = roles.filter(
    (r) => (!field || r.field === field) && (!type || hasHours(r, type)) && (!where || [r.setup, r.country, `${r.country}/${r.province}`].includes(where))
  )
  const any = field || type || where
  const clear = () => { setField(''); setType(''); setWhere('') }
  const countries = uniq(roles.map((r) => r.country))

  return (
    <>
      <div className="v-jf">
        <Pick label="Field" value={field} onChange={setField}><Options list={uniq(roles.map((r) => r.field))} /></Pick>
        <Pick label="Hours" value={type} onChange={setType}><Options list={TYPES.filter((h) => roles.some((r) => hasHours(r, h)))} /></Pick>
        <Pick label="Location" value={where} onChange={setWhere}>
          {roles.some((r) => r.setup === 'Remote') && <option value="Remote">Remote</option>}
          {countries.map((c) => (
            <optgroup key={c} label={c}>
              <option value={c}>All of {c}</option>
              {uniq(roles.filter((r) => r.country === c).map((r) => r.province)).map((x) => <option key={x} value={`${c}/${x}`}>{x}</option>)}
            </optgroup>
          ))}
        </Pick>
        <p aria-live="polite">
          {shown.length} {shown.length === 1 ? 'role' : 'roles'}
          {any && <button type="button" onClick={clear}>Clear</button>}
        </p>
      </div>
      {shown.length > 0 ? (
        <ul className="v-join">
          {shown.map((r) => (
            <li key={r.id}>
              <Link href={`/careers/${r.id.toLowerCase()}`}>
                <b>{r.title}</b>
                <span className="mt">{r.place} · {r.setup} · <span className="nb">{r.type}</span></span>
                <span className="mt">{r.pay} · <span className="nb">{r.id}</span></span>
                <i aria-hidden="true">→</i>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="v-jnone">Nothing open with those filters. <button type="button" onClick={clear}>Show all roles</button></p>
      )}
    </>
  )
}

const Options = ({ list }: { list: readonly string[] }) => <>{list.map((o) => <option key={o} value={o}>{o}</option>)}</>

function Pick({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <select aria-label={label} value={value} className={value ? 'on' : undefined} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {children}
    </select>
  )
}
