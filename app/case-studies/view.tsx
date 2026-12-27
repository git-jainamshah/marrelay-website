import Link from 'next/link'
import MediaCard from '@/components/v3/MediaCard'
import { SlotMedia } from '@/components/v3/Media'
import { CASES_V3 } from '@/lib/v3-content'
import type { SlotValues } from '@/lib/media-slots-server'

/** /case-studies: three worked examples, each a photograph and one line. */
export default function CaseStudiesPageView({ slots }: { slots: SlotValues }) {
  return (
    <section className="v-wrap v-top v-sec-b">
      <div className="v-pr-head">
        <h1 data-reveal>How we would do it.</h1>
        <p data-reveal data-delay="1">Three worked examples, start to finish. Imagined projects, not client work.</p>
      </div>
      <div className="v-cs">
        {CASES_V3.map((c, i) => (
          <MediaCard key={c.key} href={c.url} data-reveal data-delay={String(i + 1)}>
            <div className="m"><SlotMedia src={slots[c.poster]} slot={c.poster} /></div>
            <span className="tt">{c.title}</span>
            <span className="dd">{c.cat}</span>
          </MediaCard>
        ))}
      </div>
      <p className="v-aside" data-reveal>
        Yours could be next. <Link href="/contact">Tell us about it</Link> and we will show you the plan and the price.
      </p>
    </section>
  )
}
