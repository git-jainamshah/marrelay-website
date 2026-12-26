'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'
import { ConsentLink } from '@/components/consent/Consent'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type Company = { name: string; email: string; logoIcon: string }
const COMPANY_FALLBACK: Company = { name: 'Marrelay', email: 'hello@marrelay.com', logoIcon: '/assets/marrelay-mark.png' }

/**
 * Site footer: four links, nothing else. Above it, the "Have a project in
 * mind?" band. The company profile is admin-managed (Admin → Company).
 */
export default function Footer() {
  const pathname = usePathname() || '/'
  const [company, setCompany] = useState<Company>(COMPANY_FALLBACK)

  useEffect(() => {
    fetch('/api/public/site-config')
      .then((r) => r.json())
      .then((d) => { if (d.company?.name) setCompany({ ...COMPANY_FALLBACK, ...d.company }) })
      .catch(() => {})
  }, [])

  const email = company.email || COMPANY_FALLBACK.email

  return (
    <>
      {/* the homepage, contact and service pages carry their own form */}
      {pathname !== '/contact' && pathname !== '/' && pathname !== '/pricing' && !pathname.startsWith('/services/') && (
        <section className="v-dark v-band">
          <div className="v-wrap v-band-in">
            <h2 data-reveal>
              Have a project in mind? <span className="v-muted">Let&apos;s talk.</span>
            </h2>
            <div className="v-band-r" data-reveal data-delay="1">
              <a href={`mailto:${email}`} className="mail">{email}</a>
              <Link href="/contact" className="btn btn-light btn-sm">
                Book a free call <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      <footer className="v-dark">
        <div className="v-wrap v-foot-base">
          <span className="mk"><img src={company.logoIcon || COMPANY_FALLBACK.logoIcon} alt="" />© {new Date().getFullYear()} {company.name}</span>
          <nav aria-label="Legal">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/cookies">Cookie Policy</Link>
            <Link href="/terms">Terms &amp; Conditions</Link>
            <ConsentLink />
          </nav>
        </div>
      </footer>
    </>
  )
}
