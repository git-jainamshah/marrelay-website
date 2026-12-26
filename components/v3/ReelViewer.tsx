'use client'

/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { InstagramPost } from '@/lib/instagram'

/**
 * Instagram posts, large, one at a time. Every slide of every post sits on one
 * strip, so a swipe goes through a carousel and on to the next post. Only the
 * slide on screen plays, and only that one has sound.
 */
export default function ReelViewer({ posts, start, onClose }: { posts: InstagramPost[]; start: number; onClose: () => void }) {
  const slides = useMemo(() => posts.flatMap((p, post) => p.slides.map((s, n) => ({ ...s, post, n }))), [posts])
  const first = slides.findIndex((s) => s.post === start)
  const [at, setAt] = useState(first)
  const [sound, setSound] = useState(true)
  const [paused, setPaused] = useState(false)
  const box = useRef<HTMLDialogElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const wantSound = useRef(true)
  const now = slides[at]
  const post = posts[now.post]

  const go = useCallback((i: number, smooth = true) => {
    const el = strip.current
    if (!el || i < 0 || i >= slides.length) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth && !calm ? 'smooth' : 'instant' })
  }, [slides.length])

  // open on the chosen post; keep the page behind still
  useEffect(() => {
    const el = box.current
    if (el && !el.open) el.showModal()
    go(first, false)
    const root = document.documentElement
    const was = root.style.overflow
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = was }
  }, [first, go])

  // the slide on screen plays; the others stop and rewind
  useEffect(() => {
    setPaused(false)
    strip.current?.querySelectorAll('video').forEach((v) => {
      if (Number(v.dataset.i) !== at) { v.pause(); v.currentTime = 0; return }
      v.muted = !wantSound.current
      v.play().then(() => setSound(!v.muted)).catch(() => {
        // some phones allow sound only after a tap on this very film
        v.muted = true
        setSound(false)
        v.play().catch(() => setPaused(true))
      })
    })
  }, [at])

  // turning the phone changes the slide width: stay on the same slide
  const atRef = useRef(at)
  atRef.current = at
  useEffect(() => {
    const f = () => go(atRef.current, false)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [go])

  const film = () => strip.current?.querySelector<HTMLVideoElement>(`video[data-i="${at}"]`)
  const toggleSound = () => {
    const v = film()
    if (!v) return
    v.muted = !v.muted
    wantSound.current = !v.muted
    setSound(!v.muted)
    if (v.paused) v.play().then(() => setPaused(false)).catch(() => {})
  }
  const togglePlay = () => {
    const v = film()
    if (!v) return
    if (v.paused) v.play().then(() => setPaused(false)).catch(() => {})
    else { v.pause(); setPaused(true) }
  }

  return (
    <dialog
      ref={box} className="v-rv" aria-label="Instagram posts"
      onClose={onClose}
      onClick={(e) => { if (!(e.target as HTMLElement).closest('.fr, button, a')) box.current?.close() }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1) }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1) }
      }}
    >
      <div className="top">
        <span className="n" aria-live="polite">{post.slides.length > 1 ? `${now.n + 1} of ${post.slides.length}` : ''}</span>
        <button type="button" onClick={() => box.current?.close()} aria-label="Close">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </div>

      <button type="button" className="ar pv" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <div
        className="st" ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget
          const i = Math.round(el.scrollLeft / el.clientWidth)
          if (i !== at && slides[i]) setAt(i)
        }}
      >
        {slides.map((s, i) => (
          <div className="sl" key={i} aria-hidden={i !== at}>
            {Math.abs(i - at) <= 1 && (s.video
              ? <video className="fr" data-i={i} src={s.video} poster={s.image} loop playsInline preload={i === at ? 'auto' : 'metadata'} onClick={togglePlay} />
              : <img className="fr" src={s.image} alt={i === at ? posts[s.post].caption || 'Instagram post' : ''} />)}
          </div>
        ))}
      </div>
      <button type="button" className="ar nx" onClick={() => go(at + 1)} disabled={at === slides.length - 1} aria-label="Next">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>

      <div className="bt">
        {now.video && <button type="button" className="v-link" onClick={togglePlay}>{paused ? 'Play' : 'Pause'}</button>}
        {now.video && <button type="button" className="v-link" onClick={toggleSound}>{sound ? 'Sound off' : 'Sound on'}</button>}
        <a href={post.href} target="_blank" rel="noopener noreferrer" className="v-link" data-dl-event="cta_click" data-dl-location="instagram_viewer">
          {post.isVideo && !now.video ? 'Watch on Instagram' : 'Open on Instagram'} ↗
        </a>
      </div>
    </dialog>
  )
}
