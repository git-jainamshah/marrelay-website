import type { Metadata } from 'next'
import LegalPage from '@/components/v3/LegalPage'
import { OG_IMAGES } from '@/lib/og'

export const revalidate = 60
export const metadata: Metadata = {
  title: 'Privacy Policy',
  alternates: { canonical: '/privacy' },
  openGraph: { title: 'Privacy Policy | Marrelay', url: '/privacy', images: OG_IMAGES },
  description: 'What Marrelay collects, why, who sees it, and how to see, correct or delete your information.',
}

export default function PrivacyPage() {
  return <LegalPage page="legal_privacy" />
}
