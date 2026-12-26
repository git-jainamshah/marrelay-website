'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react'
import type { InstagramFeed } from '@/lib/instagram'
import { rimg } from '@/lib/img'
import ReelViewer from '@/components/v3/ReelViewer'

const STAND_INS = ['/assets/scenes/sea-pastel.jpg', '/assets/scenes/tree-hill.jpg', '/assets/scenes/stairs-wood.jpg']

/**
 * The newest posts from Instagram in the site's own frames. Reels play as silent
 * previews while on screen, pause off it, and stay still under Reduce Motion.
 * A tap opens the viewer: one post at a time, with sound and every slide.
 */
export default function StudioReels({ href, handle, posts }: InstagramFeed) {
  const box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const wants = useRef(true)
  const hasVideo = posts.some((p) => p.slides[0].video)
  const [open, setOpen] = useState<number | null>(null)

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

  const live = posts.length > 0

  // the previews rest while the viewer is open
  const show = (i: number | null) => {
    box.current?.querySelectorAll('video').forEach((v) => { if (i !== null) v.pause(); else if (wants.current) v.play().catch(() => {}) })
    setOpen(i)
  }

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
          <p className="v-body">{live ? 'The latest from our Instagram.' : 'New work and short films, on Instagram.'}</p>
          <div className="ctas">
            <a href={href} target="_blank" rel="noopener noreferrer" className="v-link" data-dl-event="cta_click" data-dl-location="instagram_feed">Follow {handle} →</a>
            {hasVideo && <button type="button" className="v-link" onClick={toggle}>{playing ? 'Pause previews' : 'Play previews'}</button>}
          </div>
        </div>
        <div className="r" ref={box}>
          {/* Until Instagram is connected (or if it is down): same frames, our own photographs */}
          {!live && STAND_INS.map((src, i) => (
            <a key={src} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${handle} on Instagram`} tabIndex={i ? -1 : 0} data-reveal data-delay={String(i + 1)}>
              <span className="ph"><img {...rimg(src, '(max-width: 760px) 33vw, 22vw')} alt="" loading="lazy" decoding="async" /></span>
            </a>
          ))}
          {posts.map((p, i) => {
            const { image, video } = p.slides[0]
            const does = p.slides.length > 1 ? `See all ${p.slides.length}` : p.isVideo ? 'Watch reel' : 'View post'
            return (
              <a
                key={p.id} href={p.href} target="_blank" rel="noopener noreferrer" aria-haspopup="dialog"
                aria-label={`${does}: ${p.caption || 'latest post'}`} data-reveal data-delay={String(i + 1)}
                data-dl-event="cta_click" data-dl-location="instagram_feed"
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(i) }}
              >
                <span className="ph">
                  <img src={image} alt="" loading="lazy" decoding="async" />
                  {video && <video src={video} poster={image} muted loop playsInline preload="none" aria-hidden="true" />}
                </span>
                <span className="do">{does}</span>
              </a>
            )
          })}
        </div>
      </div>
      {open !== null && <ReelViewer posts={posts} start={open} onClose={() => show(null)} />}
    </section>
  )
}
