'use client'

import { useState } from 'react'
import Link from 'next/link'

export type RoleCard = { id: string; title: string; field: string; type: string; setup: string; place: string; province: string; pay: string; summary: string }

const uniq = (a: string[]) => Array.from(new Set(a))

/** The open roles, with three filters that only offer what is actually open. */
export default function RoleList({ roles }: { roles: RoleCard[] }) {
  const [field, setField] = useState('')
  const [type, setType] = useState('')
  const [where, setWhere] = useState('')
  const shown = roles.filter(
    (r) => (!field || r.field === field) && (!type || r.type === type) && (!where || r.province === where || r.setup === where)
  )
  const any = field || type || where
  const clear = () => { setField(''); setType(''); setWhere('') }
  const places = [...(roles.some((r) => r.setup === 'Remote') ? ['Remote'] : []), ...uniq(roles.map((r) => r.province))]

  return (
    <>
      <div className="v-jf">
        <Pick label="Field" value={field} onChange={setField} options={uniq(roles.map((r) => r.field))} />
        <Pick label="Hours" value={type} onChange={setType} options={uniq(roles.map((r) => r.type))} />
        <Pick label="Location" value={where} onChange={setWhere} options={places} />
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

function Pick({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select aria-label={label} value={value} className={value ? 'on' : undefined} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}
