'use client'

import { useEffect, useMemo, useState } from 'react'
import SelectField from '@/components/forms/SelectField'
import { COUNTRIES_SORTED } from '@/lib/form-validate'

export type Place = { country: string; region: string; city: string }
type Geo = { states: [string, string[]][]; cities?: string[] }

const OTHER = '__other'
const asked = new Map<string, Promise<Geo>>()
const load = (code: string) => {
  if (!asked.has(code)) {
    asked.set(code, fetch(`/geo/${code}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }).catch(() => { asked.delete(code); return { states: [] } }))
  }
  return asked.get(code)!
}
const opts = (a: string[]) => a.map((x) => ({ value: x, label: x }))

/** What still needs an answer. Small countries have no regions, so theirs is never asked for. */
export const placeGaps = (p: Place, hasRegions: boolean) => ({ country: !p.country, region: hasRegions && !p.region, city: p.city.trim().length < 2 })

/**
 * Country, then province or state, then city. Each list is fetched only once its parent is picked.
 * A city that is not on the list, or a list that fails to load, falls back to typing.
 */
export default function LocationFields({ value, onChange, onRegions, tried }: {
  value: Place
  onChange: (p: Place) => void
  onRegions: (has: boolean) => void
  tried: boolean
}) {
  const [geo, setGeo] = useState<Geo | null>(null)
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    setGeo(null)
    if (!value.country) return
    let on = true
    load(value.country).then((g) => { if (on) { setGeo(g); onRegions(g.states.length > 0) } })
    return () => { on = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.country])

  const countries = useMemo(() => COUNTRIES_SORTED.map((c) => ({ value: c.code, label: c.name })), [])
  const regions = useMemo(() => opts(geo?.states.map((s) => s[0]) ?? []), [geo])
  const cities = useMemo(() => geo?.states.find((s) => s[0] === value.region)?.[1] ?? geo?.cities ?? [], [geo, value.region])
  const hasRegions = regions.length > 0
  const ready = !!geo && (!hasRegions || !!value.region)
  const text = typing || (ready && !cities.length)
  const bad = placeGaps(value, hasRegions)
  const cls = (b: boolean) => `field${tried && b ? ' invalid' : ''}`

  return (
    <div className="form-row three">
      <div className={cls(bad.country)}>
        <label htmlFor="w-country">Country <span className="req">*</span></label>
        <SelectField id="w-country" name="country" value={value.country} options={countries} placeholder="Choose a country" ariaLabel="Country"
          onChange={(country) => { setTyping(false); onChange({ country, region: '', city: '' }) }} />
        <span className="err">Please choose a country.</span>
      </div>
      <div className={cls(bad.region)}>
        <label htmlFor="w-region">State or province {(hasRegions || !geo) && <span className="req">*</span>}</label>
        <SelectField id="w-region" name="region" value={value.region} options={regions} disabled={!hasRegions} ariaLabel="State or province"
          placeholder={!value.country ? 'Country first' : !geo ? 'Loading…' : hasRegions ? 'Choose one' : 'Not needed'}
          onChange={(region) => { setTyping(false); onChange({ ...value, region, city: '' }) }} />
        <span className="err">Please choose a state or province.</span>
      </div>
      <div className={cls(bad.city)}>
        <label htmlFor="w-city">City <span className="req">*</span></label>
        {text ? (
          <input type="text" id="w-city" name="city" autoFocus={typing} placeholder="Type your city" maxLength={80} value={value.city} onChange={(e) => onChange({ ...value, city: e.target.value })} />
        ) : (
          <SelectField id="w-city" name="city" value={value.city} disabled={!ready} ariaLabel="City"
            options={[...opts(cities), { value: OTHER, label: 'Not listed? Type it' }]}
            placeholder={!value.country ? 'Country first' : ready ? 'Choose a city' : 'State or province first'}
            onChange={(city) => (city === OTHER ? (setTyping(true), onChange({ ...value, city: '' })) : onChange({ ...value, city }))} />
        )}
        <span className="err">Please tell us your city.</span>
      </div>
    </div>
  )
}
