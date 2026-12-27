import type { Metadata } from 'next'
import LegalPage from '@/components/v3/LegalPage'
import DeletionForm from '@/components/legal/DeletionForm'
import { getCompany } from '@/lib/site-config'
import { OG_IMAGES } from '@/lib/og'

/** Given to Meta as the "Data deletion instructions URL" of the Marrelay app. Keep the address stable. */
export const revalidate = 60
export const metadata: Metadata = {
  title: 'Delete my data',
  alternates: { canonical: '/data-deletion' },
  openGraph: { title: 'Delete my data | Marrelay', url: '/data-deletion', images: OG_IMAGES },
  description: 'Ask Marrelay to delete the personal information we hold about you.',
}

export default async function DataDeletionPage() {
  const { legalEmail } = await getCompany()
  return <LegalPage page="legal_deletion"><DeletionForm email={legalEmail} /></LegalPage>
}
