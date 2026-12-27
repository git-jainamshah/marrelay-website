import type { Metadata } from 'next'
import LegalPage from '@/components/v3/LegalPage'
import { OG_IMAGES } from '@/lib/og'

export const revalidate = 60
export const metadata: Metadata = {
  title: 'Terms & Conditions',
  alternates: { canonical: '/terms' },
  openGraph: { title: 'Marrelay - Terms & Conditions', url: '/terms', images: OG_IMAGES },
  description: 'The rules for using the Marrelay website.',
}

export default function TermsPage() {
  return <LegalPage page="legal_terms" />
}
