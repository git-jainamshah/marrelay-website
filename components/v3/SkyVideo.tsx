'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from 'react'
import { rimg } from '@/lib/img'

/**
 * Our own footage (/assets/scenes/<name>-hd.mp4) comes in four cuts: wide and upright, each as AV1,
 * which holds Full HD in far fewer bytes, and as H.264 for browsers without it. Anything uploaded
 * from the admin is played as it is.
 */
export function pick(src: string, v: HTMLVideoElement, w: Window = window) {
  if (!/^\/assets\/scenes\/[\w-]+-hd\.mp4$/.test(src)) return src
  const cut = w.matchMedia('(max-width: 760px)').matches ? '-sm' : ''
  const av1 = v.canPlayType('video/mp4; codecs="av01.0.08M.08"') === 'probably' ? '.av1' : ''
  return src.replace('.mp4', `${cut}${av1}.mp4`)
}

/**
 * A silent looping backdrop over its own still.
 *
 * Phones refuse to play video in Low Power Mode, and Safari then draws a play button on anything
 * marked `autoplay`. So nothing is marked autoplay: we ask for playback in code, show the video only
 * once frames are moving, and hide it the moment it stops. The still, which drifts slowly in CSS,
 * is what everyone else sees. A first touch is allowed to start playback, so we try again then.
 *
 * The still is sharp and loads first. The footage waits until the page itself has loaded, and until it
 * is nearly on screen, so it never slows anything down; slow connections keep the still.
 */
export default function SkyVideo({ src, poster, lazy, slot }: { src: string; poster: string; lazy?: boolean; slot?: string }) {
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = box.current
    const net = (navigator as any).connection
    if (!el || net?.saveData || /2g|3g/.test(net?.effectiveType || '') || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const v = document.createElement('video')
    v.muted = true
    v.defaultMuted = true
    v.loop = true
    v.playsInline = true
    v.controls = false
    v.disablePictureInPicture = true
    for (const [k, val] of [['muted', ''], ['playsinline', ''], ['webkit-playsinline', ''], ['disableremoteplayback', ''], ['aria-hidden', 'true'], ['tabindex', '-1']]) v.setAttribute(k, val)
    v.preload = 'auto'
    let near = !lazy
    const load = () => { if (near && !v.src && document.readyState === 'complete') { v.src = pick(src, v); play() } }

    let seen = !lazy
    const hide = () => v.classList.remove('on')
    const moving = () => { if (!v.paused && v.currentTime > 0.05) v.classList.add('on') }
    const play = () => {
      if (!v.src || !seen || document.hidden || !v.paused) return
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
    const ahead = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near = true; load() } }, { rootMargin: '600px 0px' })
    ahead.observe(el.parentElement || el)
    window.addEventListener('load', load)

    document.addEventListener('visibilitychange', play)
    window.addEventListener('pageshow', play)
    window.addEventListener('touchend', play, { passive: true })
    window.addEventListener('click', play)
    el.appendChild(v)
    load()

    return () => {
      io.disconnect()
      ahead.disconnect()
      window.removeEventListener('load', load)
      document.removeEventListener('visibilitychange', play)
      window.removeEventListener('pageshow', play)
      window.removeEventListener('touchend', play)
      window.removeEventListener('click', play)
      v.pause()
      v.removeAttribute('src')
      v.load()
      v.remove()
    }
  }, [src, lazy])

  return (
    <>
      <img {...rimg(poster, '100vw', 80)} data-slot={slot && `${slot}-photo`} data-slot-video={slot && `${slot}-video`} alt="" {...(lazy ? { loading: 'lazy' as const } : { fetchPriority: 'high' as const })} decoding="async" />
      <span ref={box} className="vid" aria-hidden="true" />
    </>
  )
}
