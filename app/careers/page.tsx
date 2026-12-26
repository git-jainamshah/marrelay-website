import type { Metadata } from 'next'
import SkyVideo from '@/components/v3/SkyVideo'
import HeroMotion from '@/components/v3/HeroMotion'
import { getSlots } from '@/lib/media-slots-server'
import { getCompany } from '@/lib/site-config'
import { FIELDS, ROLES } from '@/lib/careers'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Careers',
  description: 'Work with Marrelay, a small Toronto digital studio. See open roles, or introduce yourself and show us your work.',
  alternates: { canonical: '/careers' },
  openGraph: { url: '/careers', images: OG_IMAGES },
}

const HOW = [
  { t: 'You talk to the client.', b: 'The person doing the work answers the emails. There are no account managers in between.' },
  { t: 'Something to show every Friday.', b: 'A working demo, not a status report.' },
  { t: 'The scope is settled first.', b: 'Price and scope are agreed in writing before anyone starts.' },
]

/** An email with the subject and the four things we need already laid out. */
const introMail = (to: string, about: string) =>
  `mailto:${to}?subject=${encodeURIComponent(`Working with Marrelay: ${about}`)}&body=${encodeURIComponent(
    'Hi Marrelay,\n\nWhat I do:\n\nTwo or three pieces of work (links):\n\nMy part in each:\n\nWhere I am based:\n'
  )}`

export default async function CareersPage() {
  const [slots, company] = await Promise.all([getSlots(), getCompany()])
  const email = company.email || 'hello@marrelay.com'
  return (
    <>
      <section className="v-phero v-field">
        <div className="sky"><SkyVideo src={slots['careers-sky-video']} poster={slots['careers-sky-photo']} /></div>
        <HeroMotion />
        <div className="v-wrap inner">
          <h1 data-reveal="focus">Small studio. Room to do it well.</h1>
          <div className="foot" data-reveal data-delay="3">
            <p>We build websites, tracking, campaigns and drawings, for one fixed price.</p>
            <div className="ctas"><a href="#join" className="btn btn-light">Introduce yourself <span aria-hidden="true">↓</span></a></div>
          </div>
        </div>
      </section>

      <section className="v-wrap v-sec">
        <div className="v-head" data-reveal><h2 className="v-h2">How we work.</h2></div>
        <ol className="v-four tint three" data-reveal>
          {HOW.map((h) => <li key={h.t}><h3>{h.t}</h3><span className="d">{h.b}</span></li>)}
        </ol>
      </section>

      <section className="v-wrap v-sec v-sec-b" id="join">
        <div className="v-head" data-reveal>
          <h2 className="v-h2">{ROLES.length ? 'Open roles.' : 'What do you do?'}</h2>
          <span className="v-note">{ROLES.length ? 'Pick one to write to us about it.' : 'No open roles right now. Pick your field and say hello anyway.'}</span>
        </div>
        <ul className="v-join" data-reveal>
          {ROLES.length
            ? ROLES.map((r) => (
                <li key={r.title}><a href={introMail(email, r.title)} data-dl-event="careers_intro" data-dl-field={r.title}>
                  <b>{r.title}</b><span>{r.about}</span><small>{r.type}, {r.place}</small><i aria-hidden="true">→</i>
                </a></li>
              ))
            : FIELDS.map((f) => (
                <li key={f}><a href={introMail(email, f)} data-dl-event="careers_intro" data-dl-field={f}><b>{f}</b><i aria-hidden="true">→</i></a></li>
              ))}
        </ul>
        <p className="v-aside" data-reveal>
          Send two or three pieces of work and tell us your part in each. No cover letter. It opens an email to{' '}
          <a href={`mailto:${email}`}>{email}</a>.
        </p>
      </section>
    </>
  )
}
