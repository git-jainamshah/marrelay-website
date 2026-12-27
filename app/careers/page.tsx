import type { Metadata } from 'next'
import SkyVideo from '@/components/v3/SkyVideo'
import HeroMotion from '@/components/v3/HeroMotion'
import { getSlots } from '@/lib/media-slots-server'
import RoleList from '@/components/careers/RoleList'
import InterestForm from '@/components/careers/InterestForm'
import { FIELDS, TYPES, payShort } from '@/lib/careers'
import { getOpenRoles } from '@/lib/careers-store'
import { getCompany } from '@/lib/site-config'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Careers & Open Roles',
  description: 'Work with Marrelay, a small Toronto digital studio. See open roles, or introduce yourself and show us your work.',
  alternates: { canonical: '/careers' },
  openGraph: { url: '/careers', images: OG_IMAGES },
}

const HOW = [
  { t: 'You talk to the client.', b: 'The person doing the work answers the emails. There are no account managers in between.' },
  { t: 'Something to show every Friday.', b: 'A working demo, not a status report.' },
  { t: 'The scope is settled first.', b: 'Price and scope are agreed in writing before anyone starts.' },
]

export const revalidate = 60

export default async function CareersPage() {
  const [slots, open, company] = await Promise.all([getSlots(), getOpenRoles(), getCompany()])
  const roles = open.map((r) => ({
    id: r.id, title: r.title, field: r.field, type: r.type, setup: r.setup, province: r.province, country: r.country,
    city: r.city, pay: payShort(r), posted: r.posted, deadline: r.deadline,
  }))
  return (
    <>
      <section className="v-phero v-field">
        <div className="sky"><SkyVideo src={slots['careers-sky-video']} poster={slots['careers-sky-photo']} slot="careers-sky" /></div>
        <HeroMotion />
        <div className="v-wrap inner">
          <h1 data-reveal="focus">Small studio. Room to do it well.</h1>
          <div className="foot" data-reveal data-delay="3">
            <p>We build websites, tracking, campaigns and drawings, for one fixed price.</p>
            <div className="ctas"><a href={roles.length ? '#roles' : '#join'} className="btn btn-light">{roles.length ? 'See open roles' : 'Introduce yourself'} <span aria-hidden="true">↓</span></a></div>
          </div>
        </div>
      </section>

      {roles.length > 0 && (
        <section className="v-wrap v-sec" id="roles">
          <div className="v-head" data-reveal><h2 className="v-h2">Open roles.</h2></div>
          <RoleList roles={roles} />
        </section>
      )}

      <section className="v-wrap v-sec">
        <div className="v-head" data-reveal><h2 className="v-h2">How we work.</h2></div>
        <ol className="v-four tint three" data-reveal>
          {HOW.map((h) => <li key={h.t}><h3>{h.t}</h3><span className="d">{h.b}</span></li>)}
        </ol>
      </section>

      <section className="v-wrap v-sec v-sec-b" id="join">
        <div className="v-wi">
          <div data-reveal>
            <h2 className="v-h2">Interested in working with us?</h2>
            <p className="v-muted">{roles.length ? 'If none of the roles fit, tell us what you do.' : 'No open roles right now. Tell us what you do, and we will write if something fits.'}</p>
          </div>
          <InterestForm fields={FIELDS} types={TYPES} email={company.email} />
        </div>
      </section>
    </>
  )
}
