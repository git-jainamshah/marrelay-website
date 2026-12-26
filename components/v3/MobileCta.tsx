'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** Pages where a floating "book a call" bar would get in the way. */
const HIDDEN_ON = ['/contact', '/lp', '/privacy', '/terms', '/cookies']

/**
 * Phones only (CSS hides it from 761px up). A slim bar that slides up once
 * the hero has scrolled away, and steps aside whenever a form or the footer
 * is on screen, so it never covers the thing it is pointing at.
 */
export default function MobileCta() {
  const pathname = usePathname() || '/'
  const [show, setShow] = useState(false)
  const hidden = HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(p + '/'))

  useEffect(() => {
    if (hidden) return
    const blockers = new Set<Element>()
    let pastHero = false
    const update = () => setShow(pastHero && blockers.size === 0)

    const onScroll = () => {
      const next = window.scrollY > window.innerHeight * 0.75
      if (next !== pastHero) { pastHero = next; update() }
    }

    let io: IntersectionObserver | null = null
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((es) => {
        for (const e of es) e.isIntersecting ? blockers.add(e.target) : blockers.delete(e.target)
        update()
      })
      document.querySelectorAll('main form, .v3 > footer, .v3 > .v-band, #start, .v-pick').forEach((el) => io!.observe(el))
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); io?.disconnect() }
  }, [hidden, pathname])

  if (hidden) return null
  const href = pathname === '/' ? '/#start' : pathname.startsWith('/services/') || pathname === '/pricing' ? '#start' : '/contact'

  return (
    <div className={`v-mcta${show ? ' on' : ''}`} aria-hidden={!show}>
      <span className="t">Free 30-minute call</span>
      <Link
        href={href}
        className="go"
        tabIndex={show ? 0 : -1}
        data-dl-event="cta_click"
        data-dl-location="sticky_bar"
      >
        Book a call <span aria-hidden="true">→</span>
      </Link>
    </div>
  )
}
