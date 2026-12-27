import { Metadata } from 'next'
import { SITE_URL } from '@/lib/env'
import { getPackageOverrides } from '@/lib/pricing'
import { SERVICES_V3 } from '@/lib/v3-content'
import Faq from '@/components/v3/Faq'
import PriceTabs, { type PriceTab } from '@/components/v3/PriceTabs'
import { BriefForm, BriefProvider } from '@/components/services/Brief'
import { getSlots } from '@/lib/media-slots-server'
import { rimg } from '@/lib/img'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Website, SEO & Analytics Pricing in CAD',
  description:
    'Fixed-price packages for web development, data and analytics, social, SEO and ads, and engineering. A 1-page proposal in 3 working days.',
  alternates: { canonical: '/pricing' },
  openGraph: {
    images: OG_IMAGES,
    title: 'Website, SEO & Analytics Pricing in CAD | Marrelay',
    description:
      'Fixed-price packages for web development, data & analytics, social, SEO & ads, and engineering. No sales calls required.',
    url: '/pricing',
  },
}

/**
 * The one and only pricing page.
 *
 * This used to be duplicated: a styled section at /#pricing on the homepage and
 * an older, differently-designed page here. Both are now this single URL, so
 * every internal link, the sitemap and search engines point at one destination.
 */

const FAQS = [
  {
    q: 'Can I customise a package?',
    a: 'Yes. Every package is a starting point, not a box. Tell us what the project actually needs and we will scope it and send a fixed price for that scope.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'Major credit cards and bank transfers. Larger projects are split into milestone payments so you are never paying far ahead of delivered work.',
  },
  {
    q: 'Do you offer ongoing support?',
    a: 'Every package includes a post-launch support window. After that, monthly maintenance and retainer plans are available if you want us to stay on.',
  },
  {
    q: 'How long do projects typically take?',
    a: 'Landing-page sprints run 14 days. Most full sites go live in 4 to 6 weeks. You get a dated timeline with your quote before any money changes hands.',
  },
]

export default async function PricingPage() {
  // Admin-managed packages: the "home" set is the three main plans,
  // each service page's set feeds the by-service list.
  const [slots, plans, ...svc] = await Promise.all([
    getSlots(),
    getPackageOverrides('home'),
    ...SERVICES_V3.map((x) => getPackageOverrides(x.pricingKey)),
  ])

  // FAQPage structured data - lets the questions appear directly in search results.
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Pricing', item: `${SITE_URL}/pricing` },
    ],
  }

  const tabs: PriceTab[] = [
    { key: 'any', name: 'Any project', tint: '#F1F1F1', img: { ...rimg(slots['pricing-photo'], '(max-width: 760px) 100vw, 36vw'), 'data-slot': 'pricing-photo' }, plans },
    ...SERVICES_V3.map((x, i) => ({
      key: x.key, name: x.short, service: x.param, url: x.url, tint: x.tint,
      img: { ...rimg(slots[x.posterSlot], '(max-width: 760px) 100vw, 36vw'), 'data-slot': x.posterSlot }, plans: svc[i],
    })),
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <BriefProvider>
        <section className="v-wrap v-top v-pr-head">
          <h1 data-reveal>One price, agreed first.</h1>
          <p data-reveal data-delay="1">Pick a starting point, or ask us to quote your own.</p>
        </section>

        <section className="v-wrap" id="pricing">
          <PriceTabs tabs={tabs} />
        </section>

        <section className="v-wrap v-sec">
          <div className="v-facts" style={{ ['--tint' as string]: '#E3E4EA' }} data-reveal>
            <div><b>One page</b><span>is the whole quote</span></div>
            <div><b>No hourly bill</b><span>the price stays as agreed</span></div>
            <div><b>Paid in steps</b><span>on larger projects</span></div>
          </div>
        </section>

        <section id="start" className="v-wrap v-sec">
          <div className="v-start" data-reveal>
            <div className="l">
              <h2 className="v-h2">Get your price.</h2>
              <p>Chosen a package, or need something else? Tell us, and get a fixed quote on one page.</p>
            </div>
            <div className="r"><BriefForm name="pricing" /></div>
          </div>
        </section>
      </BriefProvider>

      <section className="v-wrap v-sec v-sec-b">
        <div className="v-split">
          <div className="l" data-reveal><h2 className="v-h2">Before you ask.</h2></div>
          <div className="r" data-reveal><Faq items={FAQS} /></div>
        </div>
      </section>
    </>
  )
}
