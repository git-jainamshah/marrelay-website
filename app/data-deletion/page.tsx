import { Metadata } from 'next'
import LegalPage from '@/components/v3/LegalPage'
import { OG_IMAGES } from '@/lib/og'

/** Given to Meta as the "Data deletion instructions URL" of the Marrelay app. Keep the address stable. */
export const metadata: Metadata = {
  title: 'Data Deletion',
  alternates: { canonical: '/data-deletion' },
  openGraph: { title: 'Marrelay - Data Deletion', url: '/data-deletion', images: OG_IMAGES },
  description: 'How to ask Marrelay to delete the personal information we hold about you.',
}

const MAIL = 'mailto:hello@marrelay.com?subject=Delete%20my%20data'
const HTML = `
<h2>How to ask</h2>
<ol>
<li>Email <a href="${MAIL}">hello@marrelay.com</a> with the subject "Delete my data".</li>
<li>Include your name and the email address or phone number you gave us. If you contacted us through Instagram or Facebook, add your username.</li>
<li>We may ask a question to confirm the request is yours. Then we delete your data and email you when it is done, within 30 days.</li>
</ol>
<h2>What we delete</h2>
<p>The details you sent us through our forms, by email or through our social accounts: your name, contact information, company, project notes and job applications.</p>
<h2>What we may keep</h2>
<p>Records the law requires us to keep, such as invoices for finished work. We keep them only for as long as the law requires.</p>
<h2>Instagram and Facebook</h2>
<p>Our website uses Instagram's official connection to show posts from our own account. It does not ask you to log in with Instagram or Facebook, and it does not collect data from your profile there.</p>
<h2>Cookies</h2>
<p>You can switch off optional cookies yourself on our <a href="/cookies">Cookie Policy</a> page.</p>
`.trim()

export default function DataDeletionPage() {
  return (
    <LegalPage
      title="Data Deletion"
      intro="How to have the personal information we hold about you deleted. It is free and takes one email."
      doc={{ html: HTML, updatedAt: '2026-12-26T12:00:00.000Z' }}
    />
  )
}
