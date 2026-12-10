'use client'

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { BgVideo } from '../Media'
import { rimg } from '@/lib/img'

const STOPS: [string, string, string][] = [
  ['01', 'Kickoff', 'A 30-minute call. We agree the page, the price and the date.'],
  ['05', 'First demo', 'A working draft on a real link, on Friday.'],
  ['12', 'Second demo', 'Final changes agreed, together.'],
  ['14', 'Live', 'On your domain. Every file is yours.'],
]

export default function SprintAd({ price, image, video, mobileImage }: { price: string; image: string; logo?: string; video?: string; mobileImage?: string }) {
  return (
    <section className="v-dark v-sprint v-sec-gap" aria-label="The Launch Sprint">
      <picture>
        {mobileImage && <source media="(max-width: 760px)" srcSet={rimg(mobileImage).srcSet} sizes="100vw" />}
        <img {...rimg(image)} alt="" loading="lazy" decoding="async" />
      </picture>
      {/* the photo underneath is the poster: no second full-size download.
          Phones with their own photograph skip the video entirely. */}
      {video && <BgVideo src={video} minWidth={mobileImage ? 761 : undefined} />}
      <div className="scrim"></div>
      <div className="v-wrap inner">
        <div className="l">
          <span className="v-label" data-reveal>The Launch Sprint · {price} fixed</span>
          <h2>
            <span data-reveal="line"><span>Start when you&apos;re ready.</span></span>
            <span data-reveal="line" data-delay="1"><span className="g">Live 14 days later.</span></span>
          </h2>
          <p data-reveal data-delay="2">
            A landing page designed, built and launched in 14 days. One price agreed before we start, a demo every
            Friday, and every file is yours at the end.
          </p>
          <div className="ctas" data-reveal data-delay="3">
            <Link href="/contact?package=sprint" className="btn btn-light">Book a free 30-minute call <span aria-hidden="true">→</span></Link>
            <Link href="/pricing" className="btn btn-ghost-light">What&apos;s included</Link>
          </div>
        </div>

        {/* The sprint as a quiet itinerary: a hairline that draws itself, four stops. */}
        <div className="v-itin" data-reveal data-delay="2">
          <span className="v-label">The 14 days</span>
          <ol>
            {STOPS.map(([day, title, note], i) => (
              <li key={day} style={{ ['--i' as string]: i }} className={i === STOPS.length - 1 ? 'end' : undefined}>
                <span className="d">Day {day}</span>
                <span className="t">{title}</span>
                <span className="n">{note}</span>
              </li>
            ))}
          </ol>
          <p className="terms">{price} fixed <i>·</i> every file yours <i>·</i> no lock-in</p>
          <Link href="/contact?package=sprint" className="claim" data-dl-event="cta_click" data-dl-location="sprint_itinerary">
            Pick your kickoff date <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
