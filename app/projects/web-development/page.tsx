import type { Metadata } from 'next'
import WebDevelopmentPageView from './view'
import { getSlots } from '@/lib/media-slots-server'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Web Development Case Study',
  description:
    'How we rebuild a slow, hard-to-edit website into a fast, measurable one the team can run themselves. An illustrative case study.',
  alternates: { canonical: '/projects/web-development' },
  openGraph: { title: 'Web Development Case Study | Marrelay', description: 'A website that sells, not just sits there.', url: '/projects/web-development', images: OG_IMAGES },
}

export default async function WebDevelopmentPage() {
  return <WebDevelopmentPageView slots={await getSlots()} />
}
