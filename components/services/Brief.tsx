'use client'

import { createContext, Suspense, useContext, useState, type ReactNode } from 'react'
import LeadForm from '@/components/home/LeadForm'

/**
 * The visitor's brief on a service page. Ticking examples or choosing a
 * package fills it in, and the form further down sends it with the lead.
 */
type Brief = { picks: string[]; plan: string; toggle: (t: string) => void; setPlan: (p: string) => void }
const Ctx = createContext<Brief>({ picks: [], plan: '', toggle: () => {}, setPlan: () => {} })

export function BriefProvider({ children }: { children: ReactNode }) {
  const [picks, setPicks] = useState<string[]>([])
  const [plan, setPlan] = useState('')
  const toggle = (t: string) => setPicks((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]))
  return <Ctx.Provider value={{ picks, plan, toggle, setPlan }}>{children}</Ctx.Provider>
}

export function BriefPicker({ items }: { items: { title: string; text: string }[] }) {
  const { picks, toggle } = useContext(Ctx)
  return (
    <div className="v-pick">
      <div className="list">
        {items.map((d) => {
          const on = picks.includes(d.title)
          return (
            <button key={d.title} type="button" aria-pressed={on} onClick={() => toggle(d.title)}>
              <span className="t">{d.title}</span>
              <span className="ck" aria-hidden="true" />
              <span className="d"><span>{d.text}</span></span>
            </button>
          )
        })}
      </div>
      <a href="#start" className="btn btn-dark" data-dl-event="cta_click" data-dl-location="service_picker">
        {picks.length ? `Get a price for ${picks.length === 1 ? 'this' : `these ${picks.length}`}` : 'Not sure? Just ask'} <span aria-hidden="true">→</span>
      </a>
    </div>
  )
}

export function PlanLink({ plan, children }: { plan: string; children: ReactNode }) {
  const { setPlan } = useContext(Ctx)
  return (
    <a href="#start" className="cta tbtn" onClick={() => setPlan(plan)} data-dl-event="cta_click" data-dl-location="service_package">{children}</a>
  )
}

export function BriefForm({ service }: { service: string }) {
  const { picks, plan, toggle, setPlan } = useContext(Ctx)
  const note = [plan && `Package: ${plan}`, picks.length && `Interested in: ${picks.join(', ')}`].filter(Boolean).join('\n')
  return (
    <>
      {note && (
        <div className="v-brief" aria-live="polite">
          <span className="k">Your brief</span>
          {plan && <button type="button" onClick={() => setPlan('')} aria-label={`Remove ${plan}`}>{plan}<span aria-hidden="true">×</span></button>}
          {picks.map((p) => <button key={p} type="button" onClick={() => toggle(p)} aria-label={`Remove ${p}`}>{p}<span aria-hidden="true">×</span></button>)}
        </div>
      )}
      <Suspense fallback={null}>
        <LeadForm idPrefix="sv" formId="service-lead-form" formType="contact" location="service" service={service} contextNote={note || undefined} submitLabel="Get my fixed quote" />
      </Suspense>
    </>
  )
}
