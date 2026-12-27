'use client'

/**
 * Photos & videos: the live site in a frame, with an edit button on every picture that can be swapped.
 *
 * It is the real, running page: it scrolls, plays and follows links like it does for a visitor. The
 * buttons are pinned to each element with a data-slot attribute, in a layer of their own above the
 * page. The frame's name tells the site not to count the visit (lib/editing.ts).
 * Swaps show here at once and reach the site when saved.
 */
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Monitor, Smartphone, X } from 'lucide-react'
import { Modal } from './ui'
import PageHeader from './PageHeader'
import SaveBar from './SaveBar'
import MediaPicker from './MediaPicker'
import { HistoryButton } from './HistoryDrawer'
import { loadSetting, saveSetting } from '@/lib/admin/client'
import { SLOT_DEFS } from '@/lib/media-slots'
import { pick } from '@/components/v3/SkyVideo'
import { rimg } from '@/lib/img'
import { EDIT_FRAME } from '@/lib/editing'

type Page = { path: string; title: string; group: string }
type Values = Record<string, string>
type Live = { value: (k: string) => string; changed: string[]; scale: number; canEdit: boolean; edit: (keys: string[]) => void; reset: (k: string) => void }

const DEF = new Map(SLOT_DEFS.map((s) => [s.key, s]))
const SIZES = { desktop: 1440, phone: 390 }
const name = (p: string) => decodeURIComponent(p.split('/').pop() || '')

const PENCIL = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z"/></svg>'
const BACK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>'
/** Under the site's own header (40) and menus, over everything else. */
const LAYER = `:host{position:absolute;top:0;left:0;width:0;height:0;z-index:39}
.spot{position:absolute;pointer-events:none;box-sizing:border-box}
.spot.new{box-shadow:inset 0 0 0 3px #D7262C}
.spot:has(button:hover),.spot:focus-within{box-shadow:inset 0 0 0 3px #0E0E0D,inset 0 0 0 6px #fff}
.bar{position:absolute;right:12px;display:flex;gap:6px;transform:scale(var(--up));transform-origin:100% 0}
button{pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;min-width:36px;padding:0 10px;border:0;border-radius:999px;background:rgba(255,255,255,.94);color:#0E0E0D;font:500 14px/1 'Geist',system-ui,sans-serif;white-space:nowrap;cursor:pointer;box-shadow:0 4px 16px rgba(14,14,13,.28)}
button:hover,button:focus-visible{background:#0E0E0D;color:#fff;outline:0}
button span{display:none}
.wide button:hover span,.wide button:focus-visible span{display:inline}`

/** Keep each picture showing what is chosen here, saved or not. */
function show(el: HTMLElement, win: Window, value: Live['value']) {
  if (el instanceof (win as any).HTMLImageElement) {
    const img = el as HTMLImageElement
    const file = value(img.dataset.slot!), now = img.getAttribute('src') || ''
    if (now !== file && !now.includes(`url=${encodeURIComponent(file)}&`)) {
      const want = rimg(file, img.sizes || '100vw', 80)
      if (want.srcSet) img.srcset = want.srcSet; else img.removeAttribute('srcset')
      img.src = want.src
    }
  }
  const v = el.dataset.slotVideo && el.parentElement?.querySelector<HTMLVideoElement>('.vid video')
  if (!v || !v.src) return
  const want = new URL(pick(value(el.dataset.slotVideo!), v, win), win.location.href).href
  if (v.src !== want) { v.src = want; v.play().catch(() => {}) }
}

/** Put a button on every picture in the page and keep it there while the page moves. Runs each frame. */
function pin(doc: Document, win: Window, pins: Map<HTMLElement, HTMLElement>, live: Live) {
  let host = doc.getElementById('mr-pins')
  if (!host) {
    host = doc.createElement('div')
    host.id = 'mr-pins'
    host.attachShadow({ mode: 'open' }).innerHTML = `<style>${LAYER}</style>`
    doc.documentElement.append(host)
    pins.clear()
  }
  const up = 1 / live.scale
  host.style.setProperty('--up', String(up))
  const top = Math.max(0, doc.querySelector('.v3 > header')?.getBoundingClientRect().bottom || 0)
  const found = new Set(doc.querySelectorAll<HTMLElement>('[data-slot]'))
  pins.forEach((p, el) => { if (!found.has(el)) { p.remove(); pins.delete(el) } })
  found.forEach((el) => {
    show(el, win, live.value)
    const keys = [el.dataset.slotVideo, el.dataset.slot].filter((k): k is string => !!k && DEF.has(k))
    if (!live.canEdit || !keys.length) return
    let p = pins.get(el)
    if (!p) {
      const label = DEF.get(keys[0])!.section
      p = doc.createElement('div')
      p.innerHTML = `<div class="bar"><button type="button" data-a="edit">${PENCIL}<span>${keys.length > 1 ? 'Change video' : 'Change photo'}</span></button><button type="button" data-a="back">${BACK}</button></div>`
      const [edit, back] = p.querySelectorAll('button')
      edit.setAttribute('aria-label', `Change: ${label}`)
      back.setAttribute('aria-label', `Put back the original: ${label}`)
      back.title = 'Put back the original'
      p.dataset.key = keys[0]
      host!.shadowRoot!.append(p)
      pins.set(el, p)
    }
    // only the part that can be seen: pictures are cropped by the box around them
    const a = el.getBoundingClientRect(), b = (el.parentElement || el).getBoundingClientRect()
    const x = Math.max(a.left, b.left, 0), y = Math.max(a.top, b.top)
    const w = Math.min(a.right, b.right, win.innerWidth) - x, h = Math.min(a.bottom, b.bottom) - y
    // the button stays in view below the header while a tall picture scrolls by
    const drop = Math.max(12, Math.min(top + 12 - y, h - 36 * up - 12))
    const css = w > 24 && h > 24 ? `left:${Math.round(x + win.scrollX)}px;top:${Math.round(y + win.scrollY)}px;width:${Math.round(w)}px;height:${Math.round(h)}px` : 'display:none'
    if (p.dataset.css !== css) { p.dataset.css = css; p.style.cssText = css }
    const bar = p.firstElementChild as HTMLElement, at = `${Math.round(drop)}px`
    if (bar.style.top !== at) bar.style.top = at
    const cls = `spot${keys.some((k) => live.changed.includes(k)) ? ' new' : ''}${w > 200 * up ? ' wide' : ''}`
    if (p.className !== cls) p.className = cls
    const back = p.querySelector<HTMLElement>('[data-a="back"]')!
    const hide = keys.length > 1 || live.value(keys[0]) === DEF.get(keys[0])!.defaultPath ? 'none' : ''
    if (back.style.display !== hide) back.style.display = hide
  })
}

export default function PhotoEditor({ pages, start, spot, canEdit }: { pages: Page[]; start: string; spot?: string; canEdit: boolean }) {
  const [path, setPath] = useState(start)
  const [size, setSize] = useState<keyof typeof SIZES | null>(null)
  const [room, setRoom] = useState({ w: 0, h: 0 })
  const [ready, setReady] = useState(false)
  const [saved, setSaved] = useState<Values | null>(null)
  const [draft, setDraft] = useState<Values>({})
  const [open, setOpen] = useState<string[] | null>(null) // a moving backdrop: its video and its still
  const [picking, setPicking] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const jump = useRef(spot)
  const first = useRef(start)
  const going = useRef<string | null>(null)
  const live = useRef<Live>(null!)

  const value = useCallback((k: string) => draft[k] ?? saved?.[k] ?? DEF.get(k)?.defaultPath ?? '', [draft, saved])
  const changed = Object.keys(draft).filter((k) => draft[k] !== (saved?.[k] ?? DEF.get(k)?.defaultPath))
  const wide = SIZES[size ?? 'desktop']
  const scale = room.w ? Math.min(1, room.w / wide) : 0

  useEffect(() => { loadSetting<Values>('media_slots').then((v) => setSaved(v ?? {})) }, [])
  useEffect(() => {
    setSize(window.innerWidth < 760 ? 'phone' : 'desktop')
    const el = box.current
    if (!el) return
    const fit = () => setRoom({ w: el.clientWidth, h: Math.max(420, Math.min(window.innerHeight - 150, 1000)) })
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { window.history.replaceState(null, '', path === '/' ? '/admin/media' : `/admin/media?page=${path}`) }, [path])

  const go = (p: string) => {
    jump.current = undefined
    going.current = p
    setPath(p); setReady(false)
    frame.current?.contentWindow?.location.assign(p)
  }

  // follow the page inside the frame
  const loaded = !!saved && scale > 0
  useEffect(() => {
    if (!loaded) return
    let raf = 0, doc: Document | null = null
    const pins = new Map<HTMLElement, HTMLElement>()
    const press = (e: Event) => {
      const b = (e.composedPath()[0] as Element).closest?.('button'), p = b?.closest<HTMLElement>('.spot')
      if (!b || !p) return
      const el = [...pins].find(([, x]) => x === p)?.[0]
      const keys = [el?.dataset.slotVideo, el?.dataset.slot].filter((k): k is string => !!k)
      if (keys.length) (b.dataset.a === 'back' ? live.current.reset(keys[0]) : live.current.edit(keys))
    }
    const step = () => {
      raf = requestAnimationFrame(step)
      const win = frame.current?.contentWindow, d = frame.current?.contentDocument
      const page = d?.querySelector('.v3')
      // wait until the site has started, so nothing we add gets in its way
      if (!win || !d || !page || !Object.keys(page).some((k) => k.startsWith('__react'))) return
      const at = win.location.pathname
      if (going.current && at !== going.current && d === doc) return // still leaving the old page
      if (d !== doc) {
        doc = d
        pins.clear()
        setReady(true)
      }
      going.current = null
      setPath(at)
      pin(d, win, pins, live.current)
      const layer = d.getElementById('mr-pins')!.shadowRoot!
      if (!(layer as any).mr) { (layer as any).mr = true; layer.addEventListener('click', press) }
      const to = jump.current && [...pins.keys()].find((e) => e.dataset.slot === jump.current || e.dataset.slotVideo === jump.current)
      if (to && d.readyState === 'complete') {
        jump.current = undefined
        win.scrollTo({ top: to.getBoundingClientRect().top + win.scrollY - 120, behavior: 'instant' as ScrollBehavior })
      }
    }
    step()
    return () => cancelAnimationFrame(raf)
  }, [loaded])

  const set = (k: string, v: string) => setDraft((d) => ({ ...d, [k]: v }))
  const edit = (keys: string[]) => (keys.length > 1 ? setOpen(keys) : setPicking(keys[0]))
  const moved = (k: string) => value(k) !== DEF.get(k)?.defaultPath
  live.current = { value, changed, scale: scale || 1, canEdit, edit, reset: (k) => set(k, DEF.get(k)!.defaultPath) }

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
      <PageHeader title="Photos & videos" description={canEdit ? 'Your site, live. Scroll and click around, then use the pencil on any photo or video to swap it.' : 'Your account can look but not change photos.'}
        actions={<HistoryButton settingKey="media_slots" onRestored={(v) => { setSaved(v ?? {}); setDraft({}) }} />} />

      <div className="ad-ph-bar">
        <select className="ad-select" aria-label="Page" value={path} onChange={(e) => go(e.target.value)}>
          {groups.map((g) => <optgroup key={g} label={g}>{pages.filter((p) => p.group === g).map((p) => <option key={p.path} value={p.path}>{p.title}</option>)}</optgroup>)}
          {!pages.some((p) => p.path === path) && <option value={path}>{path}</option>}
        </select>
        <div className="ad-seg small">
          <button type="button" className={size === 'desktop' ? 'on' : ''} aria-pressed={size === 'desktop'} onClick={() => setSize('desktop')}><Monitor size={14} /> Desktop</button>
          <button type="button" className={size === 'phone' ? 'on' : ''} aria-pressed={size === 'phone'} onClick={() => setSize('phone')}><Smartphone size={14} /> Phone</button>
        </div>
        <a className="ad-btn-ghost sm" href={path} target="_blank" rel="noopener"><ExternalLink size={14} /> View page</a>
      </div>

      <div ref={box} className="ad-ph-stage">
        {loaded && size ? (
          <div className={`ad-ph-page${ready ? '' : ' wait'}`} style={{ width: wide * scale, height: room.h }}>
            <iframe ref={frame} name={EDIT_FRAME} title="Your site" src={first.current} style={{ width: wide, height: room.h / scale, transform: `scale(${scale})` }} />
          </div>
        ) : <div className="ad-skel" style={{ height: 480 }} />}
      </div>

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
