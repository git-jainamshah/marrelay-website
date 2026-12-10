'use client'

import { useEffect, useState } from 'react'

/**
 * Progress dots for a horizontal swipe row. Points at the row by selector so
 * it can sit next to server-rendered markup without wrapping it.
 */
export default function SwipeDots({ target, count, dark = false }: { target: string; count: number; dark?: boolean }) {
  const [act, setAct] = useState(0)

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(target)
    if (!el) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const max = el.scrollWidth - el.clientWidth
        if (max <= 0) return
        setAct(Math.round((el.scrollLeft / max) * (count - 1)))
      })
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [target, count])

  return (
    <div className={`v-dots m-only${dark ? ' dk' : ''}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <i key={i} className={i === act ? 'on' : ''} />)}
      <span>{String(act + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
    </div>
  )
}
