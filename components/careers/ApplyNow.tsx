'use client'

import { useId, useRef, useState } from 'react'

type Props = { title: string; id: string; email: string; applyUrl?: string }

/** Apply now: opens the email steps, or goes to an outside posting when the role has one. */
export default function ApplyNow({ title, id, email, applyUrl }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [copied, setCopied] = useState('')
  const subject = `${title} (${id}) - Your full name`

  if (applyUrl) {
    return <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-dark" data-dl-event="job_apply" data-dl-job={id} data-dl-title={title} data-dl-method="external">Apply now <span aria-hidden="true">↗</span></a>
  }

  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(''), 2000)
    } catch { /* the text is on screen and can be selected */ }
  }
  const open = () => ref.current?.showModal()
  const close = () => ref.current?.close()

  return (
    <>
      <button type="button" className="btn btn-dark" onClick={open} data-dl-event="job_apply" data-dl-job={id} data-dl-title={title} data-dl-method="email">Apply now <span aria-hidden="true">→</span></button>
      <dialog
        ref={ref}
        className="v-apply"
        aria-labelledby={heading}
        onClick={(e) => { if (e.target === e.currentTarget) close() }}
      >
        <div className="in">
          <div className="hd">
            <h2 id={heading}>How to apply</h2>
            <button type="button" className="x" onClick={close}>Close</button>
          </div>
          <ol>
            <li>
              <b>Email us at</b>
              <span className="cp"><span>{email}</span><button type="button" onClick={() => copy('email', email)}>{copied === 'email' ? 'Copied' : 'Copy'}</button></span>
            </li>
            <li>
              <b>Use this subject line, with your own name</b>
              <span className="cp"><span>{subject}</span><button type="button" onClick={() => copy('subject', subject)}>{copied === 'subject' ? 'Copied' : 'Copy'}</button></span>
            </li>
            <li>
              <b>Attach your resume</b>
              <span>Add a cover letter too, if you have one. PDF is best.</span>
            </li>
          </ol>
          <a className="btn btn-dark" href={`mailto:${email}?subject=${encodeURIComponent(subject)}`}>Open my email app <span aria-hidden="true">→</span></a>
        </div>
      </dialog>
    </>
  )
}
