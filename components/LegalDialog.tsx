'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const PAGES: Record<string, string> = { '/privacy': 'Privacy Policy', '/terms': 'Terms & Conditions', '/cookies': 'Cookie Policy' }
type Doc = { date: string; facts: { t: string; d: string }[]; parts: { h: string; html: string }[] }

/**
 * Cloudflare swaps email addresses in our pages for a code and puts them back with a
 * script, which does not run on text we fetch ourselves. So we put them back here.
 * The first two hex digits are the key for the rest.
 */
function showEmails(page: Document) {
  const decode = (hex: string) => {
    const n = (hex.match(/../g) ?? []).map((h) => parseInt(h, 16))
    return new TextDecoder().decode(new Uint8Array(n.slice(1).map((c) => c ^ n[0])))
  }
  page.querySelectorAll('[data-cfemail]').forEach((el) => el.replaceWith(decode(el.getAttribute('data-cfemail') ?? '')))
  page.querySelectorAll('a[href*="/cdn-cgi/l/email-protection#"]').forEach((a) => a.setAttribute('href', `mailto:${decode((a.getAttribute('href') ?? '').split('#')[1])}`))
}

/** The live page's own text, so what is read here is always what is published. */
async function load(path: string): Promise<Doc> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(String(res.status))
  const page = new DOMParser().parseFromString(await res.text(), 'text/html')
  showEmails(page)
  const text = (el: Element | null | undefined) => el?.textContent?.trim() ?? ''
  const parts = Array.from(page.querySelectorAll('.v-lg-body .v-lg-copy')).map((el) => {
    el.querySelectorAll('a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener' })
    return { h: text(el.closest('.v-lg-sec')?.querySelector('h2')), html: el.innerHTML }
  })
  if (!parts.length) throw new Error('empty')
  return {
    date: text(page.querySelector('.v-lg-date')),
    facts: Array.from(page.querySelectorAll('.v-lg-facts > div')).map((el) => ({ t: text(el.querySelector('dt')), d: text(el.querySelector('dd')) })),
    parts,
  }
}

/**
 * Legal links inside any form open here, over the form, so nobody loses what they
 * typed. The links stay ordinary links: a new tab still works, and so does no script.
 */
export default function LegalDialog() {
  const box = useRef<HTMLDialogElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [path, setPath] = useState('')
  const [doc, setDoc] = useState<Doc | null>(null)
  const [failed, setFailed] = useState(false)
  const close = useCallback(() => box.current?.close(), [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('form a[href], .v-ld a[href]:not(.out)') as HTMLAnchorElement | null
      if (!a || a.origin !== window.location.origin || !PAGES[a.pathname]) return
      e.preventDefault()
      setPath(a.pathname)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  useEffect(() => {
    if (!path) return
    let current = true
    if (!box.current?.open) box.current?.showModal()
    scroller.current?.scrollTo(0, 0)
    setDoc(null)
    setFailed(false)
    load(path).then((d) => current && setDoc(d)).catch(() => current && setFailed(true))
    return () => { current = false }
  }, [path])

  return (
    <dialog ref={box} className="v-ld" aria-labelledby="v-ld-t" onClose={() => { setPath(''); setDoc(null) }}
      // Escape closes this window only, not the offer pop-up underneath
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() } }}
      onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      {path && <div className="v-ld-in">
        <header>
          <h2 id="v-ld-t">{PAGES[path]}</h2>
          <button type="button" onClick={close} aria-label={`Close ${PAGES[path]}`}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" /></svg>
          </button>
        </header>
        <div className="v-ld-body" ref={scroller} tabIndex={0} role="region" aria-labelledby="v-ld-t" aria-busy={!doc && !failed}>
          {failed ? <p role="alert">This did not load. <a className="out" href={path} target="_blank" rel="noopener">Open the {PAGES[path]} in a new tab</a>.</p>
            : !doc ? <p role="status">Loading…</p>
              : <>
                <p className="date">{doc.date}</p>
                {doc.facts.length > 0 && <dl>{doc.facts.map((f) => <div key={f.t}><dt>{f.t}</dt><dd>{f.d}</dd></div>)}</dl>}
                {doc.parts.map((p, i) => <section key={i}>{p.h && <h3>{p.h}</h3>}<div className="v-lg-copy" dangerouslySetInnerHTML={{ __html: p.html }} /></section>)}
              </>}
          {(doc || failed) && <button type="button" className="btn btn-dark back" onClick={close}><span aria-hidden="true">←</span> Go back</button>}
        </div>
      </div>}
    </dialog>
  )
}
