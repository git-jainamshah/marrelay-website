'use client'

import { useState, type ReactNode } from 'react'

/** Pick a platform, see its steps. All panels are rendered, so search engines and find-in-page get them too. */
export default function Platforms({ label, names, panels }: { label: string; names: string[]; panels: ReactNode[] }) {
  const [at, set] = useState(0)
  return (
    <div className="fg fg-pf">
      <div className="fg-sw" role="group" aria-label={label}>
        {names.map((n, i) => (
          <button key={n} type="button" aria-pressed={at === i} onClick={() => set(i)}>{n}</button>
        ))}
      </div>
      {panels.map((p, i) => <div key={names[i]} className="pf" hidden={at !== i}>{p}</div>)}
    </div>
  )
}
