import type { Metadata } from 'next'
import AnalyticsTaggingPageView from './view'
import { getSlots } from '@/lib/media-slots-server'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Analytics & Tagging Case Study',
  description:
    'How we rebuild a broken analytics stack into accurate, consent-compliant GA4 and server-side tagging. An illustrative case study.',
  alternates: { canonical: '/projects/analytics-tagging' },
  openGraph: { title: 'Analytics & Tagging Case Study | Marrelay', description: 'Stop guessing. Measure what actually works.', url: '/projects/analytics-tagging', images: OG_IMAGES },
}

export default async function AnalyticsTaggingPage() {
  return <AnalyticsTaggingPageView slots={await getSlots()} />
}
