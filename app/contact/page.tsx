import HeroMotion from '@/components/v3/HeroMotion'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import ContactLeadForm from '@/components/ContactLeadForm'
import SocialIcons, { hasMark } from '@/components/v3/SocialIcons'
import SkyVideo from '@/components/v3/SkyVideo'
import { getSlots } from '@/lib/media-slots-server'
import { getCompany, getEnabledSocials } from '@/lib/site-config'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Contact Our Toronto Studio',
  description:
    'Tell us about your website, data, marketing or CAD project. We reply within one business day, then send a fixed price on one page.',
  alternates: { canonical: '/contact' },
  openGraph: { url: '/contact', images: OG_IMAGES },
}

const NEXT = [
  { n: '01', t: 'We reply', b: 'Within one business day, with a few times that work.' },
  { n: '02', t: 'A 30-minute call', b: 'We learn the goal and tell you honestly if we’re a fit.' },
  { n: '03', t: 'A one-page proposal', b: 'Scope, fixed price and timeline within three working days.' },
]

export default async function ContactPage() {
  const [company, enabledSocials, slots] = await Promise.all([getCompany(), getEnabledSocials(), getSlots()])
  const email = company.email || 'hello@marrelay.com'
  const where = [company.addressLine1, company.addressLine2].filter(Boolean).join(', ') || 'Toronto, Canada'
  return (
    <section className="v-ct" id="form">
      <div className="sky"><SkyVideo src={slots['contact-sky-video']} poster={slots['contact-sky-photo']} slot="contact-sky" /></div>
      <HeroMotion />
      <div className="v-wrap grid">
        <div className="top">
          <h1 data-reveal="focus">Tell us what you&apos;re building.</h1>
          <p data-reveal data-delay="1">We reply within one business day.</p>
          <a href={`mailto:${email}`} className="v-link" data-reveal data-delay="2">{email}</a>
          <div data-reveal data-delay="3"><SocialIcons items={enabledSocials} /></div>
        </div>
        <div className="fm">
          <Suspense fallback={null}>
            <ContactLeadForm />
          </Suspense>
        </div>
        <div className="after" data-reveal>
          <h2>What happens next</h2>
          <ol>
            {NEXT.map((x) => <li key={x.n}><b>{x.t}</b><span>{x.b}</span></li>)}
          </ol>
          <div className="info">
            <span>{where}</span>
            {company.phone && <a href={`tel:${company.phone.replace(/[^+\d]/g, '')}`}>{company.phone}</a>}
            {enabledSocials.filter((s) => !hasMark(s.platform)).map((s) => (
              <a key={s.platform} href={s.href} target="_blank" rel="noopener noreferrer"
                data-social={s.platform.toLowerCase().replace(/[^a-z]/g, '')}>{s.platform} ↗</a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
