import Link from 'next/link'
import SkyVideo from '@/components/v3/SkyVideo'

const STOPS: [string, string][] = [
  ['Day 1', 'Kickoff call'],
  ['Day 5', 'First demo'],
  ['Day 12', 'Second demo'],
  ['Day 14', 'Live on your domain'],
]

export default function SprintAd({ price, video, image }: { price: string; video: string; image: string }) {
  return (
    <section className="v-dark v-sprint v-sec-gap" aria-label="The Launch Sprint">
      <div className="sky"><SkyVideo src={video} poster={image} slot="home-sprint" lazy /></div>
      <div className="scrim"></div>
      <div className="v-wrap inner">
        <h2>
          <span data-reveal="line"><span>Start when you&apos;re ready.</span></span>
          <span data-reveal="line" data-delay="1"><span>Live 14 days later.</span></span>
        </h2>
        <p data-reveal data-delay="1">The Launch Sprint: a landing page designed, built and launched for {price}, fixed.</p>
        <div className="ctas" data-reveal data-delay="2">
          <Link href="/contact?package=sprint" className="btn btn-light">Book a free 30-minute call <span aria-hidden="true">→</span></Link>
          <Link href="/pricing" className="v-link">What&apos;s included</Link>
        </div>
        <ol data-reveal data-delay="3">
          {STOPS.map(([day, title]) => <li key={day}><span>{day}</span>{title}</li>)}
        </ol>
      </div>
    </section>
  )
}
