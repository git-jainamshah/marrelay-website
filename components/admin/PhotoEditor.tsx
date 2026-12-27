'use client'

/**
 * Photos & videos: the real page, with an edit button on every picture that can be swapped.
 *
 * The page's own HTML is shown in a frame that can't run scripts, so looking at it here counts no
 * visit, loads no tracking and shows no cookie banner. The frame is as tall as the page and the
 * buttons sit on top of it, found by the data-slot attribute each swappable picture carries.
 * Swaps show here at once and reach the site when saved.
 */
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Monitor, Pencil, RotateCcw, Smartphone, X } from 'lucide-react'
import { Modal } from './ui'
import PageHeader from './PageHeader'
import SaveBar from './SaveBar'
import MediaPicker from './MediaPicker'
import { HistoryButton } from './HistoryDrawer'
import { loadSetting, saveSetting } from '@/lib/admin/client'
import { SLOT_DEFS } from '@/lib/media-slots'
import { pick } from '@/components/v3/SkyVideo'
import { rimg } from '@/lib/img'

type Page = { path: string; title: string; group: string }
type Values = Record<string, string>
type Spot = { id: string; keys: string[]; x: number; y: number; w: number; h: number }

const DEF = new Map(SLOT_DEFS.map((s) => [s.key, s]))
const SIZES = { desktop: { w: 1440, h: 900 }, phone: { w: 390, h: 760 } }
const name = (p: string) => decodeURIComponent(p.split('/').pop() || '')

/** Everything in place and still, as it looks once the page has settled. */
const STILL = `html,body{overflow:hidden!important;height:auto!important}
.v3 [data-reveal],.v3 [data-reveal]>span,.v3 [data-reveal-stagger],.v3 [data-reveal-stagger]>*{opacity:1!important;transform:none!important;clip-path:none!important;filter:none!important;animation:none!important;transition:none!important}
[data-slot]{filter:none!important;animation:none!important;transition:none!important}
.v-mcta{display:none!important}`

/** The page as a visitor gets it, without its scripts. Screen-height units become fixed sizes, as the frame is as tall as the page. */
async function readPage(path: string, screen: number) {
  const r = await fetch(path, { cache: 'no-store' })
  if (!r.ok) throw new Error()
  const doc = new DOMParser().parseFromString(await r.text(), 'text/html')
  const fixed = (css: string) => css.replace(/(-?\d*\.?\d+)[sdl]?vh\b/g, (_, n) => `${(Number(n) * screen) / 100}px`)
  doc.querySelectorAll('script, noscript, iframe, link[rel="preload"], link[rel="modulepreload"]').forEach((e) => e.remove())
  await Promise.all([...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(async (l) => {
    const s = doc.createElement('style')
    s.textContent = fixed(await (await fetch(l.getAttribute('href')!)).text())
    l.replaceWith(s)
  }))
  doc.querySelectorAll('style').forEach((s) => { if (/vh\b/.test(s.textContent || '')) s.textContent = fixed(s.textContent!) })
  doc.querySelectorAll('[style*="vh"]').forEach((e) => e.setAttribute('style', fixed(e.getAttribute('style')!)))
  doc.querySelectorAll('img[loading]').forEach((e) => e.removeAttribute('loading'))
  doc.head.insertAdjacentHTML('beforeend', `<style id="still">${STILL}</style>`)
  return `<!DOCTYPE html>${doc.documentElement.outerHTML}`
}

export default function PhotoEditor({ pages, start, spot, canEdit }: { pages: Page[]; start: string; spot?: string; canEdit: boolean }) {
  const [path, setPath] = useState(start)
  const [size, setSize] = useState<keyof typeof SIZES | null>(null)
  const [html, setHtml] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(0)
  const [tall, setTall] = useState(900)
  const [room, setRoom] = useState(0)
  const [spots, setSpots] = useState<Spot[]>([])
  const [saved, setSaved] = useState<Values | null>(null)
  const [draft, setDraft] = useState<Values>({})
  const [open, setOpen] = useState<string[] | null>(null) // a moving backdrop: its video and its still
  const [picking, setPicking] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const jump = useRef(spot)

  const value = useCallback((k: string) => draft[k] ?? saved?.[k] ?? DEF.get(k)?.defaultPath ?? '', [draft, saved])
  const changed = Object.keys(draft).filter((k) => draft[k] !== (saved?.[k] ?? DEF.get(k)?.defaultPath))
  const view = SIZES[size ?? 'desktop']
  const scale = room ? Math.min(1, room / view.w) : 0

  useEffect(() => { loadSetting<Values>('media_slots').then((v) => setSaved(v ?? {})) }, [])
  useEffect(() => {
    setSize(window.innerWidth < 760 ? 'phone' : 'desktop')
    const ro = new ResizeObserver(([e]) => setRoom(e.contentRect.width))
    if (box.current) ro.observe(box.current)
    return () => ro.disconnect()
  }, [])

  const load = useCallback(() => {
    if (!size) return
    let gone = false
    setHtml(null); setSpots([]); setFailed(false)
    readPage(path, SIZES[size].h).then((h) => { if (!gone) setHtml(h) }).catch(() => { if (!gone) setFailed(true) })
    return () => { gone = true }
  }, [path, size])
  useEffect(load, [load])
  useEffect(() => { window.history.replaceState(null, '', path === '/' ? '/admin/media' : `/admin/media?page=${path}`) }, [path])

  // start as soon as the page is laid out, without waiting for its pictures
  useEffect(() => {
    if (!html || !scale) return
    const t = setInterval(() => {
      const doc = frame.current?.contentDocument
      if (!doc?.getElementById('still') || doc.readyState === 'loading') return
      clearInterval(t)
      setReady((n) => n + 1)
    }, 50)
    return () => clearInterval(t)
  }, [html, scale > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  // measure the page and where its pictures are, again whenever its height changes
  useEffect(() => {
    const doc = frame.current?.contentDocument
    if (!ready || !doc?.body) return
    const measure = () => {
      setTall(Math.ceil(doc.body.getBoundingClientRect().height))
      const found = [...doc.querySelectorAll<HTMLElement>('[data-slot]')].flatMap((el, i): Spot[] => {
        const a = el.getBoundingClientRect(), b = (el.parentElement || el).getBoundingClientRect()
        const x = Math.max(a.left, b.left, 0), y = Math.max(a.top, b.top, 0)
        const w = Math.min(a.right, b.right, view.w) - x, h = Math.min(a.bottom, b.bottom) - y
        const keys = [el.dataset.slotVideo, el.dataset.slot].filter((k): k is string => !!k && DEF.has(k))
        return w > 24 && h > 24 && keys.length ? [{ id: `${keys[0]}-${i}`, keys, x, y, w, h }] : []
      })
      setSpots(found.sort((p, q) => q.w * q.h - p.w * p.h)) // small ones on top of big ones
    }
    const ro = new ResizeObserver(measure)
    ro.observe(doc.body)
    doc.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [ready, view.w])

  // show what is chosen, saved or not
  useEffect(() => {
    const doc = frame.current?.contentDocument
    if (!ready || !doc || !saved) return
    doc.querySelectorAll<HTMLImageElement>('img[data-slot]').forEach((el) => {
      const file = value(el.dataset.slot!), now = el.getAttribute('src') || ''
      if (now === file || now.includes(`url=${encodeURIComponent(file)}&`)) return
      const want = rimg(file, el.sizes || '100vw', 80)
      if (!want.srcSet) el.removeAttribute('srcset')
      Object.assign(el, { srcset: want.srcSet || '', src: want.src })
    })
    doc.querySelectorAll<HTMLElement>('[data-slot-video]').forEach((el) => {
      const holder = el.parentElement?.querySelector('.vid')
      const src = value(el.dataset.slotVideo!)
      if (!holder || el.dataset.playing === src) return
      el.dataset.playing = src
      const v = doc.createElement('video')
      Object.assign(v, { muted: true, loop: true, playsInline: true })
      v.src = pick(src, v)
      holder.replaceChildren(v)
      v.play().then(() => v.classList.add('on')).catch(() => {}) // the still stays
    })
  }, [ready, saved, value])

  // arriving from Files: go to that picture
  useEffect(() => {
    const s = jump.current && spots.find((x) => x.keys.includes(jump.current!))
    if (!s || !box.current) return
    const top = box.current.getBoundingClientRect().top + window.scrollY + s.y * scale - 120
    window.scrollTo({ top, behavior: 'smooth' })
  }, [spots, scale])

  const set = (k: string, v: string) => { jump.current = undefined; setDraft((d) => ({ ...d, [k]: v })) }
  const edit = (keys: string[]) => (keys.length > 1 ? setOpen(keys) : setPicking(keys[0]))
  const moved = (k: string) => value(k) !== DEF.get(k)?.defaultPath

  async function save() {
    setBusy(true)
    // start from what is saved now, so a colleague's swap elsewhere is kept
    const next: Values = {}
    for (const [k, v] of Object.entries({ ...((await loadSetting<Values>('media_slots')) ?? {}), ...draft })) if (DEF.has(k) && v !== DEF.get(k)!.defaultPath) next[k] = v
    if (await saveSetting('media_slots', next)) { setSaved(next); setDraft({}) }
    setBusy(false)
  }

  const groups = useMemo(() => [...new Set(pages.map((p) => p.group))], [pages])

  return (
    <div className="ad-page ad-ph">
      <PageHeader title="Photos & videos" description={canEdit ? 'This is your real page. Pick any photo or video on it to swap it.' : 'Your account can look but not change photos.'}
        actions={<HistoryButton settingKey="media_slots" onRestored={(v) => { setSaved(v ?? {}); setDraft({}) }} />} />

      <div className="ad-ph-bar">
        <select className="ad-select" aria-label="Page" value={path} onChange={(e) => { jump.current = undefined; setPath(e.target.value) }}>
          {groups.map((g) => <optgroup key={g} label={g}>{pages.filter((p) => p.group === g).map((p) => <option key={p.path} value={p.path}>{p.title}</option>)}</optgroup>)}
        </select>
        <div className="ad-seg small">
          <button type="button" className={size === 'desktop' ? 'on' : ''} aria-pressed={size === 'desktop'} onClick={() => setSize('desktop')}><Monitor size={14} /> Desktop</button>
          <button type="button" className={size === 'phone' ? 'on' : ''} aria-pressed={size === 'phone'} onClick={() => setSize('phone')}><Smartphone size={14} /> Phone</button>
        </div>
        <a className="ad-btn-ghost sm" href={path} target="_blank" rel="noopener"><ExternalLink size={14} /> View page</a>
      </div>

      <div ref={box} className="ad-ph-stage">
        {failed ? (
          <div className="ad-empty"><b>This page could not be opened</b><button className="ad-btn-ghost sm" onClick={load}>Try again</button></div>
        ) : !html || !scale ? <div className="ad-skel" style={{ height: 480 }} /> : (
          <div className="ad-ph-page" style={{ width: view.w * scale, height: tall * scale }}>
            <iframe ref={frame} title="Page preview" sandbox="allow-same-origin" tabIndex={-1} srcDoc={html} onLoad={() => setReady((n) => n + 1)}
              style={{ width: view.w, height: tall, transform: `scale(${scale})` }} />
            {spots.map((s) => {
              const label = DEF.get(s.keys[0])!.section
              return (
                <div key={s.id} className={`ad-ph-spot${s.keys.some((k) => changed.includes(k)) ? ' new' : ''}${s.w * scale < 190 || s.h * scale < 90 ? ' tiny' : ''}`} style={{ left: s.x * scale, top: s.y * scale, width: s.w * scale, height: s.h * scale }}
                  onClick={canEdit ? () => edit(s.keys) : undefined}>
                  {canEdit && <button type="button" aria-label={`Change: ${label}`} title={label} onClick={(e) => { e.stopPropagation(); edit(s.keys) }}><Pencil size={14} /><span>{s.keys.length > 1 ? 'Change video' : 'Change photo'}</span></button>}
                  {canEdit && s.keys.length === 1 && moved(s.keys[0]) && <button type="button" aria-label={`Put back the original: ${label}`} title="Put back the original" onClick={(e) => { e.stopPropagation(); set(s.keys[0], DEF.get(s.keys[0])!.defaultPath) }}><RotateCcw size={14} /></button>}
                </div>
              )
            })}
          </div>
        )}
      </div>
      {html && ready > 0 && spots.length === 0 && <p className="ad-mut" style={{ marginTop: 16 }}>This page has no photos to swap.</p>}

      {open && (
        <Modal onClose={() => setOpen(null)}>
          <button className="ad-icon-btn ad-modal-x" onClick={() => setOpen(null)} aria-label="Close"><X size={16} /></button>
          <h3>Moving background</h3>
          <p className="ad-mut" style={{ fontSize: 15, marginBottom: 20 }}>The photo shows first, then the video plays over it. Pick two that match.</p>
          {open.map((k) => {
            const video = DEF.get(k)!.kind === 'video'
            return (
              <div key={k} className="ad-ph-pair">
                {video ? <video key={value(k)} src={value(k)} muted playsInline preload="metadata" /> : <img {...rimg(value(k), '160px')} alt="" />}
                <div>
                  <b>{video ? 'Video' : 'Photo'}</b>
                  <span>{name(value(k))}</span>
                  <div>
                    <button className="ad-btn-ghost sm" onClick={() => setPicking(k)}>Change</button>
                    {moved(k) && <button className="ad-btn-ghost sm" onClick={() => set(k, DEF.get(k)!.defaultPath)}>Put back original</button>}
                  </div>
                </div>
              </div>
            )
          })}
          <button className="ad-btn" style={{ marginTop: 22 }} onClick={() => setOpen(null)}>Done</button>
        </Modal>
      )}
      {picking && <MediaPicker accept={DEF.get(picking)!.kind} onClose={() => setPicking(null)} onPick={(p) => { set(picking, p); setPicking(null) }} />}

      <SaveBar dirty={changed.length > 0} busy={busy} onSave={save} onDiscard={() => setDraft({})} label="Put on the site"
        note={`${changed.length} swap${changed.length === 1 ? '' : 's'}, only visible here until you save.`} />
    </div>
  )
}
