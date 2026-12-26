/* eslint-disable @next/next/no-img-element */
import HeroMotion from '@/components/v3/HeroMotion'
import { ReactNode } from 'react'
import Link from 'next/link'
import { rimg } from '@/lib/img'
import AccentSetter from '@/components/AccentSetter'
import { SlotMedia } from '@/components/v3/Media'
import MediaCard from '@/components/v3/MediaCard'
import { CASES_V3, SERVICES_V3 } from '@/lib/v3-content'
import ToolsRow from '@/components/v3/ToolsRow'
import { SLOT_DEFS } from '@/lib/media-slots'

const slotDefault = (key: string) => SLOT_DEFS.find((s) => s.key === key)?.defaultPath ?? ''

export interface CaseStudyData {
  slug: string
  accentClass: string
  contactQuery: string
  category: string
  h1: ReactNode
  /** One line under the headline: the situation. */
  short: string
  summary: string
  challenge: string[]
  approach: { title: string; text: string; time: string }[]
  build: { title: string; text: string; tags?: string[] }[]
  outcomeText: string
  outcomeMetrics: { v: ReactNode; sup?: string; k: string }[]
  /** page-specific interactive demo */
  interactive?: ReactNode
  interactiveTitle?: ReactNode
  /** for SEO JSON-LD + meta */
  seoName: string
  seoDescription: string
}

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://www.marrelay.com'

export default function CaseStudyPage({ data, media, poster }: { data: CaseStudyData; media: string; poster?: string }) {
  const contactHref = `/contact?service=${data.contactQuery}`
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Case Studies', item: `${SITE}/case-studies` },
      { '@type': 'ListItem', position: 3, name: data.category, item: `${SITE}/projects/${data.slug}` },
    ],
  }
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: data.seoName,
    about: data.category,
    creator: { '@type': 'Organization', name: 'Marrelay' },
    description: data.seoDescription,
    keywords: `${data.category}, case study, ${data.contactQuery} agency`,
    // Honest signal: these are illustrative examples, not delivered client work.
    disambiguatingDescription: 'Illustrative example engagement created to show how Marrelay approaches this kind of work.',
  }

  const idx = Math.max(0, CASES_V3.findIndex((c) => c.url === `/projects/${data.slug}`))
  const svc = SERVICES_V3.find((x) => x.param === data.contactQuery)
  const heroPoster = poster || slotDefault(CASES_V3[idx].poster)
  const others = CASES_V3.filter((_, i) => i !== idx)

  return (
    <div style={{ ['--tint' as string]: svc?.tint }}>
      <AccentSetter accentClass={data.accentClass} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      {/* HERO */}
      <section className="v-phero svc-hero slim v-cs-hero">
        {heroPoster && <img {...rimg(heroPoster)} alt="" fetchPriority="high" decoding="async" />}
        <div className="scrim"></div>
        <HeroMotion />
        <div className="v-wrap inner">
          <h1 data-reveal="focus">{data.h1}</h1>
          <div className="foot" data-reveal data-delay="2">
            <p>{data.short}</p>
            <div className="ctas">
              <Link href={contactHref} className="btn btn-light">Start a project like this <span aria-hidden="true">→</span></Link>
              <Link href={svc?.url ?? '/services'} className="v-link">See the service</Link>
            </div>
          </div>
        </div>
      </section>

      {/* TRY IT: the working sketch comes first, the reading after */}
      {data.interactive && (
        <section className="v-wrap v-sec">
          <div className="v-head" data-reveal>
            <h2 className="v-h2">{data.interactiveTitle ?? 'Try it.'}</h2>
            <p className="v-body">An imagined project. The figures are made up.</p>
          </div>
          <div className="v-sketch" data-reveal>{data.interactive}</div>
        </section>
      )}

      {/* THE PROBLEM */}
      <section className="v-wrap v-sec">
        <div className="v-ab-story" data-reveal>
          <p className="big">{data.summary}</p>
          <details className="v-qa">
            <summary>Read the full scenario</summary>
            <div>
              {data.challenge.map((t, i) => <p key={i}>{t}</p>)}
              <p>{data.outcomeText}</p>
            </div>
          </details>
        </div>
      </section>

      {/* THE PLAN */}
      <section className="v-wrap v-sec">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">How we would do it.</h2>
        </div>
        <ol className="v-four brief" data-reveal>
          {data.approach.map((st) => (
            <li key={st.title}>
              <span className="t">{st.title}</span>
              <span className="d">{st.text}</span>
              <span className="w">{st.time.replace('-', ' to ')}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* THE AIM */}
      <section className="v-wrap v-sec">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">What we would aim for.</h2>
          <p className="v-body">A goal, not a promise or a past result.</p>
        </div>
        <div className="v-facts" data-reveal>
          {data.outcomeMetrics.map((o) => <div key={o.k}><b>{o.v}{o.sup}</b><span>{o.k}</span></div>)}
        </div>
      </section>

      {/* WHAT YOU GET */}
      <section className="v-wrap v-sec">
        <div className="v-ab-faq">
          <h2 className="v-h2" data-reveal>What you would get.</h2>
          <div data-reveal>
            {data.build.map((d) => (
              <details key={d.title} className="v-qa">
                <summary>{d.title}</summary>
                <div><p>{d.text}</p></div>
              </details>
            ))}
            <ToolsRow tools={svc?.tools ?? []} label="Tools" />
          </div>
        </div>
      </section>

      {/* THE OTHER TWO */}
      <section className="v-wrap v-sec v-sec-b">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">Two more examples.</h2>
          <Link href="/case-studies" className="v-link">See all →</Link>
        </div>
        <div className="v-cs two">
          {others.map((c) => (
            <MediaCard key={c.key} href={c.url} data-reveal>
              <div className="m"><SlotMedia src={slotDefault(c.poster)} /></div>
              <span className="tt">{c.title}</span>
              <span className="dd">{c.cat}</span>
            </MediaCard>
          ))}
        </div>
      </section>
    </div>
  )
}
