import type { Metadata } from 'next'
import ServicesView from './view'
import { getPackageOverrides } from '@/lib/pricing'
import { getSlots } from '@/lib/media-slots-server'
import { SERVICES_V3, startingPrice } from '@/lib/v3-content'
import { OG_IMAGES } from '@/lib/og'

export const metadata: Metadata = {
  title: 'Web, Data, SEO, Social & CAD Services',
  description:
    'Web, data, SEO & ads, social and engineering/CAD for startups and small businesses in Canada and the US. Fixed project price, not hourly, Toronto-based.',
  alternates: { canonical: '/services' },
  openGraph: {
    images: OG_IMAGES,
    title: 'Web, Data, SEO, Social & CAD Services | Marrelay',
    description: 'Web, data, SEO & ads, social and engineering/CAD. One fixed project price, not by the hour.',
    url: '/services',
  },
}

export default async function Services() {
  const slots = await getSlots()
  const pkgs = await Promise.all(SERVICES_V3.map((s) => getPackageOverrides(s.pricingKey)))
  const items = SERVICES_V3.map((s, i) => ({ key: s.key, full: s.full, hook: s.hook, url: s.url, image: slots[s.posterSlot], slot: s.posterSlot, price: startingPrice(pkgs[i]).price, unit: startingPrice(pkgs[i]).unit || (s.key === 'eng' ? 'per drawing' : '') }))
  return <ServicesView items={items} />
}
