'use client'

import { useId, useState } from 'react'
import { Money } from './Money'

/**
 * The diagrams in the articles. They are page elements, not scaled pictures, so
 * on a phone they reflow and keep their text at reading size. Most can be
 * tried: the starting state always tells the whole story without a tap.
 * Styles: "figures" in app/v3-journal.css.
 */

function Switch<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="fg-sw" role="group" aria-label={label}>
      {options.map(([k, t]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>{t}</button>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- consent */

const SIGNALS: [string, string][] = [
  ['analytics_storage', 'Analytics cookies'],
  ['ad_storage', 'Advertising cookies'],
  ['ad_user_data', 'Sending user data for ads'],
  ['ad_personalization', 'Personalised ads'],
]
const CONSENT = {
  wait: { on: false, step: 1, t: 'Tags load, but held back.', d: 'No cookies and no identifiers until the visitor picks.' },
  yes: { on: true, step: 2, t: 'Full measurement.', d: 'The update unlocks cookies, conversions and remarketing.' },
  no: { on: false, step: 2, t: 'Still no cookies.', d: 'Google gets anonymous signals and models the gap.' },
}

export function ConsentFlow() {
  const [s, set] = useState<keyof typeof CONSENT>('wait')
  const c = CONSENT[s]
  return (
    <div className="fg">
      <Switch label="What the visitor does" value={s} onChange={set} options={[['wait', 'Not chosen yet'], ['yes', 'Accepts'], ['no', 'Declines']]} />
      <ol className="fg-rail" data-step={c.step}>
        {['Defaults set to denied', 'Google tags load', 'Visitor chooses'].map((t, i) => (
          <li key={t} className={i <= c.step ? 'on' : undefined}><i aria-hidden="true" />{t}</li>
        ))}
      </ol>
      <ul className="fg-sig">
        {SIGNALS.map(([k, d]) => (
          <li key={k} className={c.on ? 'on' : undefined}>
            <span><code>{k}</code><small>{d}</small></span>
            <b>{c.on ? 'Granted' : 'Denied'}</b>
            <i className="tg" aria-hidden="true" />
          </li>
        ))}
      </ul>
      <p className="fg-out" aria-live="polite"><b>{c.t}</b> {c.d}</p>
    </div>
  )
}

/* -------------------------------------------------------- core web vitals */

const METERS = [
  { k: 'LCP', n: 'Loading', max: 6, step: 0.1, a: 2.5, b: 4, start: 4.1, f: (v: number) => `${v.toFixed(1)}s` },
  { k: 'INP', n: 'Response to a tap', max: 800, step: 10, a: 200, b: 500, start: 180, f: (v: number) => `${v}ms` },
  { k: 'CLS', n: 'Jumping around', max: 0.4, step: 0.01, a: 0.1, b: 0.25, start: 0.28, f: (v: number) => v.toFixed(2) },
]

// whole numbers: fractions adding up to less than 1fr would leave part of the bar empty
const zones = (m: (typeof METERS)[number]) => [m.a, m.b - m.a, m.max - m.b].map((x) => `${Math.round(x * 1000)}fr`).join(' ')

export function CwvMeters() {
  const [v, set] = useState(METERS.map((m) => m.start))
  const grade = METERS.map((m, i) => (v[i] <= m.a ? 0 : v[i] <= m.b ? 1 : 2))
  const bad = METERS.filter((_, i) => grade[i] > 0).map((m) => m.k)
  return (
    <div className="fg">
      <p className="fg-t">Slide to your own numbers.</p>
      {METERS.map((m, i) => (
        <label key={m.k} className="fg-m" data-g={grade[i]}>
          <span className="hd"><b>{m.k}</b> <span>{m.n}</span><strong>{m.f(v[i])} <em>{['Good', 'Needs work', 'Poor'][grade[i]]}</em></strong></span>
          <span className="tr">
            <span className="z" style={{ gridTemplateColumns: zones(m) }} aria-hidden="true"><i /><i /><i /></span>
            <input type="range" min={0} max={m.max} step={m.step} value={v[i]} aria-label={`${m.k}, ${m.n}`} aria-valuetext={`${m.f(v[i])}, ${['good', 'needs work', 'poor'][grade[i]]}`}
              onChange={(e) => set(v.map((x, n) => (n === i ? Number(e.target.value) : x)))} />
          </span>
          <span className="ax" style={{ gridTemplateColumns: zones(m) }} aria-hidden="true"><span>{m.f(m.a)}</span><span>{m.f(m.b)}</span><span /></span>
        </label>
      ))}
      <p className="fg-out" aria-live="polite">
        {bad.length ? <><b>Fix {bad.join(' and ')} first.</b> Google wants all three left of the first mark.</> : <><b>All three pass.</b> Leave them alone and work on something else.</>}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------ cad formats */

const ring = (n: number, rx: number, ry: number, cy: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + Math.PI / n
    return [+(90 + rx * Math.cos(a)).toFixed(1), +(cy + ry * Math.sin(a)).toFixed(1)] as const
  })
const path = (p: readonly (readonly [number, number])[]) => `M${p.map((x) => x.join(' ')).join('L')}Z`

export function CadFormats() {
  const [n, set] = useState(10)
  const top = ring(n, 66, 22, 46), low = ring(n, 66, 22, 104), hole = ring(n, 26, 8.6, 46)
  const sides: string[] = []
  top.forEach((p, i) => {
    const j = (i + 1) % n
    if (p[1] + top[j][1] < 91.9) return // back of the part
    sides.push(`M${p.join(' ')}L${low[i].join(' ')}L${low[j].join(' ')}L${top[j].join(' ')}ZM${p.join(' ')}L${low[j].join(' ')}`)
  })
  return (
    <div className="fg">
      <p className="fg-t">One part, saved three ways.</p>
      <div className="fg-cad">
        <div>
          <svg viewBox="0 0 180 150" aria-hidden="true">
            <g className="thin"><path d="M90 4V122M31 63H149" strokeDasharray="9 3 2 3" /><path d="M42 63V138M138 63V138M42 134H138" /><path d="M42 134l7-2.5v5zM138 134l-7-2.5v5z" className="fill" /></g>
            <circle cx="90" cy="63" r="48" /><circle cx="90" cy="63" r="19" />
            <rect x="74" y="126" width="32" height="15" className="bg" /><text x="90" y="138" textAnchor="middle">Ø 120</text>
          </svg>
          <b>2D drawing</b><span>Flat, with dimensions. For reading, quoting and cutting.</span><code>DWG, DXF, PDF</code>
        </div>
        <div>
          <svg viewBox="0 0 180 150" aria-hidden="true">
            <path className="face" d="M24 46V104A66 22 0 0 0 156 104V46A66 22 0 0 1 24 46Z" />
            <ellipse className="bg" cx="90" cy="46" rx="66" ry="22" /><ellipse className="hole" cx="90" cy="46" rx="26" ry="8.6" />
          </svg>
          <b>Precise 3D</b><span>A curve stays a true curve. For machining and moulding.</span><code>STEP, IGES</code>
        </div>
        <div className="mesh">
          <svg viewBox="0 0 180 150" aria-hidden="true">
            <path className="face" d={sides.join('')} /><path className="bg" d={path(top)} /><path className="hole" d={path(hole)} />
            <path d={top.map((p, i) => `M${p.join(' ')}L${hole[i].join(' ')}L${top[(i + n - 1) % n].join(' ')}`).join('')} />
          </svg>
          <b>Mesh</b><span>Curves become flat triangles. For 3D printing only.</span><code>STL, 3MF</code>
        </div>
      </div>
      <label className="fg-r">
        <span>Mesh detail</span>
        <input type="range" min={6} max={48} step={2} value={n} onChange={(e) => set(Number(e.target.value))} aria-valuetext={`${n} sides`} />
        <b>{n} sides</b>
      </label>
      <p className="fg-out"><b>{n < 20 ? 'Too coarse: the flats will show when printed.' : n < 36 ? 'Closer, but still not a circle.' : 'It looks round. It still is not.'}</b> Only the precise file holds the real curve.</p>
    </div>
  )
}

/* ----------------------------------------------------------- redirect map */

export function RedirectMap() {
  return (
    <div className="fg fg-red">
      {[
        { ok: true, h: 'With a redirect', code: '301', to: '/services/web-development', r: 'Rankings move with it. Old links still count.' },
        { ok: false, h: 'Without one', code: '404', to: 'Page not found', r: 'Rankings are lost. Old links point nowhere.' },
      ].map((x) => (
        <div key={x.code} className={x.ok ? 'ok' : 'no'}>
          <p className="fg-t">{x.h}</p>
          <div className="ln">
            <span className="u"><small>Old address</small><code>/services-web</code></span>
            <span className="ar"><b>{x.code}</b><i aria-hidden="true" /></span>
            <span className="u"><small>{x.ok ? 'New address' : 'Nothing here'}</small><code>{x.to}</code></span>
          </div>
          <p className="rs">{x.r}</p>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------ redesign recovery */

const WEEKS = [
  { w: 0, l: 'Launch', a: 100, b: 100, t: 'Check robots.txt, noindex and your top ten redirects today.' },
  { w: 1, l: '1', a: 84, b: 78, t: 'Both look the same. Look for a jump in 404s in Search Console.' },
  { w: 2, l: '2', a: 87, b: 66, t: 'Down 10 to 20% and turning up is normal.' },
  { w: 4, l: '4', a: 99, b: 57, t: 'You should be back near the start. Down 40% means something is broken.' },
  { w: 8, l: '8', a: 106, b: 52, t: 'At or above the old line. If not, it will not fix itself.' },
]
const X = (w: number) => 3 + (w / 8) * 94
const Y = (v: number) => ((115 - v) / 75) * 100

export function RedesignRecovery() {
  const [i, set] = useState(3)
  const p = WEEKS[i]
  const line = (k: 'a' | 'b') => WEEKS.map((x, n) => `${n ? 'L' : 'M'}${X(x.w)} ${Y(x[k])}`).join('')
  return (
    <div className="fg">
      <p className="fg-t">Search traffic after a relaunch</p>
      <div className="fg-ch">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="A healthy relaunch dips about 15% in week one and is back by week four. A broken one keeps falling and is down more than 40% at week four.">
          <path className="base" d={`M0 ${Y(100)}H100`} />
          <path className="cur" d={`M${X(p.w)} 0V100`} />
          <path className="b" d={line('b')} /><path className="a" d={line('a')} />
        </svg>
        <span className="lb" style={{ top: `${Y(100)}%` }}>Before</span>
        <span className="nm" style={{ top: `${Y(106)}%` }}>Healthy</span>
        <span className="nm r" style={{ top: `${Y(52)}%` }}>Broken</span>
        <i className="dot" style={{ left: `${X(p.w)}%`, top: `${Y(p.a)}%` }} /><i className="dot r" style={{ left: `${X(p.w)}%`, top: `${Y(p.b)}%` }} />
      </div>
      <div className="fg-wk" role="group" aria-label="Week after launch">
        {WEEKS.map((x, n) => (
          <button key={x.w} type="button" aria-pressed={n === i} style={{ left: `${X(x.w)}%` }} aria-label={x.w ? `Week ${x.l}` : 'Launch day'} onClick={() => set(n)} onMouseEnter={() => set(n)}>
            {x.w ? <><span className="lg">Week </span><span className="sm">W</span>{x.l}</> : <><span className="lg">Launch</span><span className="sm">W0</span></>}
          </button>
        ))}
      </div>
      <p className="fg-out" aria-live="polite"><b>{p.w ? <>Healthy {p.a}%, broken {p.b}% of old traffic.</> : 'Both start level.'}</b> {p.t}</p>
      <p className="fg-n">Illustrative figures, to show the shape.</p>
    </div>
  )
}

/* ----------------------------------------------------- platform trade-off */

const PLATFORMS = [
  { k: 'wp', n: 'WordPress', d: ['Most freedom', 5], u: ['Most upkeep', 5], l: 'Easy to leave' },
  { k: 'wf', n: 'Webflow', d: ['Least freedom', 2], u: ['Least upkeep', 1], l: 'Leaving means rebuilding' },
  { k: 'cu', n: 'Custom', d: ['Exactly what you specify', 4], u: ['Rarely needs any', 2], l: 'Easy to leave' },
] as const
const WANT = {
  wp: 'WordPress. It is the easiest to publish in, and anyone can work on it later.',
  wf: 'Webflow. Nothing to update, for a predictable monthly fee.',
  cu: 'Custom. Built to do that one job, as long as you can edit it afterwards.',
}

export function PlatformTradeoff() {
  const [s, set] = useState<keyof typeof WANT>('wp')
  const bar = (v: number) => <i className="br" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= v ? 'on' : undefined} />)}</i>
  return (
    <div className="fg">
      <p className="fg-t">What matters most to you?</p>
      <Switch label="What matters most" value={s} onChange={set} options={[['wp', 'Publishing often'], ['wf', 'No upkeep'], ['cu', 'A special feature']]} />
      <div className="fg-pl">
        {PLATFORMS.map((p) => (
          <div key={p.k} className={p.k === s ? 'on' : undefined}>
            <b>{p.n}</b>
            <span>{bar(p.d[1])}<small>{p.d[0]}</small></span>
            <span>{bar(p.u[1])}<small>{p.u[0]}</small></span>
            <span className="lv"><small>{p.l}</small></span>
          </div>
        ))}
      </div>
      <p className="fg-out" aria-live="polite"><b>{WANT[s].split('. ')[0]}.</b> {WANT[s].split('. ').slice(1).join('. ')}</p>
      <p className="fg-n">Bars are our judgement, not a measurement.</p>
    </div>
  )
}

/* ----------------------------------------------------- chatgpt ads chain */

const CHAIN = [
  ['Ad click', 'ChatGPT adds a reference to your link', '?oppref=...'],
  ['Landing page', 'The Pixel reads it and stores it', '__oppref'],
  ['Conversion', 'Your event fires with it attached', 'lead_created'],
  ['Ads Manager', 'Matched back to the click', '1 conversion'],
]

export function OaiMeasureFlow() {
  const [s, set] = useState<'ok' | 'lost'>('ok')
  const lost = s === 'lost'
  return (
    <div className="fg">
      <Switch label="State of the chain" value={s} onChange={set} options={[['ok', 'Working'], ['lost', 'A redirect drops the reference']]} />
      <ol className={`fg-chn${lost ? ' lost' : ''}`}>
        {CHAIN.map(([t, d, c], i) => (
          <li key={t}>
            <i aria-hidden="true" />
            <b>{t}</b><span>{lost && i ? ['', 'The Pixel finds nothing to store', 'Your event fires, but alone', 'Nothing to match'][i] : d}</span>
            <code>{lost && i ? ['', 'no __oppref', 'lead_created', '0 conversions'][i] : c}</code>
          </li>
        ))}
      </ol>
      <p className="fg-out" aria-live="polite">{lost ? <><b>The sale happened. The ad gets no credit.</b> Test every redirect with ?oppref=test on the end.</> : <><b>The reference has to survive all four steps.</b> Lose it once and the ad looks like it failed.</>}</p>
    </div>
  )
}

/* ------------------------------------------------------------- cpm / cpc */

export function CpmVsCpc() {
  const [cpm, setCpm] = useState(25)
  const [ctr, setCtr] = useState(0.8)
  const [cpc, setCpc] = useState(2.5)
  const id = useId()
  const visit = cpm / (10 * ctr)
  const max = Math.max(visit, cpc)
  const win = Math.abs(visit - cpc) < 0.005 ? null : visit < cpc ? 'CPM' : 'CPC'
  const usd = (n: number) => `$${n.toFixed(2)}`
  const field = (k: string, l: string, v: number, set: (n: number) => void, min: number, mx: number, step: number, show: string) => (
    <label className="fg-r" htmlFor={id + k}>
      <span>{l}</span><input id={id + k} type="range" min={min} max={mx} step={step} value={v} onChange={(e) => set(Number(e.target.value))} aria-valuetext={show} /><b>{show}</b>
    </label>
  )
  return (
    <div className="fg">
      <p className="fg-t">What does one visit really cost?</p>
      {field('m', 'Price per 1,000 views', cpm, setCpm, 5, 60, 1, usd(cpm))}
      {field('t', 'People who click', ctr, setCtr, 0.1, 3, 0.1, `${ctr.toFixed(1)}%`)}
      {field('c', 'Price per click', cpc, setCpc, 0.25, 8, 0.25, usd(cpc))}
      <div className="fg-bars">
        {([['CPM', 'You pay when it is seen', visit], ['CPC', 'You pay when they arrive', cpc]] as const).map(([k, d, v]) => (
          <div key={k} className={win === k ? 'on' : undefined}>
            <span><b>{k}</b> {d}</span><strong>{usd(v)}</strong>
            <i aria-hidden="true"><i style={{ width: `${(v / max) * 100}%` }} /></i>
          </div>
        ))}
      </div>
      <p className="fg-out" aria-live="polite"><b>{win ? `${win} is cheaper per visit here.` : 'They cost the same here.'}</b> CPM only wins when more than {(cpm / (10 * cpc)).toFixed(1)}% of people click.</p>
      <p className="fg-n">Example numbers, not quoted rates. Slide in your own.</p>
    </div>
  )
}

/* -------------------------------------------------------- five-year cost */

const ROUTES: [string, number, number, string?][] = [
  ['DIY on Squarespace', 0, 1500, 'plus 40 hours of your time'],
  ['Budget freelancer', 500, 1000, 'often plus a rebuild'],
  ['Experienced freelancer', 3000, 1000],
  ['Small studio, fixed price', 8000, 1000],
  ['Mid-size agency', 30000, 12000],
]

export function FiveYearCost() {
  return (
    <div className="fg">
      <p className="fg-t">Total over five years</p>
      <p className="fg-k"><span><i />Up front</span><span><i className="g" />Running costs</span></p>
      <div className="fg-bars five">
        {ROUTES.map(([n, up, run, note]) => (
          <div key={n}>
            <span><b>{n}</b>{note && <> {note}</>}</span><strong><Money cad={up + run} /></strong>
            <i aria-hidden="true">{up > 0 && <i style={{ width: `${(up / 42000) * 100}%` }} />}<i className="g" style={{ width: `${(run / 42000) * 100}%` }} /></i>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------ google tag gateway */

type Link = [title: string, text: string, code: string, bad?: boolean]
const Chain = ({ items }: { items: Link[] }) => (
  <ol className="fg-chn">
    {items.map(([t, d, c, bad]) => <li key={t} className={bad ? 'bad' : undefined}><i aria-hidden="true" /><b>{t}</b><span>{d}</span><code>{c}</code></li>)}
  </ol>
)

const ROUTE: Record<'with' | 'without', Link[]> = {
  with: [
    ['Page opens', 'A visitor lands on your site', 'yoursite.com'],
    ['Tag loads', 'From your own address', '/metrics'],
    ['Visit is counted', 'Sent to your own address', '/metrics'],
    ['Google gets it', 'Your CDN passes it on', 'Analytics and Ads'],
  ],
  without: [
    ['Page opens', 'A visitor lands on your site', 'yoursite.com'],
    ['Tag loads', 'From Google', 'googletagmanager.com'],
    ['Visit is counted', 'Sent straight to Google', 'google-analytics.com'],
    ['Google gets it', 'If nothing blocked it on the way', 'Analytics and Ads'],
  ],
}

export function GatewayRoute() {
  const [s, set] = useState<'with' | 'without'>('with')
  return (
    <div className="fg">
      <Switch label="Route" value={s} onChange={set} options={[['with', 'With the gateway'], ['without', 'Without it']]} />
      <Chain items={ROUTE[s]} />
      <p className="fg-out" aria-live="polite">{s === 'with' ? <><b>Your domain does the talking.</b> The browser deals with one address: yours.</> : <><b>The browser talks to Google directly.</b> This is how most sites work today.</>}</p>
    </div>
  )
}

const ORDER: Record<'on' | 'off', Link[]> = {
  on: [
    ['Added tag starts', 'Cloudflare put it at the top', 'gtm.js'],
    ['Google Ads runs', 'Nobody has told it no', 'page_view sent', true],
    ['Consent arrives', 'The refusal is read, too late', 'ad_storage: denied'],
    ['Your own tag', 'Never gets a say', 'already running'],
  ],
  off: [
    ['Consent arrives', 'The refusal is read first', 'ad_storage: denied'],
    ['Your own tag starts', 'It already knows the answer', 'gtm.js'],
    ['Google Ads waits', 'It needs a yes', 'nothing stored'],
    ['Visitor moves on', 'The refusal holds', 'no _gcl_au'],
  ],
}

export function GatewayConsent() {
  const [s, set] = useState<'on' | 'off'>('on')
  return (
    <div className="fg">
      <Switch label="Set up tag" value={s} onChange={set} options={[['on', '"Set up tag" on'], ['off', '"Set up tag" off']]} />
      <Chain items={ORDER[s]} />
      <p className="fg-out" aria-live="polite">{s === 'on' ? <><b>The visitor said no. Google Ads ran anyway.</b> Every setting in Tag Manager was correct.</> : <><b>Consent first, tags second.</b> The gateway still works, and so does the banner.</>}</p>
    </div>
  )
}
