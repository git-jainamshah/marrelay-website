'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from 'react'
import { rimg } from '@/lib/img'

/**
 * A silent looping backdrop over its own still. `small` is an upright, lighter cut for phones.
 *
 * Phones refuse to play video in Low Power Mode, and Safari then draws a play button on anything
 * marked `autoplay`. So nothing is marked autoplay: we ask for playback in code, show the video only
 * once frames are moving, and hide it the moment it stops. The still, which drifts slowly in CSS,
 * is what everyone else sees. A first touch is allowed to start playback, so we try again then.
 */
export default function SkyVideo({ src, small, poster }: { src: string; small?: string; poster: string }) {
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = box.current
    const saver = (navigator as any).connection?.saveData
    if (!el || saver || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const v = document.createElement('video')
    v.muted = true
    v.defaultMuted = true
    v.loop = true
    v.playsInline = true
    v.controls = false
    v.disablePictureInPicture = true
    for (const [k, val] of [['muted', ''], ['playsinline', ''], ['webkit-playsinline', ''], ['disableremoteplayback', ''], ['aria-hidden', 'true'], ['tabindex', '-1']]) v.setAttribute(k, val)
    v.preload = 'auto'
    v.src = small && matchMedia('(max-width: 760px)').matches ? small : src

    let seen = true
    const hide = () => v.classList.remove('on')
    const moving = () => { if (!v.paused && v.currentTime > 0.05) v.classList.add('on') }
    const play = () => {
      if (!seen || document.hidden || !v.paused) return
      const p = v.play()
      if (p) p.catch(hide)
    }
    v.addEventListener('timeupdate', moving)
    v.addEventListener('pause', hide)
    v.addEventListener('error', hide)
    v.addEventListener('canplay', play)

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen) play()
      else v.pause()
    })
    io.observe(el.parentElement || el)

    document.addEventListener('visibilitychange', play)
    window.addEventListener('pageshow', play)
    window.addEventListener('touchend', play, { passive: true })
    window.addEventListener('click', play)
    el.appendChild(v)
    play()

    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', play)
      window.removeEventListener('pageshow', play)
      window.removeEventListener('touchend', play)
      window.removeEventListener('click', play)
      v.pause()
      v.removeAttribute('src')
      v.load()
      v.remove()
    }
  }, [src, small])

  return (
    <>
      <img {...rimg(poster)} alt="" fetchPriority="high" decoding="async" />
      <span ref={box} className="vid" aria-hidden="true" />
    </>
  )
}
