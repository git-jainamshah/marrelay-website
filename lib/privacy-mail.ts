/** The three emails of a deletion request. All go through admin@, the address for legal matters. Server only. */
import { getSetting } from '@/lib/admin/db'
import { DEFAULT_LEAD_ALERTS, sendMail, type LeadAlertCfg } from '@/lib/lead-alerts'
import { envLabel, isProduction, SITE_URL } from '@/lib/env'
import { getCompany } from '@/lib/site-config'
import type { Result } from '@/lib/privacy-requests'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const page = (inner: string) => `<div style="font:16px/1.6 Arial,Helvetica,sans-serif;color:#0E0E0D;max-width:520px">
<p style="margin:0 0 28px"><img src="${SITE_URL}/assets/marrelay-mark.png" width="28" height="28" alt="Marrelay"></p>${inner}
<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #DEDEDE;font-size:14px;color:#5E5E5E">Marrelay, Toronto, Canada. Reply to this email with any question.</p></div>`
const list = (rows: [string, number][]) => `<ul style="margin:8px 0 20px;padding-left:20px">${rows.map(([k, n]) => `<li>${esc(k)}: ${n}</li>`).join('')}</ul>`

async function send(m: { to?: string; cc?: string; subject: string; html: string }) {
  const { legalEmail } = await getCompany()
  // sent from the mailbox that already sends the lead alerts, which is known to work
  const from = ((await getSetting<LeadAlertCfg>('lead_alerts'))?.from || DEFAULT_LEAD_ALERTS.from)
  await sendMail({
    from, to: [m.to ?? legalEmail], cc: m.to ? [legalEmail] : m.cc ? [m.cc] : [], replyTo: legalEmail, html: m.html,
    subject: `${isProduction ? '' : `[${envLabel}] `}${m.subject}`,
  })
}

/** To us, with the person in copy: their receipt, and the button that proves the address is theirs. */
export const mailReceived = (r: { ref: string; token: string; name: string; email: string }) => send({
  cc: r.email, subject: `Data deletion request ${r.ref}`,
  html: page(`<p>Hello ${esc(r.name)},</p><p>We have your request to delete your personal information. Your reference is <b>${r.ref}</b>.</p>
<p><b>One step left:</b> please confirm it was you. We do not delete anything until you do.</p>
<p style="margin:24px 0"><a href="${SITE_URL}/data-deletion/confirm#${r.token}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#0E0E0D;color:#fff;text-decoration:none">Yes, delete my data</a></p>
<p>We will finish within 30 days of your request and email you what was deleted and anything we had to keep.</p>
<p style="color:#5E5E5E">Not you? Ignore this email and nothing will happen.</p>`),
})

/** To us only: it is ready to act on. */
export const mailConfirmed = (ref: string) => send({
  subject: `Confirmed: data deletion request ${ref}`,
  html: page(`<p>The person behind <b>${ref}</b> confirmed their email address. The request is ready to act on.</p><p><a href="${SITE_URL}/admin/data-requests">Open it in the admin</a></p>`),
})

/** To the person, with us in copy as our record. */
export const mailDone = (r: { ref: string; name: string | null; email: string }, d: Result) => send({
  to: r.email, subject: `Your data has been deleted (${r.ref})`,
  html: page(`<p>Hello${r.name ? ` ${esc(r.name)}` : ''},</p><p>Your deletion request <b>${r.ref}</b> is complete.</p>
${d.deleted.length ? `<p style="margin:0"><b>Deleted</b></p>${list(d.deleted)}` : '<p>We searched our website and found nothing stored under your email address.</p>'}
${d.kept.length ? `<p style="margin:0"><b>Kept because the law requires it</b></p>${list(d.kept)}` : ''}
${d.note ? `<p style="margin:0"><b>Also</b></p><p>${esc(d.note).replace(/\n/g, '<br>')}</p>` : ''}
<p>Automatic database backups that may still hold a copy are overwritten within days. We keep this reference and the date as proof that we did it.</p>
<p>If you allowed optional cookies, companies such as Google and Meta may hold their own records of your visit. You can ask them directly, and clear cookies in your browser.</p>`),
})
