/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { getCompany } from '@/lib/site-config'
import { formatLegalDate, sanitizeHtml } from '@/lib/admin/legal-defaults'
import { LEGAL_EMAIL, LEGAL_PAGES, legalPage, readLegal, splitLegal, type LegalDoc, type LegalKey } from '@/lib/legal'
import { rimg } from '@/lib/img'

async function getDoc(key: LegalKey) {
  try {
    const { getSetting } = require('@/lib/admin/db') as typeof import('@/lib/admin/db')
    return readLegal(key, await getSetting<LegalDoc>(key))
  } catch { return readLegal(key, null) }
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/**
 * Every legal page: the short version first, then the full text. On phones each section
 * is folded, so the headings read as the contents; on larger screens it is all open.
 */
export default async function LegalPage({ page, children }: { page: LegalKey; children?: React.ReactNode }) {
  const { title, photo } = legalPage(page)
  const [doc, { legalEmail }] = await Promise.all([getDoc(page), getCompany()])
  // House style: no em dashes on the public site, even in admin-authored text.
  const html = sanitizeHtml(doc.html).replace(/\s*\u2014\s*/g, ', ').replaceAll(LEGAL_EMAIL, legalEmail)
  const sections = splitLegal(html).map((s, i) => ({ ...s, id: slug(s.heading) || `part-${i + 1}` }))
  const fold = sections.filter((s) => s.heading)

  return (
    <div className="v-lg">
      <section className="v-wrap v-top-sm v-lg-top">
        <div>
          <h1 data-reveal>{title}</h1>
          <p data-reveal data-delay="1">{doc.intro}</p>
          <span className="v-lg-date">Updated {formatLegalDate(doc.updatedAt)}</span>
        </div>
        <img {...rimg(photo, '(max-width: 760px) 100vw, 44vw', 80)} alt="" fetchPriority="high" />
      </section>

      {doc.facts.length > 0 && (
        <section className="v-wrap">
          <dl className="v-lg-facts" aria-label="In short">
            {doc.facts.map((f) => <div key={f.t + f.d}><dt>{f.t}</dt><dd>{f.d}</dd></div>)}
          </dl>
        </section>
      )}

      <section className="v-wrap v-lg-main">
        <aside>
          <nav aria-label="Contents">
            {fold.map((s) => <a key={s.id} href={`#${s.id}`}>{s.heading}</a>)}
          </nav>
        </aside>
        <div className="v-lg-body">
          {children}
          {sections.map((s) => (s.heading ? (
            <details key={s.id} id={s.id} className="v-lg-sec">
              <summary><h2>{s.heading}</h2></summary>
              <div className="v-lg-copy" dangerouslySetInnerHTML={{ __html: s.body }} />
            </details>
          ) : <div key={s.id} className="v-lg-copy" dangerouslySetInnerHTML={{ __html: s.body }} />))}
          <div className="v-lg-ask">
            <h2>Questions?</h2>
            <a href={`mailto:${legalEmail}`}>{legalEmail}</a>
          </div>
          <nav className="v-lg-more" aria-label="Other legal pages">
            {LEGAL_PAGES.filter((p) => p.key !== page).map((p) => <Link key={p.key} href={p.path}>{p.title} <span aria-hidden="true">→</span></Link>)}
          </nav>
        </div>
      </section>
    </div>
  )
}
