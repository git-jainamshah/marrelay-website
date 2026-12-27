'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

/** Where the button in the email leads. The code sits after the # so it never reaches a server log. */
export default function ConfirmDeletion({ email }: { email: string }) {
  const token = useRef('')
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'bad'>('ask')
  const [text, setText] = useState('')
  useEffect(() => {
    token.current = window.location.hash.slice(1)
    window.history.replaceState(null, '', window.location.pathname)
    if (!token.current) { setText('This link is not complete.'); setState('bad') }
  }, [])

  async function confirm() {
    setState('busy')
    try {
      const r = await fetch('/api/data-deletion/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: token.current }) })
      const d = await r.json()
      setText(r.ok ? d.ref : d.error)
      setState(r.ok ? 'done' : 'bad')
    } catch { setText('Something went wrong. Please try again.'); setState('bad') }
  }

  if (state === 'done') return <div role="status"><h1>Confirmed.</h1><p>We will delete your data within 30 days of your request and email you when it is done. Your reference is <b>{text}</b>.</p><Link href="/" className="btn btn-dark">Back to the site</Link></div>
  if (state === 'bad') return <div role="alert"><h1>That did not work.</h1><p>{text} You can also write to <a href={`mailto:${email}`}>{email}</a>.</p><Link href="/data-deletion" className="btn btn-dark">Send a new request</Link></div>
  return <div><h1>Delete your data?</h1><p>We will delete your enquiries, applications and visits from our website. This cannot be undone.</p><button type="button" className="btn btn-dark" onClick={confirm} disabled={state === 'busy'}>{state === 'busy' ? 'One moment…' : 'Yes, delete my data'}</button></div>
}
