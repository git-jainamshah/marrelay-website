import { ensureDb } from './db'
import { q1 } from './pg'
import { paymentState, INVOICE_STATUS_LABELS, type InvoiceItem } from './billing'
import { CURRENCY_SYMBOL } from './finance'
import { getCompany } from '../site-config'

/** What an invoice or receipt says. The page and the PDF both draw this, so they can't disagree. */
export type Receipt = {
  title: 'Invoice' | 'Receipt'
  number: string
  status: string
  dot: string
  isPaid: boolean
  issued: string
  due?: string
  project?: string
  from: { name: string; lines: string[] }
  to: { name: string; lines: string[] }
  items: { description: string; quantity: string; unit: string; amount: string }[]
  sums: [label: string, amount: string][]
  total: string
  paid?: string
  balance: string
  owing: boolean
  notes?: string
  email: string
  phone?: string
  site: string
}

const DOT: Record<string, string> = { paid: '#2F8F6B', partial: '#D9A034', overdue: '#D7262C' }

/** A calendar day, whatever the time zone: July 23, 2026. */
function day(v: unknown): string {
  if (!v) return '-'
  const d = v instanceof Date ? v : new Date(String(v).length <= 10 ? `${v}T00:00:00` : String(v))
  return isNaN(d.getTime()) ? String(v).slice(0, 10) : d.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })
}

export async function getReceipt(id: number): Promise<Receipt | null> {
  await ensureDb()
  const inv = await q1<any>(
    `SELECT i.*, c.name AS client_name, c.company AS client_company, c.email AS client_email, c.phone AS client_phone, c.address AS client_address,
       p.name AS project_name
     FROM invoices i JOIN clients c ON c.id = i.client_id LEFT JOIN client_projects p ON p.id = i.project_id
     WHERE i.id = $1`, [id]
  )
  if (!inv) return null
  const company = await getCompany()
  const cur = inv.currency || 'CAD'
  const money = (n: unknown) => (CURRENCY_SYMBOL[cur] || `${cur} `) + (Number(n) || 0).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const items: InvoiceItem[] = (() => { try { return JSON.parse(inv.items || '[]') } catch { return [] } })()
  const paid = Number(inv.amount_paid) || 0
  const balance = Math.round(((Number(inv.total) || 0) - paid) * 100) / 100
  const state = paymentState(inv)
  const isPaid = state === 'paid'
  const text = (...xs: unknown[]) => xs.map((x) => String(x || '').trim()).filter(Boolean)

  return {
    title: isPaid ? 'Receipt' : 'Invoice',
    number: inv.invoice_number,
    status: INVOICE_STATUS_LABELS[state] || state,
    dot: DOT[state] || '#A3A3A3',
    isPaid,
    issued: day(inv.issue_date),
    due: inv.due_date ? day(inv.due_date) : undefined,
    project: inv.project_name || undefined,
    from: { name: company.name || 'Marrelay', lines: text(company.addressLine1, company.addressLine2, company.email, company.phone) },
    to: {
      name: inv.client_company || inv.client_name,
      lines: text(inv.client_company && inv.client_name, ...String(inv.client_address || '').split('\n'), inv.client_email, inv.client_phone),
    },
    items: items.map((it) => ({
      description: String(it.description || ''), quantity: String(Number(it.quantity) || 0),
      unit: money(it.unit_price), amount: money((Number(it.quantity) || 0) * (Number(it.unit_price) || 0)),
    })),
    sums: [
      ['Subtotal', money(inv.subtotal)],
      ...(Number(inv.discount_amount) > 0 ? [[`Discount${inv.discount_type === 'percent' ? ` (${Number(inv.discount_value)}%)` : ''}`, `-${money(inv.discount_amount)}`] as [string, string]] : []),
      [`HST / Tax (${Number(inv.tax_rate) || 0}%)`, money(inv.tax_amount)],
    ],
    total: money(inv.total),
    paid: paid > 0 ? money(paid) : undefined,
    balance: money(balance),
    owing: balance > 0.005,
    notes: inv.notes || undefined,
    email: company.email || 'hello@marrelay.com',
    phone: company.phone || undefined,
    site: 'marrelay.com',
  }
}
