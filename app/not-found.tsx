/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { rimg } from '@/lib/img'

export default function NotFound() {
  return (
    <section className="v-404">
      <div className="v-wrap v-top">
        <div className="v-pr-head">
          <h1>This page drifted off.</h1>
          <div className="r">
            <p>It moved, or it was never here.</p>
            <div className="ctas">
              <Link href="/" className="btn btn-dark">Back to home <span aria-hidden="true">→</span></Link>
              <Link href="/services" className="v-link">See services</Link>
            </div>
          </div>
        </div>
      </div>
      <img {...rimg('/assets/scenes/boat-lost.jpg')} alt="" decoding="async" />
    </section>
  )
}
