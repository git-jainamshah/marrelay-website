import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/admin/auth'
import { getReceipt } from '@/lib/admin/receipt'
import { buildReceiptPdf } from '@/lib/admin/receipt-pdf'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Download the invoice or receipt as a real PDF file. */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSessionUser()
  if (!user || !['admin', 'manager'].includes(user.role)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 })
  const d = await getReceipt(Number(params.id))
  if (!d) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  return new NextResponse(Buffer.from(await buildReceiptPdf(d)), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${d.title}-${d.number}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
