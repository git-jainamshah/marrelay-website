/* eslint-disable @next/next/no-img-element */
import HeroMotion from '@/components/v3/HeroMotion'
import type { Metadata } from 'next'
import Link from 'next/link'
import { getSlots } from '@/lib/media-slots-server'
import { rimg } from '@/lib/img'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'About Our Toronto Digital Studio',
  description:
    'Marrelay is a Toronto digital studio that quotes one fixed price for a project instead of billing by the hour. Here is why we started it.',
  alternates: { canonical: '/about' },
  openGraph: { url: '/about', images: OG_IMAGES },
}

const FAQ = [
  {
    q: 'What is Marrelay?',
    a: 'Marrelay is a Toronto digital studio. We design, build and grow websites and digital products for startups and small businesses across Canada and the US, for a price agreed before the work starts. We work remotely, with one small team on every project.',
  },
  {
    q: 'Why does Marrelay charge a fixed price instead of an hourly rate?',
    a: 'Because an hourly rate bills you for the overrun. Work scoped in hours tends to run past the hours, and the client absorbs the difference while nobody carries a cost for a loose estimate. A fixed price moves that risk to us, which is where we think it belongs. If you ask for something outside the agreed scope, we price it before we build it.',
  },
  {
    q: 'What does Marrelay do?',
    a: 'Web development, data and analytics, SEO and paid ads, social, and engineering and CAD drafting.',
  },
  {
    q: 'Where is Marrelay based?',
    a: 'Toronto, Canada. We work remotely and take on projects across Canada and the US, and further afield when the fit is right.',
  },
]

const PROMISES = [
  { slot: 'about-talk-photo', t: 'You talk to the people doing the work.', b: 'No account managers. If we are the wrong fit, we say so on the first call.' },
  { slot: 'about-yours-photo', t: 'Everything is yours at the end.', b: 'Code, files, accounts and keys, handed over when we finish.' },
  { slot: 'about-small-photo', t: 'We stay small.', b: 'Fewer projects at once, with senior attention on each one.' },
]

export default async function AboutPage() {
  const slots = await getSlots()
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* HERO */}
      <section className="v-phero svc-hero slim v-ab-hero">
        <img {...rimg(slots['about-hero-photo'])} data-slot="about-hero-photo" alt="" fetchPriority="high" decoding="async" />
        <div className="scrim"></div>
        <HeroMotion />
        <div className="v-wrap inner">
          <h1 data-reveal="focus">Putting a fixed price back on tech work.</h1>
          <div className="foot" data-reveal data-delay="2">
            <p>We are a small Toronto studio. You get one number, agreed before we start.</p>
            <div className="ctas">
              <Link href="/contact" className="btn btn-light">Book a free call <span aria-hidden="true">→</span></Link>
              <Link href="/pricing" className="v-link">See pricing</Link>
            </div>
          </div>
        </div>
      </section>

      {/* WHY: two lines that say it faster than a paragraph */}
      <section className="v-wrap v-sec">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">Hours climb. Our price does not.</h2>
        </div>
        <figure className="v-bill" data-reveal>
          <div className="plot" role="img" aria-label="Illustration: a bill by the hour starts low and climbs past the agreed price by launch. A Marrelay price stays level from kickoff to launch.">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path className="fill" d="M0 88H14V80H27V70H39V59H52V46H65V34H78V21H90V10H100V100H0Z" />
              <path className="hr" d="M0 88H14V80H27V70H39V59H52V46H65V34H78V21H90V10H100" />
              <path className="fx" d="M0 56H100" />
            </svg>
            <span className="lb a">Billed by the hour</span>
            <span className="lb b">Marrelay</span>
          </div>
          <figcaption><span>Kickoff</span><span>Launch</span></figcaption>
        </figure>
        <p className="v-bill-n" data-reveal>If the work takes longer than we thought, that is our problem, not yours.</p>
      </section>

      {/* THREE PROMISES */}
      <section className="v-wrap v-sec">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">What you can count on.</h2>
        </div>
        <ul className="v-prom">
          {PROMISES.map((p, i) => (
            <li key={p.slot} data-reveal data-delay={String(i + 1)}>
              <span className="m"><img {...rimg(slots[p.slot], '(max-width: 760px) 40vw, 33vw')} data-slot={p.slot} alt="" loading="lazy" decoding="async" /></span>
              <span className="tx"><b>{p.t}</b><span>{p.b}</span></span>
            </li>
          ))}
        </ul>
      </section>

      {/* STORY */}
      <section className="v-wrap v-sec">
        <div className="v-ab-story" data-reveal>
          <p className="big">
            We spent years building websites and watching the bill outgrow the estimate. In 2026 we started Marrelay to
            name a price and stand behind it.
          </p>
          <details className="v-qa">
            <summary>Read the full story</summary>
            <div>
              <p>
                We spent years building websites for other people, and then wiring up the analytics behind them. That
                second part meant we were usually the ones who could see what a project had really cost by the end.
              </p>
              <p>
                The pattern rarely changed. Work gets scoped in hours. The hours run out before the work is finished.
                The timeline moves, the invoices keep arriving, and the client quietly covers the difference. Nobody
                sets out to do that. It is just what happens when the clock is the product.
              </p>
              <p>
                We thought someone should go back to naming a price and standing behind it. So we started Marrelay with
                that one thing fixed, and built the rest of the studio around it.
              </p>
              <p>Fixed-price work used to be ordinary in this industry. We would like it to be ordinary again.</p>
            </div>
          </details>
        </div>
      </section>

      {/* QUESTIONS */}
      <section className="v-wrap v-sec v-sec-b">
        <div className="v-ab-faq">
          <h2 className="v-h2" data-reveal>Good to know.</h2>
          <div data-reveal>
            {FAQ.map((f) => (
              <details key={f.q} className="v-qa">
                <summary>{f.q}</summary>
                <div><p>{f.a}</p></div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
