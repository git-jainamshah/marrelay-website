import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ApplyNow from '@/components/careers/ApplyNow'
import { ABOUT_COMPANY, CAREERS_EMAIL, deadlineOf, findRole, openRoles, payOf, placeOf } from '@/lib/careers'
import { OG_IMAGES } from '@/lib/og'

export const revalidate = 3600
export const generateStaticParams = () => openRoles().map((r) => ({ id: r.id.toLowerCase() }))

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const r = findRole(params.id)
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

export default function RolePage({ params }: { params: { id: string } }) {
  const r = findRole(params.id)
  if (!r) notFound()
  const apply = <ApplyNow title={r.title} id={r.id} email={CAREERS_EMAIL} applyUrl={r.applyUrl} />
  const facts = [['Category', r.field], ['Location', placeOf(r)], ['Hours', r.type], ['Setup', r.setup], ['Job ID', r.id], ['Apply by', deadlineOf(r)]]
  return (
    <article className="v-wrap v-role">
      <header>
        <Link href="/careers#roles" className="v-link">← All roles</Link>
        <h1>{r.title}</h1>
        <p className="ex">{r.summary}</p>
        {r.sample && <p className="test">Test posting. It never shows on the live site.</p>}
      </header>
      <aside>
        <dl>{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        {apply}
      </aside>
      <div className="bd">
        <section><h2>About the company</h2><p>{ABOUT_COMPANY}</p></section>
        <section><h2>Job description</h2>{r.description.map((p) => <p key={p}>{p}</p>)}</section>
        <section><h2>What you will do</h2><ul>{r.duties.map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section><h2>Key qualifications</h2><ul>{r.qualifications.map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section><h2>Expected salary range</h2><p className="pay">{payOf(r)}</p><p>Where you land in the range depends on your experience and skills.</p></section>
        <section>
          <h2>How to apply</h2>
          <p>Apply by {deadlineOf(r)}. {r.vacancy ? 'This posting is for an existing vacancy.' : 'This posting is for a future opening, not a current vacancy.'}</p>
          <p>We welcome applications from everyone who can do this work. If you need accommodation at any point in the hiring process, tell us and we will work it out with you.</p>
          {apply}
        </section>
      </div>
    </article>
  )
}
