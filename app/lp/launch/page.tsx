/* eslint-disable @next/next/no-img-element */
import HeroMotion from '@/components/v3/HeroMotion'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { rimg } from '@/lib/img'
import { getSlots } from '@/lib/media-slots-server'
import { getPackageOverrides } from '@/lib/pricing'
import { SERVICES_V3 } from '@/lib/v3-content'
import { OFFER, offerRow, type OfferRow } from '@/lib/launch-offer'
import LeadForm from '@/components/home/LeadForm'
import Faq from '@/components/v3/Faq'

export const metadata: Metadata = {
  title: '30% off your first project',
  description:
    'A flat 30% off your first project with Marrelay. Web, data and analytics, social, SEO and ads, engineering and CAD. One fixed price agreed before we start. Toronto, working across Canada and the US.',
  alternates: { canonical: '/lp/launch' },
  openGraph: {
    title: '30% off your first project | Marrelay',
    description: 'A flat 30% off your first project, across every service. One fixed price, agreed before we start.',
    url: '/lp/launch',
    images: [{ url: '/assets/marrelay-header.png', width: 1200, height: 630, alt: 'Marrelay 30% offer' }],
  },
  // Paid-social landing. Kept out of the index so it does not compete with core pages.
  robots: { index: false, follow: true },
}

/** The three things a stranger needs before they will type their phone number. */
const PROOF = [
  'One fixed price, agreed in writing before any work starts',
  'A working demo every Friday, not a status report',
  'You own the code, the files and every account at the end',
]

const STEPS = [
  { t: 'Send the form', d: 'It takes about a minute.' },
  { t: 'A free 30-minute call', d: 'We reply within one business day.' },
  { t: 'A fixed quote, 30% off', d: 'Scope, timeline and price on one page. Then you decide.' },
]

const FAQS = [
  {
    q: `What is the catch with ${OFFER.percent}% off?`,
    a: 'None that we hide. The first project is how you decide whether to call us again, so we would rather put the money there than into ads. Nothing about the project gets smaller to pay for it: the scope, the timeline and the price are agreed in writing before you pay anything, and the 30% comes off the total you are quoted rather than off a number we quietly raised first.',
  },
  {
    q: 'Does it apply to any service, and is it hourly?',
    a: 'Any service: web, data and analytics, social, SEO and ads, engineering and CAD. It covers your very first project only. If you start with a website and add social later, the website is your first project and social is a new one at our regular price. Nothing here is hourly. You get one number for the whole project before we start, and that is the number you pay.',
  },
  {
    q: 'What do I actually own at the end?',
    a: 'Everything. The code, the design files, the analytics properties and the ad accounts, all in your name. There is no licence to renew and nothing that stops working if you leave.',
  },
  {
    q: 'Where are you, and who does the work?',
    a: 'We are in Toronto and work remotely across Canada and the US. You deal with the same small team from your first email through to handover, so you are never passed from a salesperson to a stranger once the quote is signed.',
  },
]

export default async function LaunchPage() {
  const [slots, ...svcPkgs] = await Promise.all([
    getSlots(),
    ...SERVICES_V3.map((s) => getPackageOverrides(s.pricingKey)),
  ])

  // Every figure below is worked out from the live pricing table, so the page
  // can never quote a saving that disagrees with the pricing pages.
  const rows = SERVICES_V3
    .map((s, i) => offerRow(s.key, s.full, s.url, svcPkgs[i]))
    .filter((r): r is OfferRow => r !== null)

  return (
    <>
      {/* HERO - the offer and the form share the first screen */}
      <section className="v-ct v-lp" id="top">
        <div className="sky">
          <img {...rimg(slots['lp-launch-photo'])} data-slot="lp-launch-photo" alt="" fetchPriority="high" decoding="async" />
        </div>
        <HeroMotion />
        <div className="v-wrap grid">
          <div className="top">
            <h1 data-reveal="focus">Get {OFFER.percent}% off your first project.</h1>
            <p data-reveal data-delay="1">Limited-time offer. One fixed price, agreed before we start.</p>
          </div>
          <div className="fm" data-reveal data-delay="1">
            <Suspense fallback={null}>
              <LeadForm
                idPrefix="lp"
                formId="launch-offer-form"
                formType={OFFER.formType}
                location="lp-launch"
                heading={<>Claim your {OFFER.percent}%</>}
                blurb="Takes a minute. Nothing is owed until you accept a quote."
                submitLabel={`Claim my ${OFFER.percent}%`}
                contextNote={`[${OFFER.percent}% offer] Submitted from the launch offer page.`}
              />
            </Suspense>
          </div>
          <ul className="after" data-reveal>
            {PROOF.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      </section>

      {/* WHAT IT SAVES - every number computed from the live pricing table */}
      <section id="saving" className="v-wrap v-sec lp-sec">
        <div className="lp-lead" data-reveal>
          <h2 className="v-h2">What the {OFFER.percent}% actually saves you.</h2>
          <p className="v-body">
            Our starting packages with the discount applied. Bigger projects get the same {OFFER.percent}% off.
          </p>
        </div>

        <div className="lp-rates" data-reveal>
          <div className="lp-rate-head" aria-hidden="true">
            <span>Service</span><span>Starting package</span><span>Regular</span><span>With {OFFER.percent}% off</span><span>You keep</span>
          </div>
          {rows.map((r) => (
            <Link key={r.key} href={r.href} className="lp-rate">
              <span className="sv">{r.service}</span>
              <span className="pk">{r.pkg}{r.note && <i> · {r.note}</i>}</span>
              <span className="was"><s>{r.regular}</s></span>
              <span className="now">{r.discounted}</span>
              <span className="save">{r.saving}<i aria-hidden="true">→</i></span>
            </Link>
          ))}
        </div>
        <p className="lp-rates-note">
          Prices in Canadian dollars, before tax. Limited-time offer: the discount comes off the after-tax total of your very first project only.
        </p>
      </section>

      {/* HOW IT WORKS */}
      <section className="v-wrap v-sec lp-sec">
        <div className="lp-lead" data-reveal>
          <h2 className="v-h2">From form to fixed quote.</h2>
        </div>
        <ol className="v-four tint three" data-reveal>
          {STEPS.map((st) => (
            <li key={st.t}><span className="t">{st.t}</span><span className="d">{st.d}</span></li>
          ))}
        </ol>
        <p className="v-aside" data-reveal><Link href="#top">Back to the form</Link></p>
      </section>

      {/* FAQ */}
      <section className="v-wrap v-sec v-sec-b lp-sec">
        <div className="lp-lead" data-reveal>
          <h2 className="v-h2">Before you ask.</h2>
        </div>
        <Faq items={FAQS} />
      </section>
    </>
  )
}
