import { Metadata } from 'next'
import { COOKIES_DEFAULT_HTML, COOKIES_DEFAULT_DATE } from '@/lib/admin/legal-defaults'
import LegalPage from '@/components/v3/LegalPage'
import { ConsentChoices } from '@/components/consent/Consent'
import { CONSENT_GROUPS } from '@/lib/consent'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Cookie Policy',
  alternates: { canonical: '/cookies' },
  openGraph: { title: 'Marrelay - Cookie Policy', url: '/cookies', images: OG_IMAGES },
  description: 'The cookies Marrelay uses, what each one is for, and how to change your choice.',
}

export const revalidate = 60

async function getDoc() {
  try {
    const { getSetting } = require('@/lib/admin/db') as typeof import('@/lib/admin/db')
    const doc = await getSetting<{ html: string; updatedAt: string }>('legal_cookies')
    if (doc?.html) return doc
  } catch { /* fall back */ }
  return { html: COOKIES_DEFAULT_HTML, updatedAt: COOKIES_DEFAULT_DATE }
}

export default async function CookiesPage() {
  const doc = await getDoc()
  return (
    <LegalPage
      title="Cookie Policy"
      active="cookies"
      intro="What we store on your device, why, and for how long. Nothing optional is saved until you say yes."
      doc={doc}
    >
      <div className="v-ck-panel" id="choices">
        <h2>Your choice</h2>
        <ConsentChoices />
      </div>
      {CONSENT_GROUPS.map((g) => (
        <div key={g.key} className="v-ck-list">
          <h2>{g.name}</h2>
          <dl>
            {g.items.map(([name, who, why, kept]) => (
              <div key={name}><dt>{name}<span>{who}</span></dt><dd>{why}<span>{kept}</span></dd></div>
            ))}
          </dl>
        </div>
      ))}
    </LegalPage>
  )
}
