import Link from 'next/link'
import ServiceTiles, { ServiceTile } from '@/components/v3/home/ServiceTiles'

/** /services overview: the five disciplines as photo tiles, prices from the admin. */
export default function ServicesView({ items }: { items: ServiceTile[] }) {
  return (
    <>
      <section className="v-wrap v-top">
        <div className="v-crumb">
          <Link href="/">Home</Link><span>/</span><span className="here">Services</span>
        </div>
        <div className="v-phead">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <span className="v-kick">Services</span>
            <h1 className="v-big" data-reveal data-delay="1">Five disciplines. One small team.</h1>
          </div>
          <p data-reveal data-delay="2">
            Pick one to see what it covers and where prices start.
          </p>
        </div>
      </section>

      <section className="v-wrap" style={{ paddingTop: 'clamp(56px,7vw,96px)' }}>
        <ServiceTiles items={items} listName="Services index" />
      </section>

      <section className="v-wrap v-sec v-sec-b">
        <div className="v-split">
          <div className="l" data-reveal>
            <span className="v-kick">Not sure where to start?</span>
            <h2 className="v-h2-sm">Tell us the goal.</h2>
          </div>
          <div className="r" data-reveal style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <p style={{ fontSize: 18, lineHeight: 1.65, color: 'var(--v-ink-2)', maxWidth: '34em' }}>
              Thirty minutes, no pitch deck. We&apos;ll tell you which service fits, what it would cost, and if
              we&apos;re not the right team, who is.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/contact" className="btn btn-dark">Book a discovery call <span aria-hidden="true">→</span></Link>
              <Link href="/pricing" className="btn btn-ghost">Compare pricing</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

