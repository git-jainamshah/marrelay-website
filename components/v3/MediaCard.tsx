'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'

/**
 * Link card whose media goes from greyscale to colour on hover. On touch
 * screens (no hover) it lights up while it sits in the middle of the viewport.
 *
 * `lit` is toggled on the element directly, never through React state: these
 * cards also carry [data-reveal], and RevealInit adds `.in` to them outside
 * React. A state change would re-render className and wipe `.in`, hiding the
 * card for ~2.5s until the CSS fallback brought it back.
 */
export default function MediaCard({
  href, className = '', children, ...rest
}: { href: string; className?: string; children: React.ReactNode } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const ref = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia?.('(hover: none)').matches || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => el.classList.toggle('lit', e.intersectionRatio > 0.6)),
      { threshold: [0, 0.6, 1] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Link ref={ref} href={href} className={`v-mcard ${className}`} {...rest}>
      {children}
    </Link>
  )
}
