'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'
import { rimg } from '@/lib/img'

/**
 * A silent looping backdrop over its own still. The still stays for reduced motion and data saver.
 * `small` is an upright, lighter cut for phones.
 */
export default function SkyVideo({ src, small, poster }: { src: string; small?: string; poster: string }) {
  const [file, setFile] = useState('')
  useEffect(() => {
    const saver = (navigator as any).connection?.saveData
    if (saver || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setFile(small && matchMedia('(max-width: 760px)').matches ? small : src)
  }, [src, small])
  return (
    <>
      <img {...rimg(poster)} alt="" fetchPriority="high" decoding="async" />
      {file && <video src={file} autoPlay muted loop playsInline aria-hidden="true" onPlaying={(e) => e.currentTarget.classList.add('on')} />}
    </>
  )
}
