'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import PageHeader from '@/components/admin/PageHeader'
import SaveBar from '@/components/admin/SaveBar'
import { HistoryButton } from '@/components/admin/HistoryDrawer'
import { loadSetting, saveSetting } from '@/lib/admin/client'
import { MediaField } from '@/components/admin/MediaPicker'
import { LEGAL_EMAIL } from '@/lib/legal'

type Company = {
  name: string; tagline: string; addressLine1: string; addressLine2: string
  email: string; legalEmail: string; phone: string; logoFull: string; logoIcon: string
}
type Txt = Exclude<keyof Company, 'logoFull' | 'logoIcon'>

export default function CompanyPage() {
  const [c, setC] = useState<Company | null>(null)
  const [saved, setSaved] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const take = (v: Company) => { const full = { ...v, legalEmail: v.legalEmail || LEGAL_EMAIL }; setC(full); setSaved(JSON.stringify(full)) }

  useEffect(() => { loadSetting<Company>('company').then((v) => (v ? take(v) : setFailed(true))).catch(() => setFailed(true)) }, [])

  if (!c) return <p className="ad-mut" style={{ fontSize: 14 }}>{failed ? 'The profile could not be loaded. Refresh to try again.' : 'Loading…'}</p>
  const dirty = JSON.stringify(c) !== saved
  async function save() {
    setBusy(true)
    if (await saveSetting('company', c)) setSaved(JSON.stringify(c))
    setBusy(false)
  }
  const field = (k: Txt, label: string, where: string, type = 'text', placeholder = '') => (
    <div className="fl">
      <label className="ad-label" htmlFor={`c-${k}`}>{label}</label>
      <input id={`c-${k}`} type={type} className="ad-input" value={c[k] ?? ''} placeholder={placeholder} aria-describedby={`c-${k}-w`} onChange={(e) => setC({ ...c, [k]: e.target.value })} />
      <small id={`c-${k}-w`}>{where}</small>
    </div>
  )
  const group = (title: string, children: ReactNode) => <section><h2>{title}</h2><div className="fs">{children}</div></section>
  const place = [c.addressLine1, c.addressLine2].filter(Boolean).join(', ')

  return (
    <div className="ad-page ad-co">
      <PageHeader title="Company profile" description="Change it once here and it changes across the whole site."
        actions={<HistoryButton settingKey="company" onRestored={take} />} />
      <div className="cols">
        <div>
          {group('Name', <>
            {field('name', 'Company name', 'Footer, invoices and Google')}
            {field('tagline', 'Tagline', 'Next to the logo, at the top of every page')}
          </>)}
          {group('How people reach you', <>
            {field('email', 'Main email', 'Contact page, footer, careers and invoices', 'email')}
            {field('legalEmail', 'Legal and privacy email', 'Legal pages and data deletion requests', 'email')}
            {field('phone', 'Phone', 'Contact page and footer. Leave empty to hide it.', 'tel', '+1 (___) ___-____')}
          </>)}
          {group('Where you are', <>
            {field('addressLine1', 'City or street', 'Contact page, footer and invoices')}
            {field('addressLine2', 'Country', 'Shown after the city')}
          </>)}
          {group('Logos', <>
            <MediaField label="Symbol, square" value={c.logoIcon} onChange={(p) => setC({ ...c, logoIcon: p })} hint="Top menu and footer." />
            <MediaField label="Full logo, wide" value={c.logoFull} onChange={(p) => setC({ ...c, logoFull: p })} hint="Google's company details." />
          </>)}
        </div>
        <aside aria-label="Preview">
          <span className="ad-soft">Preview</span>
          <div className="shown">
            <div className="top"><img src={c.logoIcon || '/assets/marrelay-mark.png'} alt="" /><b>{c.name || 'Your name'}</b><small>{c.tagline}</small></div>
            <p className="big">{c.email}</p>
            <p>{c.phone}{c.phone && <br />}{place}</p>
            <p className="end">Legal and privacy: {c.legalEmail}</p>
          </div>
          <p className="ad-mut">Social links are in <Link href="/admin/socials">Social & Instagram</Link>.</p>
        </aside>
      </div>
      <SaveBar dirty={dirty} busy={busy} onSave={save} onDiscard={() => setC(JSON.parse(saved))} label="Save profile" />
    </div>
  )
}
