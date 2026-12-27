/* eslint-disable @next/next/no-img-element */
import HeroMotion from '@/components/v3/HeroMotion'
import { ReactNode } from 'react'
import Link from 'next/link'
import { rimg } from '@/lib/img'
import AccentSetter from '@/components/AccentSetter'
import ViewItem from '@/analytics/ViewItem'
import ViewItemList from '@/analytics/ViewItemList'
import type { FaqItem } from './FaqList'
import Faq from '@/components/v3/Faq'
import { getSlots } from '@/lib/media-slots-server'
import { SERVICES_V3, serviceByParam, startingPrice } from '@/lib/v3-content'
import ToolsRow from '@/components/v3/ToolsRow'
import StudioReels from '@/components/v3/StudioReels'
import { getInstagram } from '@/lib/instagram'
import { BriefProvider, BriefPicker, BriefForm, PlanLink } from './Brief'

export interface Deliverable {
  icon: ReactNode
  title: ReactNode
  text: string
  tags: string[]
}

export interface FlowStep {
  title: ReactNode
  text: string
  time: string
}

export interface PriceCard {
  variant: 'c-starter' | 'c-growth' | 'c-scale'
  featured?: boolean
  tag?: string
  name: string
  h3: ReactNode
  desc: string
  price: string
  priceNote: string
  billing: string
  items: string[]
  ctaLabel: string
}

export interface ServiceData {
  accentClass: string
  contactQuery: string
  crumb: string
  tagNo: string
  tagLabel: string
  h1: ReactNode
  lede: ReactNode
  miniStats: { v: ReactNode; k: string }[]
  stage: ReactNode
  includedIntro: string
  deliverables: Deliverable[]
  flowTitle: ReactNode
  flowIntro: string
  flow: FlowStep[]
  workIntro?: string
  caseStudy?: {
    placeholder: string
    tagline: ReactNode
    h3: ReactNode
    text: string
    metrics: { v: ReactNode; k: string }[]
    author: { av: string; name: string; role: string }
  }
  /** plain-text FAQ answers reused for FAQPage JSON-LD */
  faqPlain?: { q: string; a: string }[]
  pricingTitle: ReactNode
  pricingIntro: string
  cards: PriceCard[]
  faqKicker: string
  faqTitle: ReactNode
  faqs: FaqItem[]
  ctaH2: ReactNode
  ctaText: string
  signoff: string
}

const SERVICE_SLUG: Record<string, string> = {
  web: 'web-development', data: 'data-analytics', social: 'social', seo: 'seo-ads', engineering: 'engineering',
}
const SITE = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://www.marrelay.com'

export default async function ServicePage({ data }: { data: ServiceData }) {
  const slug = SERVICE_SLUG[data.contactQuery] || data.contactQuery
  const v3 = serviceByParam(data.contactQuery) ?? SERVICES_V3[0]
  const [slots, ig] = await Promise.all([getSlots(), data.contactQuery === 'social' ? getInstagram() : null])
  const from = startingPrice(data.cards)
  const unit = from.unit || (v3.key === 'eng' ? 'per drawing' : '')
  const poster = slots[v3.posterSlot]

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    // Only what the page shows
    mainEntity: data.faqs.slice(0, 5).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  const amounts = data.cards.map((c) => Number(c.price.replace(/[^0-9.]/g, ''))).filter((n) => n > 0)
  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${SITE}/services/${slug}#service`,
    name: v3.full,
    description: v3.intro,
    url: `${SITE}/services/${slug}`,
    provider: { '@id': `${SITE}/#organization` },
    areaServed: ['Canada', 'United States'].map((name) => ({ '@type': 'Country', name })),
    ...(amounts.length ? { offers: { '@type': 'AggregateOffer', priceCurrency: 'CAD', lowPrice: Math.min(...amounts), highPrice: Math.max(...amounts), offerCount: amounts.length } } : {}),
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE}/services` },
      { '@type': 'ListItem', position: 3, name: data.crumb, item: `${SITE}/services/${slug}` },
    ],
  }

  return (
    <div style={{ ['--tint' as string]: v3.tint }}>
      <AccentSetter accentClass={data.accentClass} />
      <ViewItem serviceKey={data.contactQuery} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />

      {/* HERO */}
      <section className="v-phero svc-hero slim">
        <img {...rimg(poster)} data-slot={v3.posterSlot} alt="" fetchPriority="high" decoding="async" />
        <div className="scrim"></div>
        <HeroMotion />
        <div className="v-wrap inner">
          <h1 data-reveal="focus">{v3.h1}</h1>
          <div className="foot" data-reveal data-delay="2">
            <p>{v3.intro}</p>
            <div className="ctas">
              <a href="#start" className="btn btn-light">Get a fixed quote <span aria-hidden="true">→</span></a>
              {from.price && <a href="#pricing" className="v-link">From {from.price}{unit && ` ${unit}`}</a>}
            </div>
          </div>
        </div>
      </section>

      {/* THE OTHER FOUR: a photograph, a name and one reason to look */}
      <ViewItemList listName="Other services" without={v3.key} />
      <nav className="v-wrap v-more" aria-label="Other services" data-list-name="Other services">
        {SERVICES_V3.filter((s) => s.key !== v3.key).map((s) => (
          <Link key={s.key} href={s.url} data-service-key={s.key} data-dl-event="cta_click" data-dl-location="service_rail">
            <span className="m"><img {...rimg(slots[s.posterSlot], '(max-width: 760px) 44vw, 140px')} data-slot={s.posterSlot} alt="" decoding="async" /></span>
            <span className="tx"><b>{s.full}</b><span>{s.hook}</span></span>
          </Link>
        ))}
      </nav>

      <BriefProvider>
        {/* WHAT DO YOU NEED: the examples of work double as the start of a brief */}
        <section className="v-wrap v-sec">
          <div className="v-duo">
            <div className="ph" data-reveal="wipe"><img {...rimg(slots[v3.detailSlot], '(max-width: 760px) 100vw, 45vw')} data-slot={v3.detailSlot} alt="" loading="lazy" decoding="async" /></div>
            <div data-reveal>
              <h2 className="v-h2">Tick what you need.</h2>
              <p className="v-body">We price it as one project.</p>
              <BriefPicker items={data.deliverables.map((d) => ({ title: String(d.title), text: d.text }))} />
            </div>
          </div>
        </section>

        {/* THREE FACTS */}
        <section className="v-wrap v-sec">
          <div className="v-facts" data-reveal>
            {v3.facts.map(([k, v]) => <div key={k}><b>{k}</b><span>{v}</span></div>)}
          </div>
          <ToolsRow tools={v3.tools} />
        </section>

        {ig && <StudioReels {...ig} />}

        {/* PACKAGES (admin-managed prices) */}
        <section className="v-wrap v-sec" id="pricing">
          <div className="v-head" data-reveal>
            <h2 className="v-h2">Ways to start.</h2>
            <p className="v-body">Fixed prices in CAD. Bigger or different? We quote it.</p>
          </div>
          <div className="v-tiers slim">
            {data.cards.map((c, i) => (
              <div key={i} className={`v-tier${c.featured ? ' feat' : ''}`} data-reveal data-delay={String(i + 1)}>
                <div className="top">
                  <span className="nm">{c.name}</span>
                  {c.billing && <span className="bl">{c.billing}</span>}
                </div>
                <div className="pr"><b>{c.price}</b>{c.priceNote && <small>{c.priceNote}</small>}</div>
                <span className="ds">{c.desc}</span>
                <details>
                  <summary>Examples of work</summary>
                  <ul>{c.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </details>
                <PlanLink plan={c.name}>{c.ctaLabel.replace(/\s*→\s*$/, '')} →</PlanLink>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="v-wrap v-sec">
          <div className="v-head" data-reveal>
            <h2 className="v-h2">{data.flowTitle}</h2>
          </div>
          <ol className="v-four brief" data-reveal>
            {data.flow.map((f, i) => (
              <li key={i}>
                <span className="t">{f.title}</span>
                <span className="d">{f.text}</span>
                <span className="w">{f.time.charAt(0) + f.time.slice(1).toLowerCase()}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* LEAD FORM: the service is already known, so it is not asked again */}
        <section id="start" className="v-wrap v-sec">
          <div className="v-start tint" data-reveal>
            <div className="l">
              <h2 className="v-h2">Get your price.</h2>
              <p>A reply within one business day, then a fixed quote on one page.</p>
            </div>
            <div className="r"><BriefForm service={data.contactQuery} /></div>
          </div>
        </section>
      </BriefProvider>

      {/* QUESTIONS */}
      <section className="v-wrap v-sec v-sec-b">
        <div className="v-split">
          <div className="l" data-reveal>
            <h2 className="v-h2">Asked often.</h2>
          </div>
          <div className="r" data-reveal>
            <Faq items={[...v3.rows.filter(([k]) => k === 'Usually included').map(([, a]) => ({ q: 'What is usually included?', a })), ...data.faqs.slice(0, 5)]} />
          </div>
        </div>
      </section>
    </div>
  )
}
