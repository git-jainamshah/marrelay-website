'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bold, Link as LinkIcon, List, ListOrdered, RemoveFormatting } from 'lucide-react'

/**
 * A small text editor: bold, lists and links, nothing that could stray from the site's own style.
 * Pasted text arrives plain. The HTML is sanitized again on the server.
 */
export default function RichTextEditor({ initialHtml, onChange, label }: { initialHtml: string; onChange: (html: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const spot = useRef<Range | null>(null)
  const [link, setLink] = useState<string | null>(null)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (ref.current) ref.current.innerHTML = initialHtml }, [])

  const send = () => onChange(ref.current?.innerHTML ?? '')
  const exec = (cmd: string, val?: string) => { ref.current?.focus(); document.execCommand(cmd, false, val); send() }
  const askLink = () => {
    const s = window.getSelection()
    if (!s?.rangeCount || s.isCollapsed || !ref.current?.contains(s.anchorNode)) { setLink(''); spot.current = null; return }
    spot.current = s.getRangeAt(0).cloneRange()
    const a = (s.anchorNode?.parentElement)?.closest('a')
    setLink(a?.getAttribute('href') ?? '')
  }
  const addLink = () => {
    const to = (link ?? '').trim()
    setLink(null)
    if (!spot.current || !to) return
    const s = window.getSelection()
    s?.removeAllRanges(); s?.addRange(spot.current)
    exec('createLink', /^(https?:|mailto:|tel:|\/|#)/i.test(to) ? to : to.includes('@') ? `mailto:${to}` : `https://${to}`)
  }

  const Btn = ({ title, onClick, children }: { title: string; onClick: () => void; children: ReactNode }) => (
    <button type="button" className="ad-rte-btn" title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>{children}</button>
  )
  return (
    <div className="ad-rte-box">
      <div className="ad-rte-toolbar">
        <Btn title="Bold" onClick={() => exec('bold')}><Bold size={16} /></Btn>
        <Btn title="Bulleted list" onClick={() => exec('insertUnorderedList')}><List size={16} /></Btn>
        <Btn title="Numbered list" onClick={() => exec('insertOrderedList')}><ListOrdered size={16} /></Btn>
        <Btn title="Link" onClick={askLink}><LinkIcon size={16} /></Btn>
        <Btn title="Clear formatting" onClick={() => { exec('unlink'); exec('removeFormat') }}><RemoveFormatting size={16} /></Btn>
        {link !== null && (spot.current ? (
          <span className="lk">
            <input className="ad-input" autoFocus value={link} placeholder="Web or email address" aria-label="Link address" onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink() } if (e.key === 'Escape') setLink(null) }} />
            <button type="button" className="ad-btn-ghost sm" onClick={addLink}>Add</button>
          </span>
        ) : <span className="lk ad-mut">Select some words first.</span>)}
      </div>
      <div ref={ref} className="ad-rte" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label}
        onInput={send} onBlur={send} onFocus={() => { document.execCommand('defaultParagraphSeparator', false, 'p'); if (link !== null && !spot.current) setLink(null) }}
        onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }} />
    </div>
  )
}
