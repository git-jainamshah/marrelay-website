import type { Metadata } from 'next'
import LegalPage from '@/components/v3/LegalPage'
import { ConsentChoices, ConsentRule } from '@/components/consent/Consent'
import { CONSENT_GROUPS } from '@/lib/consent'
import { OG_IMAGES } from '@/lib/og'

export const revalidate = 60
export const metadata: Metadata = {
  title: 'Cookie Policy',
  alternates: { canonical: '/cookies' },
  openGraph: { title: 'Marrelay - Cookie Policy', url: '/cookies', images: OG_IMAGES },
  description: 'The cookies Marrelay uses, what each one is for, and how to change your choice.',
}

export default function CookiesPage() {
  return (
    <LegalPage page="legal_cookies">
      <div className="v-ck-panel" id="choices">
        <h2>Your choice</h2>
        <ConsentRule />
        <ConsentChoices />
      </div>
      {CONSENT_GROUPS.map((g) => (
        <details key={g.key} className="v-lg-sec">
          <summary><h2>{g.name}</h2></summary>
          <dl className="v-lg-ck">
            {g.items.map(([name, who, why, kept]) => (
              <div key={name}><dt>{name}<span>{who}</span></dt><dd>{why}<span>{kept}</span></dd></div>
            ))}
          </dl>
        </details>
      ))}
    </LegalPage>
  )
}
