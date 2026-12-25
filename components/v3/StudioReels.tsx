'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
import type { InstagramFeed } from '@/lib/instagram'

/**
 * The newest posts from Instagram in the site's own frames. Reels play muted
 * while on screen, pause off it, and stay still under Reduce Motion.
 */
export default function StudioReels({ href, handle, posts }: InstagramFeed) {
  const box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const wants = useRef(true)
  const hasVideo = posts.some((p) => p.video)

  useEffect(() => {
    const el = box.current
    if (!el || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) wants.current = false
    const io = new IntersectionObserver(([e]) => {
      el.querySelectorAll('video').forEach((v) => {
        if (e.isIntersecting && wants.current) { v.muted = true; v.play().then(() => setPlaying(true)).catch(() => {}) } else v.pause()
      })
    }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  if (!posts.length) return null

  const toggle = () => {
    wants.current = !playing
    box.current?.querySelectorAll('video').forEach((v) => { playing ? v.pause() : v.play().catch(() => {}) })
    setPlaying(!playing)
  }

  return (
    <section className="v-wrap v-sec">
      <div className="v-reels">
        <div className="l" data-reveal>
          <h2 className="v-h2">From the studio.</h2>
          <p className="v-body">The latest from our Instagram.</p>
          <div className="ctas">
            <a href={href} target="_blank" rel="noopener noreferrer" className="v-link" data-dl-event="cta_click" data-dl-location="instagram_feed">Follow {handle} →</a>
            {hasVideo && <button type="button" className="v-link" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>}
          </div>
        </div>
        <div className="r" ref={box}>
          {posts.map((p, i) => (
            <a key={p.id} href={p.href} target="_blank" rel="noopener noreferrer" aria-label={`Open on Instagram: ${p.caption || 'latest post'}`} data-reveal data-delay={String(i + 1)}>
              <img src={p.image} alt="" loading="lazy" decoding="async" />
              {p.video && <video src={p.video} poster={p.image} muted loop playsInline preload="none" aria-hidden="true" />}
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
