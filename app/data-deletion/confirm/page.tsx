import type { Metadata } from 'next'
import ConfirmDeletion from '@/components/legal/ConfirmDeletion'
import { getCompany } from '@/lib/site-config'

export const revalidate = 60
export const metadata: Metadata = { title: 'Confirm your request', robots: { index: false, follow: false } }

export default async function ConfirmPage() {
  const { legalEmail } = await getCompany()
  return <section className="v-wrap v-top-sm v-lg-confirm"><ConfirmDeletion email={legalEmail} /></section>
}
