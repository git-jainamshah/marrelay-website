'use client'

import { useEffect, useRef } from 'react'

/**
 * Depth for a hero. Writes three numbers onto the section it sits in and CSS does the rest:
 * --p runs 0 to 1 as the hero scrolls away, --mx and --my follow the pointer from -1 to 1.
 */
export default function HeroMotion() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current?.parentElement
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let mx = 0, my = 0, x = 0, y = 0
    const paint = () => {
      raf = 0
      // where a form runs on below the picture, only the picture counts
      const h = (el.querySelector<HTMLElement>(':scope > .sky') ?? el).offsetHeight || 1
      const p = Math.min(1, Math.max(0, window.scrollY / h))
      x += (mx - x) * 0.06
      y += (my - y) * 0.06
      el.style.setProperty('--p', p.toFixed(4))
      el.style.setProperty('--mx', x.toFixed(4))
      el.style.setProperty('--my', y.toFixed(4))
      if (p < 1 && Math.abs(mx - x) + Math.abs(my - y) > 0.004) ask()
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint) }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      mx = (e.clientX / window.innerWidth) * 2 - 1
      my = (e.clientY / window.innerHeight) * 2 - 1
      ask()
    }
    ask()
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    el.addEventListener('pointermove', move)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', ask)
      el.removeEventListener('pointermove', move)
    }
  }, [])
  return <span ref={ref} hidden />
}
