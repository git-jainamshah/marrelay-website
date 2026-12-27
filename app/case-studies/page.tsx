import type { Metadata } from 'next'
import CaseStudiesPageView from './view'
import { getSlots } from '@/lib/media-slots-server'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Web, Data & CAD Case Studies',
  description:
    'Worked-through examples of how Marrelay approaches web development, data & analytics, and engineering/CAD projects, from brief to results.',
  alternates: { canonical: '/case-studies' },
  openGraph: { title: 'Case Studies | Marrelay', description: 'See how we would take your project from brief to results.', url: '/case-studies', images: OG_IMAGES },
}

export default async function CaseStudiesPage() {
  const slots = await getSlots()
  return <CaseStudiesPageView slots={slots} />
}
