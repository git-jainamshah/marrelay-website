'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'

/** A silent looping backdrop over its own still. The still stays for reduced motion and data saver. */
export default function SkyVideo({ src, poster }: { src: string; poster: string }) {
  const [play, setPlay] = useState(false)
  useEffect(() => {
    const saver = (navigator as any).connection?.saveData
    setPlay(!saver && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])
  return (
    <>
      <img src={poster} alt="" fetchPriority="high" decoding="async" />
      {play && <video src={src} autoPlay muted loop playsInline aria-hidden="true" onPlaying={(e) => e.currentTarget.classList.add('on')} />}
    </>
  )
}
