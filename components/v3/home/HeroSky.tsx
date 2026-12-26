'use client'

import { useEffect, useState } from 'react'
import SkyVideo from '@/components/v3/SkyVideo'

/** Hero footage on trial. Once one is picked, make it the home-sky default and delete this file. */
const SCENES = [
  { k: 'a', name: 'Dunes', file: 'dunes-dusk' },
  { k: 'b', name: 'Hills', file: 'hills-clouds' },
  { k: 'c', name: 'Sea', file: 'violet-sea' },
]

/** Previews only: the hero with a small A / B / C switch. A scene can be linked to as /?hero=a */
export default function HeroSky() {
  const [k, setK] = useState('b')
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('hero')
    if (SCENES.some((s) => s.k === q)) setK(q!)
  }, [])
  const at = `/assets/scenes/${SCENES.find((s) => s.k === k)!.file}`
  return (
    <>
      <div className={`sky sc-${k}`}><SkyVideo key={k} src={`${at}.mp4`} small={`${at}-sm.mp4`} poster={`${at}.jpg`} /></div>
      <div className="v-try" role="group" aria-label="Compare hero videos">
        {SCENES.map((s) => (
          <button key={s.k} type="button" aria-pressed={s.k === k} onClick={() => setK(s.k)}>{s.k.toUpperCase()}<span> {s.name}</span></button>
        ))}
      </div>
    </>
  )
}
