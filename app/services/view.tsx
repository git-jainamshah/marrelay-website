import Link from 'next/link'
import ServiceTiles, { ServiceTile } from '@/components/v3/home/ServiceTiles'

/** /services overview: the five services as photo tiles, prices from the admin. */
export default function ServicesView({ items }: { items: ServiceTile[] }) {
  return (
    <section className="v-wrap v-top v-sec-b">
      <div className="v-pr-head">
        <h1 data-reveal>What do you need done?</h1>
        <p data-reveal data-delay="1">Web, data, SEO and ads, social, or CAD. Pick one to see what it covers and what it costs.</p>
      </div>
      <ServiceTiles items={items} listName="Services index" />
      <p className="v-aside" data-reveal>
        Not sure which one? <Link href="/contact">Tell us the goal</Link> and we will point you to the right one, even if it is not us.
      </p>
    </section>
  )
}
