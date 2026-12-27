/* eslint-disable @next/next/no-img-element */
import { redirect, notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getSessionUser } from '@/lib/admin/auth'
import { getReceipt, type Receipt } from '@/lib/admin/receipt'
import PrintButton from './PrintButton'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Receipt', robots: { index: false, follow: false } }

/** The invoice on screen. Laid out like the PDF (lib/admin/receipt-pdf.ts) and filled from the same data. */
export default async function ReceiptPage({ params }: { params: { id: string } }) {
  const user = await getSessionUser()
  if (!user || !['admin', 'manager'].includes(user.role)) redirect(`/admin/login?next=/admin/receipt/${params.id}`)
  const d = await getReceipt(Number(params.id))
  if (!d) notFound()

  const party = (label: string, p: Receipt['from']) => <div><small>{label}</small><h2>{p.name}</h2>{p.lines.map((l) => <p key={l}>{l}</p>)}</div>

  return (
    <div className="rc">
      <style>{CSS}</style>
      <PrintButton id={params.id} label={d.title.toLowerCase()} />
      <article>
        <header><img src="/assets/marrelay-mark.png" alt="" width={34} height={34} /><b>{d.from.name}</b><span>{d.number}</span></header>
        <div className="ti"><h1>{d.title}</h1><span><i style={{ background: d.dot }} />{d.status}</span></div>
        <dl className={d.isPaid ? 'paid' : ''}>
          <div><dt>{d.isPaid ? 'Paid in full' : 'Balance due'}</dt><dd className="big">{d.isPaid ? d.total : d.balance}</dd></div>
          <div><dt>Issued</dt><dd>{d.issued}</dd></div>
          {d.due && <div><dt>Due</dt><dd>{d.due}</dd></div>}
          {d.project && <div><dt>Project</dt><dd>{d.project}</dd></div>}
        </dl>
        <section className="pa">{party('From', d.from)}{party('Billed to', d.to)}</section>
        <table>
          <thead><tr><th>Description</th><th>Qty</th><th className="u">Unit price</th><th>Amount</th></tr></thead>
          <tbody>{d.items.map((it, i) => <tr key={i}><td>{it.description}</td><td>{it.quantity}</td><td className="u">{it.unit}</td><td>{it.amount}</td></tr>)}</tbody>
        </table>
        <section className="su">
          {d.sums.map(([k, v]) => <p key={k}><span>{k}</span>{v}</p>)}
          <p className="to"><span>Total</span>{d.total}</p>
          {d.paid && <p><span>Paid so far</span>{d.paid}</p>}
          {(d.owing || d.paid) && <p className="du"><span>Balance due</span><b>{d.balance}</b></p>}
        </section>
        {d.notes && <section className="no"><small>Notes</small><p>{d.notes}</p></section>}
        <footer><span>Questions? {d.email}{d.phone && `, ${d.phone}`}</span><span>{d.site}</span></footer>
      </article>
    </div>
  )
}

const CSS = `
@page { size: A4; margin: 16mm; }
.rc { min-height: 100vh; padding: 0 16px 56px; background: #fff; color: #0E0E0D; font: 400 15px/1.5 var(--font-geist-sans, 'Geist'), system-ui, sans-serif; letter-spacing: -.01em; }
.rc .rcpt-actions { display: flex; gap: 10px; justify-content: center; padding: 24px 0; flex-wrap: wrap; }
.rc .rcpt-btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px; border: 1px solid #CCC; border-radius: 999px; background: #fff; color: inherit; font: inherit; line-height: 1.2; text-decoration: none; cursor: pointer; }
.rc .rcpt-btn:hover { border-color: #0E0E0D; }
.rc .rcpt-btn.primary { background: #0E0E0D; border-color: #0E0E0D; color: #fff; }
.rc article { max-width: 800px; margin: 0 auto; padding: clamp(24px, 6vw, 64px); border: 1px solid #DEDEDE; overflow-wrap: anywhere; }
.rc p, .rc h1, .rc h2, .rc dl, .rc dd { margin: 0; }
.rc small, .rc dt, .rc th { font-size: 13px; font-weight: 400; color: #5E5E5E; }
.rc header { display: flex; align-items: center; gap: 8px; }
.rc header b { font-size: 20px; font-weight: 500; letter-spacing: -.03em; }
.rc header span { margin-left: auto; color: #5E5E5E; }
.rc .ti { display: flex; align-items: baseline; justify-content: space-between; gap: 6px 20px; flex-wrap: wrap; margin: 52px 0 26px; }
.rc h1 { font-size: clamp(46px, 10vw, 64px); line-height: 1; font-weight: 500; letter-spacing: -.055em; }
.rc .ti i { display: inline-block; width: 8px; height: 8px; margin-right: 8px; border-radius: 50%; }
.rc dl { display: flex; flex-wrap: wrap; gap: 18px 40px; padding: 20px 24px; background: #E3E4EA; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.rc dl.paid { background: #E1EFE8; }
.rc dl .big { font-size: 26px; line-height: 1.2; font-weight: 500; letter-spacing: -.035em; }
.rc .pa { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin: 44px 0; color: #5E5E5E; }
.rc h2 { margin: 4px 0 4px; font-size: 18px; font-weight: 500; letter-spacing: -.02em; color: #0E0E0D; }
.rc table { width: 100%; border-collapse: collapse; }
.rc th, .rc td { padding: 14px 0 14px 18px; text-align: right; vertical-align: top; border-bottom: 1px solid #DEDEDE; font-variant-numeric: tabular-nums; }
.rc th { padding-top: 0; padding-bottom: 10px; border-color: #0E0E0D; }
.rc th:first-child, .rc td:first-child { padding-left: 0; text-align: left; }
.rc td:not(:first-child) { white-space: nowrap; }
.rc .su { max-width: 346px; margin: 26px 0 0 auto; }
.rc .su p { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 4px 0; font-variant-numeric: tabular-nums; }
.rc .su span { color: #5E5E5E; }
.rc .su .to { margin-top: 10px; padding-top: 14px; border-top: 1px solid #0E0E0D; }
.rc .su .to, .rc .su .du, .rc .su .to span, .rc .su .du span { font-size: 17px; font-weight: 500; color: #0E0E0D; }
.rc .su .du b { font-size: 26px; font-weight: 500; letter-spacing: -.035em; }
.rc .no { margin-top: 40px; max-width: 520px; }
.rc .no p { white-space: pre-line; }
.rc footer { display: flex; justify-content: space-between; gap: 6px 20px; flex-wrap: wrap; margin-top: 64px; padding-top: 18px; border-top: 1px solid #DEDEDE; color: #5E5E5E; }
@media (max-width: 560px) { .rc .pa { grid-template-columns: 1fr; } .rc .u { display: none; } }
@media print { .rc { padding: 0; } .rc .noprint { display: none; } .rc article { max-width: none; padding: 0; border: 0; } }
`
