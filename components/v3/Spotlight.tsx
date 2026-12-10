'use client'

import { useEffect } from 'react'

/**
 * Soft glow that follows the pointer (or finger) across any `.v-spot` card.
 * One delegated listener for the whole site; it only writes two CSS custom
 * properties and a data attribute, never React state, so it cannot re-render
 * or disturb the scroll-reveal classes on the cards.
 */
export default function Spotlight() {
  useEffect(() => {
    let cur: HTMLElement | null = null
    let raf = 0
    let x = 0, y = 0

    const paint = () => {
      raf = 0
      if (!cur) return
      const r = cur.getBoundingClientRect()
      cur.style.setProperty('--mx', `${x - r.left}px`)
      cur.style.setProperty('--my', `${y - r.top}px`)
    }
    const leave = () => { if (cur) { cur.removeAttribute('data-spot'); cur = null } }

    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('.v-spot') as HTMLElement | null
      if (el !== cur) { leave(); cur = el; cur?.setAttribute('data-spot', '') }
      if (!cur) return
      x = e.clientX; y = e.clientY
      if (!raf) raf = requestAnimationFrame(paint)
    }
    const onUp = (e: PointerEvent) => { if (e.pointerType !== 'mouse') window.setTimeout(leave, 450) }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onMove, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      document.documentElement.removeEventListener('pointerleave', leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  return null
}
