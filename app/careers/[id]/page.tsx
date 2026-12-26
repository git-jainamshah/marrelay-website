import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ApplyNow from '@/components/careers/ApplyNow'
import { ABOUT_COMPANY, deadlineOf, jobLd, payOf, payShort, placeOf, postedOf, similarTo } from '@/lib/careers'
import { getOpenRoles } from '@/lib/careers-store'
import { getCompany } from '@/lib/site-config'
import { OG_IMAGES } from '@/lib/og'

export const revalidate = 60
export const generateStaticParams = async () => (await getOpenRoles()).map((r) => ({ id: r.id.toLowerCase() }))

const byId = (open: Awaited<ReturnType<typeof getOpenRoles>>, id: string) => open.find((r) => r.id.toLowerCase() === id.toLowerCase())

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const r = byId(await getOpenRoles(), params.id)
  if (!r) return { title: 'Role closed', robots: { index: false } }
  const url = `/careers/${r.id.toLowerCase()}`
  return {
    title: `${r.title}, ${r.city}`,
    description: `${r.summary} ${r.type}, ${r.setup.toLowerCase()}, ${placeOf(r)}. ${payOf(r)}.`,
    alternates: { canonical: url },
    openGraph: { url, images: OG_IMAGES },
    ...(r.sample ? { robots: { index: false, follow: false } } : {}),
  }
}

export default async function RolePage({ params }: { params: { id: string } }) {
  const [open, company] = await Promise.all([getOpenRoles(), getCompany()])
  const r = byId(open, params.id)
  if (!r) notFound()
  const similar = similarTo(r, open)
  const apply = <ApplyNow title={r.title} id={r.id} email={company.email} applyUrl={r.applyUrl} />
  const contract = r.type.toLowerCase().includes('contract')
  const facts = [['Location', placeOf(r)], ['Job type', r.type], ['Work setup', r.setup], ['Pay range', payOf(r)], ['Apply by', deadlineOf(r)], ['Job ID', r.id]]
  return (
    <article className="v-wrap v-role">
      {!r.sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jobLd(r)).replace(/</g, '\\u003c') }} />}
      <header>
        <Link href="/careers#roles" className="v-link">← All roles</Link>
        {r.sample && <p className="test">Test posting. It never shows on the live site.</p>}
        <p className="cat">{r.field}</p>
        <h1>{r.title}</h1>
        <p className="ex">{r.summary}</p>
      </header>

      <dl className="facts">{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>

      <aside><div className="cd">
        <h2>Interested?</h2>
        <p>Send us your resume by {deadlineOf(r)}.</p>
        {apply}
        <p className="po">Posted {postedOf(r)}</p>
      </div></aside>

      <div className="bd">
        <section><h2>About the role</h2>{r.description.map((p) => <p key={p}>{p}</p>)}</section>
        <section>
          <h2>What you will do</h2>
          {r.duties.map((d) => <div key={d.t} className="gp"><h3>{d.t}</h3><List items={d.items} /></div>)}
        </section>
        <section>
          <h2>Qualifications</h2>
          <div className="gp"><h3>What you need</h3><List items={r.qualifications} /></div>
          {r.plus.length > 0 && <div className="gp"><h3>Nice to have</h3><List items={r.plus} /></div>}
        </section>
        <section>
          <h2>Pay</h2>
          <p className="pay">{payOf(r)}</p>
          <p>Where you land in the range depends on your experience, skills and location. {r.pay.per === 'hour' ? 'Hourly roles are paid for the hours you work.' : 'This is a salaried role.'}{contract ? ' This is contract work, so you invoice for your hours.' : ''}</p>
        </section>
        <section><h2>About Marrelay</h2><p>{ABOUT_COMPANY}</p></section>
        <section className="nt">
          <h2>Good to know</h2>
          <p><b>Vacancy.</b> {r.vacancy ? 'This posting is for an existing vacancy.' : 'This posting is for a future opening, not a current vacancy.'}</p>
          <p><b>Equal opportunity.</b> We welcome applications from everyone who can do this work. If you need accommodation at any point in the hiring process, tell us and we will work it out with you.</p>
          <p><b>Recruiters.</b> We only accept resumes sent by the candidate. We do not pay fees for unsolicited resumes.</p>
        </section>
      </div>

      <div className="stick">{apply}</div>

      {similar.length > 0 && <section className="more">
        <h2>Similar roles</h2>
        <ul className="v-join">
          {similar.map((x) => (
            <li key={x.id}>
              <Link href={`/careers/${x.id.toLowerCase()}`}>
                <span className="t"><small>{x.field}</small><b>{x.title}</b></span>
                <span className="w">{x.city}, {x.country}<em>{x.setup}</em></span>
                <span className="p">{payShort(x)}<em>{x.type}</em></span>
                <i aria-hidden="true">→</i>
              </Link>
            </li>
          ))}
        </ul>
      </section>}
    </article>
  )
}

const List = ({ items }: { items: string[] }) => <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>
