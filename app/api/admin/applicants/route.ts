import { NextResponse } from 'next/server'
import { requireEditor } from '@/lib/admin/auth'
import { listApplicants } from '@/lib/careers-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Personal details, so admins and editors only. */
export async function GET() {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  return NextResponse.json({ applicants: await listApplicants() })
}
