/**
 * The legal pages: what each one is called, its short summary, and which wording is live.
 * Edited in Admin > Legal pages.
 */
import { COOKIES_DEFAULT_HTML, DELETION_DEFAULT_HTML, LEGAL_DEFAULT_DATE, PRIVACY_DEFAULT_HTML, sanitizeHtml, TERMS_DEFAULT_HTML } from '@/lib/admin/legal-defaults'

/** Where legal and privacy matters go. The company profile can change it. */
export const LEGAL_EMAIL = 'admin@marrelay.com'

export type LegalKey = 'legal_privacy' | 'legal_cookies' | 'legal_terms' | 'legal_deletion'
export type LegalFact = { t: string; d: string }
export type LegalDoc = { intro: string; facts: LegalFact[]; html: string; updatedAt: string }
export type LegalSection = { heading: string; body: string }

export const LEGAL_PAGES: { key: LegalKey; title: string; path: string; photo: string; note?: string; text: Omit<LegalDoc, 'updatedAt'> }[] = [
  {
    key: 'legal_privacy', title: 'Privacy Policy', path: '/privacy', photo: '/assets/scenes/white-wall-sky.jpg',
    text: {
      intro: 'What we collect, why, and what you can ask us to do with it.',
      facts: [
        { t: 'What we collect', d: 'What you send us and, if you allow it, how you use the site.' },
        { t: 'What we never do', d: 'Sell your information for money.' },
        { t: 'What you can do', d: 'Ask to see it, fix it or have it deleted. It is free.' },
      ],
      html: PRIVACY_DEFAULT_HTML,
    },
  },
  {
    key: 'legal_cookies', title: 'Cookie Policy', path: '/cookies', photo: '/assets/scenes/sea-pastel.jpg',
    note: 'The switches and the list of cookies on this page come from the site itself, so they are always up to date. This is the text around them.',
    text: {
      intro: 'What we save on your device, why, and for how long.',
      facts: [
        { t: 'Necessary', d: 'Always on. They remember your choice and keep the site working.' },
        { t: 'Analytics and marketing', d: 'Optional. You decide.' },
        { t: 'Changed your mind?', d: 'Use the switches below at any time.' },
      ],
      html: COOKIES_DEFAULT_HTML,
    },
  },
  {
    key: 'legal_terms', title: 'Terms & Conditions', path: '/terms', photo: '/assets/scenes/stairs-white.jpg',
    text: {
      intro: 'The rules for using this website.',
      facts: [
        { t: 'This site', d: 'General information, not a binding offer.' },
        { t: 'Your price', d: 'The one in the written quote you accept.' },
        { t: 'Your project', d: 'Has its own agreement, signed before we start.' },
      ],
      html: TERMS_DEFAULT_HTML,
    },
  },
  {
    key: 'legal_deletion', title: 'Delete my data', path: '/data-deletion', photo: '/assets/scenes/sand-dusk.jpg',
    note: 'The form on this page is part of the site. This is the text below it.',
    text: {
      intro: 'Ask us to delete the personal information we hold about you.',
      facts: [
        { t: '1. Send the form', d: 'Use the email address you gave us before.' },
        { t: '2. Confirm by email', d: 'Press the button we send you, so we know it is you.' },
        { t: '3. We delete it', d: 'Within 30 days. We email you what was deleted.' },
      ],
      html: DELETION_DEFAULT_HTML,
    },
  },
]
export const legalPage = (key: LegalKey) => LEGAL_PAGES.find((p) => p.key === key)!
export const isLegalKey = (k: string): k is LegalKey => LEGAL_PAGES.some((p) => p.key === k)
export const builtInLegal = (key: LegalKey): LegalDoc => ({ ...legalPage(key).text, updatedAt: LEGAL_DEFAULT_DATE })

/** Saved wording wins if it is newer than the built-in text; older copies stay in History. */
export function readLegal(key: LegalKey, saved: Partial<LegalDoc> | null | undefined): LegalDoc {
  const base = builtInLegal(key)
  return saved?.html && (saved.updatedAt ?? '') >= base.updatedAt ? { ...base, ...cleanLegal(saved, base), updatedAt: saved.updatedAt! } : base
}

const line = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '')
/** What the admin sent, made safe to publish. */
export function cleanLegal(v: any, base: Omit<LegalDoc, 'updatedAt'>): Omit<LegalDoc, 'updatedAt'> {
  return {
    intro: line(v?.intro, 200) || base.intro,
    facts: Array.isArray(v?.facts) ? v.facts.slice(0, 3).map((f: any) => ({ t: line(f?.t, 60), d: line(f?.d, 140) })).filter((f: LegalFact) => f.t || f.d) : base.facts,
    html: sanitizeHtml(v?.html ?? ''),
  }
}

/** The text is kept as one piece of HTML; each <h2> starts a section. */
export function splitLegal(html: string): LegalSection[] {
  return html.split(/(?=<h2[\s>])/i).map((p) => p.trim()).filter(Boolean).map((p) => {
    const m = p.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/i)
    return m ? { heading: plain(m[1]), body: p.slice(m[0].length).trim() } : { heading: '', body: p }
  })
}
export const joinLegal = (s: LegalSection[]) => s.map((x) => `${x.heading.trim() ? `<h2>${esc(x.heading.trim())}</h2>\n` : ''}${x.body.trim()}`).join('\n')
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const plain = (t: string) => t.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim()
