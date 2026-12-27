'use client'

/**
 * First-party form tracking. Records that a form was seen, started, which
 * fields got filled, whether it failed validation, and whether it converted.
 * Fire-and-forget: a tracking failure must never affect the form.
 */
import { local, session } from '@/analytics/storage'
import { isEditing } from './editing'

const VID_KEY = 'mr_vid'
const SID_KEY = 'mr_sid'

function rid() {
  try { return crypto.randomUUID().replace(/-/g, '').slice(0, 24) } catch { return Math.random().toString(36).slice(2) + Date.now().toString(36) }
}
function ids() {
  try {
    let v = local.getItem(VID_KEY)
    if (!v) { v = rid(); local.setItem(VID_KEY, v) }
    let s = session.getItem('mr_traffic_session_id') || session.getItem(SID_KEY)
    if (!s) { s = rid(); session.setItem(SID_KEY, s) }
    return { visitorId: v, sessionId: s }
  } catch { return { visitorId: '', sessionId: '' } }
}

export type FormEventKind = 'view' | 'start' | 'field' | 'error' | 'submit' | 'success'

function send(body: Record<string, unknown>) {
  if (isEditing()) return
  try {
    const payload = JSON.stringify({ ...ids(), path: location.pathname, ...body })
    if (navigator.sendBeacon) navigator.sendBeacon('/api/public/fe', new Blob([payload], { type: 'application/json' }))
    else fetch('/api/public/fe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true })
  } catch { /* never break a form */ }
}

/** One tracker per form instance. Each step is only reported once per visit. */
export function createFormTracker(formId: string, formType: string) {
  const seen = new Set<string>()
  const once = (key: string, fn: () => void) => { if (seen.has(key)) return; seen.add(key); fn() }

  // first and last name are one step in the admin
  const step = (f: string) => ({ firstName: 'name', lastName: 'name', first: 'name', last: 'name', service: 'services' }[f] || f)
  const track = (event: FormEventKind, field?: string) => send({ formId, formType, event, field: field || null })

  return {
    view: () => once('view', () => track('view')),
    start: () => once('start', () => track('start')),
    /** A field the visitor actually filled in. Reported once per field. */
    field: (name: string) => { if (name) once(`f:${step(name)}`, () => track('field', step(name))) },
    /** Validation stopped them. Reported for each offending field, once each. */
    error: (fields: string[]) => fields.forEach((f) => once(`e:${step(f)}`, () => track('error', step(f)))),
    submit: () => track('submit'),
    success: () => track('success'),
    /**
     * Read the whole form and report every field that now has a value.
     * Belt and braces: blur events can be missed (autofill, a submit that
     * steals focus, a visitor closing the tab), and abandonment data is the
     * entire point of the funnel, so we also snapshot on the way out.
     */
    snapshot: (formEl: HTMLFormElement | null) => {
      if (!formEl) return
      try {
        const els = formEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input[name], textarea[name], select[name]')
        els.forEach((el) => {
          const input = el as HTMLInputElement
          const name = step(input.name)
          if (!name || input.name === 'website') return
          const filled = input.type === 'checkbox' || input.type === 'radio' ? input.checked : !!(input.value && input.value.trim())
          if (filled) once(`f:${name}`, () => track('field', name))
        })
      } catch { /* never break a form */ }
    },

    /**
     * Attach to a form element to capture field completion without touching
     * every input: onBlurCapture for text fields, onChangeCapture for choices.
     */
    handlers: {
      onBlurCapture: (e: React.FocusEvent<HTMLFormElement>) => {
        const t = e.target as unknown as HTMLInputElement | HTMLTextAreaElement
        if (!t?.name || t.type === 'checkbox' || t.type === 'radio') return
        if (t.value && t.value.trim()) once(`f:${step(t.name)}`, () => track('field', step(t.name)))
      },
      onChangeCapture: (e: React.ChangeEvent<HTMLFormElement>) => {
        const t = e.target as unknown as HTMLInputElement
        if (!t || (t.type !== 'checkbox' && t.type !== 'radio')) return
        if (t.checked) {
          const name = step(t.name) || 'consent'
          once(`f:${name}`, () => track('field', name))
        }
      },
    },
  }
}
export type FormTracker = ReturnType<typeof createFormTracker>
