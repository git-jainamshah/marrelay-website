/* eslint-disable @next/next/no-img-element */
import { Suspense } from 'react'
import Link from 'next/link'
import { getSlots } from '@/lib/media-slots-server'
import { getPackageOverrides } from '@/lib/pricing'
import { SERVICES_V3, CASES_V3, PROCESS_V3, startingPrice } from '@/lib/v3-content'
import { SlotMedia } from '@/components/v3/Media'
import SkyVideo from '@/components/v3/SkyVideo'
import HeroMotion from '@/components/v3/HeroMotion'
import HeroSky from '@/components/v3/home/HeroSky'
import MediaCard from '@/components/v3/MediaCard'
import ServiceTiles, { ServiceTile } from '@/components/v3/home/ServiceTiles'
import StudioReels from '@/components/v3/StudioReels'
import SprintAd from '@/components/v3/home/SprintAd'
import JournalTeaser from '@/components/v3/home/JournalTeaser'
import LeadForm from '@/components/home/LeadForm'
import { rimg } from '@/lib/img'
import { getInstagram } from '@/lib/instagram'

const VALLEY = '/assets/scenes/clouds-valley.mp4'

/** One layout for every width: the same sections in the same order on phone, tablet and desktop. */
export default async function Home() {
  const [slots, homePkgs, ig, ...svcPkgs] = await Promise.all([
    getSlots(),
    getPackageOverrides('home'),
    getInstagram(),
    ...SERVICES_V3.map((s) => getPackageOverrides(s.pricingKey)),
  ])

  const services: ServiceTile[] = SERVICES_V3.map((s, i) => {
    const sp = startingPrice(svcPkgs[i])
    return { key: s.key, full: s.full, hook: s.hook, url: s.url, image: slots[s.posterSlot], price: sp.price, unit: sp.unit || (s.key === 'eng' ? 'per drawing' : '') }
  })
  const sprintPrice = homePkgs[0]?.price || '$2,400'

  return (
    <>
      {/* HERO */}
      <section className="v-phero v-hero v-valley" id="top">
        {process.env.VERCEL_ENV === 'production' ? (
          <div className="sky">
            <SkyVideo
              src={slots['home-sky-video']}
              small={slots['home-sky-video'] === VALLEY ? VALLEY.replace('.mp4', '-sm.mp4') : undefined}
              poster={slots['home-sky-photo']}
            />
          </div>
        ) : <HeroSky />}
        <div className="mist" aria-hidden="true"><i></i><i></i></div>
        <HeroMotion />
        <div className="v-wrap inner">
          <h1 data-reveal="focus">
            <span>Websites, data and</span>
            <span>marketing, for one</span>
            <span>fixed price.</span>
          </h1>
          <div className="foot" data-reveal data-delay="4">
            <p>Agreed before we start. A working demo every Friday.</p>
            <div className="ctas">
              <Link href="/#start" className="btn btn-dark">Book a free 30-minute call <span aria-hidden="true">→</span></Link>
              <Link href="/#work" className="v-link">See worked examples</Link>
            </div>
          </div>
        </div>
      </section>

      {/* STATEMENT */}
      <section className="v-wrap v-sec">
        <div className="v-intro">
          <p data-reveal>
            The person who answers your first email is the person who builds your project.
          </p>
          <div className="ph" data-reveal><img {...rimg(slots['home-intro-photo'], '(max-width: 760px) 100vw, 50vw')} alt="" loading="lazy" decoding="async" /></div>
        </div>
      </section>

      {/* SERVICES */}
      <section id="what" className="v-wrap v-sec">
        <div className="v-head" data-reveal>
          <h2 className="v-h2"><span>Five disciplines.</span><span>One small team.</span></h2>
          <Link href="/pricing" className="v-link">Compare pricing →</Link>
        </div>
        <ServiceTiles items={services} listName="Home services" />
      </section>

      {/* WORKED EXAMPLES */}
      <section id="work" className="v-wrap v-sec">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">How we would approach it.</h2>
          <Link href="/case-studies" className="v-link">All worked examples →</Link>
        </div>
        <div className="v-work-grid light">
          {CASES_V3.map((c, i) => (
            <MediaCard key={c.key} href={c.url} data-reveal data-delay={String(i + 1)}>
              <div className="m"><SlotMedia src={slots[c.poster]} sizes="(max-width: 680px) 100vw, 33vw" /></div>
              <span className="tt">{c.title}</span>
              <span className="dd">{c.cat}</span>
            </MediaCard>
          ))}
        </div>
      </section>

      {/* PROCESS */}
      <section id="how" className="v-wrap v-sec">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">Four steps. No surprises.</h2>
        </div>
        <ol className="v-four tint" data-reveal>
          {PROCESS_V3.map((st) => (
            <li key={st.n}>
              <span className="t">{st.title}</span>
              <span className="d">{st.body}</span>
              <span className="w">{st.when}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* LAUNCH SPRINT */}
      <SprintAd price={sprintPrice} image={slots['home-sprint-photo']} />

      {/* FROM THE STUDIO (live Instagram posts; our own photographs until connected) */}
      <StudioReels {...ig} />

      {/* JOURNAL */}
      <JournalTeaser slots={slots} />

      {/* START HERE (lead form: same component, ids and tracking as before) */}
      <section id="start" className="v-wrap v-sec v-sec-b">
        <div className="v-start" data-reveal>
          <div className="l">
            <h2 className="v-h2">Book a free <span className="v-nb">30-minute</span> call.</h2>
            <p>A reply within one business day, then a fixed quote on one page.</p>
            <Link href="/contact" className="v-link">Prefer the full brief? Contact page →</Link>
          </div>
          <div className="r">
            <Suspense fallback={null}>
              <LeadForm />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  )
}
