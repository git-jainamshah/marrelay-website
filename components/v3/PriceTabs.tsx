'use client'

/* eslint-disable @next/next/no-img-element */
import { useRef, useState, type ImgHTMLAttributes, type KeyboardEvent } from 'react'
import Link from 'next/link'
import type { PackageOverride } from '@/lib/pricing'
import { PlanLink } from '@/components/services/Brief'

export type PriceTab = {
  key: string; name: string; tint: string; plans: PackageOverride[]
  img: ImgHTMLAttributes<HTMLImageElement> & { 'data-slot'?: string }
  /** Lead-form value and page of a single service; absent for "any project". */
  service?: string; url?: string
}

/**
 * Every package on the site in one panel: pick a service, see its three
 * prices. All panels are in the HTML, so search engines read every price.
 */
export default function PriceTabs({ tabs }: { tabs: PriceTab[] }) {
  const [on, setOn] = useState(tabs[0].key)
  const list = useRef<HTMLDivElement>(null)

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const i = (tabs.findIndex((t) => t.key === on) + step + tabs.length) % tabs.length
    setOn(tabs[i].key)
    list.current?.querySelectorAll('button')[i]?.focus()
  }

  return (
    <div className="v-pt">
      <div className="tabs" role="tablist" aria-label="Prices by service" ref={list} onKeyDown={onKey}>
        {tabs.map((t) => (
          <button
            key={t.key} type="button" role="tab" id={`pt-${t.key}`} aria-controls={`pp-${t.key}`}
            aria-selected={on === t.key} tabIndex={on === t.key ? 0 : -1}
            onClick={(e) => { setOn(t.key); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) }}
          >{t.name}</button>
        ))}
      </div>
      {tabs.map((t, n) => (
        <div key={t.key} className="panel" role="tabpanel" id={`pp-${t.key}`} aria-labelledby={`pt-${t.key}`} hidden={on !== t.key} style={{ background: t.tint }}>
          <div className="ph"><img {...t.img} alt="" loading={n ? 'lazy' : 'eager'} decoding="async" /></div>
          <div className="rows">
            {t.plans.map((p) => (
              <div key={p.idx} className="row">
                <div className="a">
                  <h2>{p.name}</h2>
                  {p.description && <p>{p.description}</p>}
                  {!!p.items?.length && (
                    <details>
                      <summary>Examples of work</summary>
                      <ul>{p.items.map((it) => <li key={it}>{it}</li>)}</ul>
                    </details>
                  )}
                </div>
                <div className="b">
                  <div className="pr"><b>{p.price}</b>{p.priceNote && <small>{p.priceNote}</small>}</div>
                  {p.billing && <span className="bl">{p.billing}</span>}
                  <PlanLink plan={t.service ? `${t.name}: ${p.name}` : p.name} service={t.service} className="go" location="pricing_package">
                    Choose <span className="sr">{p.name}</span><span aria-hidden="true">→</span>
                  </PlanLink>
                </div>
              </div>
            ))}
            <p className="note">Prices in CAD.{t.url && <> <Link href={t.url}>More about {t.name}</Link></>}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
