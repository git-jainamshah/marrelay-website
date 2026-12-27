/**
 * An invoice or receipt as a real PDF, not a printed web page: the site's own typeface, selectable
 * text, and as many A4 pages as the items need.
 */
import { readFile } from 'fs/promises'
import path from 'path'
import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb, setCharacterSpacing, type PDFFont, type PDFPage } from 'pdf-lib'
import type { Receipt } from './receipt'

const hex = (h: string) => rgb(...([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]))
const INK = hex('#0E0E0D'), MUT = hex('#5E5E5E'), RULE = hex('#DEDEDE')
const W = 595.28, H = 841.89, M = 52, R = W - M

export async function buildReceiptPdf(d: Receipt): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(`${d.title} ${d.number}`)
  pdf.setAuthor(d.from.name)
  pdf.setProducer('Marrelay')
  pdf.setCreator('Marrelay')
  const [regFile, medFile, mark] = await Promise.all([
    readFile(path.join(process.cwd(), 'lib/admin/fonts/Geist-Regular.ttf')),
    readFile(path.join(process.cwd(), 'lib/admin/fonts/Geist-Medium.ttf')),
    readFile(path.join(process.cwd(), 'public/assets/marrelay-mark.png')),
  ])
  const reg = await pdf.embedFont(regFile, { subset: true })
  const med = await pdf.embedFont(medFile, { subset: true })
  const logo = await pdf.embedPng(mark)

  let page: PDFPage = pdf.addPage([W, H])
  let y = H - M

  type Look = { font?: PDFFont; size?: number; color?: typeof INK; right?: boolean }
  // large type is set tight, as on the site
  const tight = (size: number) => (size >= 30 ? -0.045 : size >= 15 ? -0.03 : -0.01) * size
  const width = (s: string, font: PDFFont, size: number) => font.widthOfTextAtSize(s, size) + tight(size) * Math.max(0, s.length - 1)
  const put = (s: string, x: number, yy: number, { font = reg, size = 10, color = INK, right }: Look = {}) => {
    page.pushOperators(setCharacterSpacing(tight(size)))
    page.drawText(s, { x: right ? x - width(s, font, size) : x, y: yy, font, size, color })
  }
  const line = (x: number, yy: number, color = RULE) => page.drawLine({ start: { x, y: yy }, end: { x: R, y: yy }, thickness: 0.75, color })
  /** Break to fit, also inside a word that is wider than the column. */
  const wrap = (s: string, max: number, size = 10, font = reg) => s.split('\n').flatMap((para) => {
    const out: string[] = []
    let cur = ''
    for (const word of para.split(/\s+/)) {
      const next = cur ? `${cur} ${word}` : word
      if (width(next, font, size) <= max) { cur = next; continue }
      if (cur) out.push(cur)
      cur = word
      while (width(cur, font, size) > max) {
        let n = cur.length - 1
        while (n > 1 && width(cur.slice(0, n), font, size) > max) n--
        out.push(cur.slice(0, n)); cur = cur.slice(n)
      }
    }
    return [...out, cur]
  })
  const FLOOR = M + 44 // the footer's space
  const room = (need: number, then?: () => void) => {
    if (y - need >= FLOOR) return
    page = pdf.addPage([W, H])
    y = H - M
    put(`${d.title} ${d.number}`, M, y - 8, { color: MUT }); y -= 44
    then?.()
  }

  // ---- who it is from, and what it is ----
  page.drawImage(logo, { x: M - 2, y: y - 22, width: 26, height: 26 })
  put(d.from.name, M + 32, y - 14, { font: med, size: 15 })
  put(d.number, R, y - 13, { color: MUT, right: true })
  y -= 88
  put(d.title, M - 2, y, { font: med, size: 46 })
  const sw = width(d.status, reg, 11)
  page.drawCircle({ x: R - sw - 11, y: y + 4, size: 3.2, color: hex(d.dot) })
  put(d.status, R, y, { size: 11, right: true })
  y -= 28

  // ---- the facts, in one tinted band ----
  const facts: [string, string][] = [[d.isPaid ? 'Paid in full' : 'Balance due', d.isPaid ? d.total : d.balance], ['Issued', d.issued], ...(d.due ? [['Due', d.due] as [string, string]] : []), ...(d.project ? [['Project', d.project] as [string, string]] : [])]
  const first = 172, each = (R - M - first - 18) / Math.max(1, facts.length - 1)
  const values = facts.map(([, v], i) => (i ? wrap(v, each - 12, 10.5) : [v]))
  const tall = 58 + (Math.max(...values.map((v) => v.length)) - 1) * 13
  page.drawRectangle({ x: M, y: y - tall, width: R - M, height: tall, color: hex(d.isPaid ? '#E1EFE8' : '#E3E4EA') })
  let big = 19
  while (big > 11 && width(facts[0][1], med, big) > first - 26) big--
  facts.forEach(([k], i) => {
    const x = M + 18 + (i ? first + (i - 1) * each : 0)
    put(k, x, y - 21, { size: 9, color: MUT })
    values[i].forEach((v, n) => put(v, x, y - (i ? 38 : 41) - n * 13, i ? { size: 10.5 } : { font: med, size: big }))
  })
  y -= tall + 34

  // ---- both parties ----
  const half = (R - M) / 2
  const party = (label: string, p: Receipt['from'], x: number) => {
    put(label, x, y, { size: 9, color: MUT })
    let yy = y - 18
    wrap(p.name, half - 20, 12, med).forEach((l) => { put(l, x, yy, { font: med, size: 12 }); yy -= 16 })
    p.lines.flatMap((l) => wrap(l, half - 20)).forEach((l) => { put(l, x, yy, { color: MUT }); yy -= 14 })
    return yy
  }
  y = Math.min(party('From', d.from, M), party('Billed to', d.to, M + half)) - 28

  // ---- items ----
  const qty = R - 210, unit = R - 105
  const heads = () => {
    put('Description', M, y, { size: 9, color: MUT })
    ;([['Qty', qty], ['Unit price', unit], ['Amount', R]] as [string, number][]).forEach(([s, x]) => put(s, x, y, { size: 9, color: MUT, right: true }))
    y -= 10
    line(M, y, INK)
  }
  heads()
  for (const it of d.items) {
    const text = wrap(it.description, qty - M - 44, 10.5)
    room(24 + text.length * 14, heads)
    y -= 20
    text.forEach((l, i) => put(l, M, y - i * 14, { size: 10.5 }))
    put(it.quantity, qty, y, { size: 10.5, right: true })
    put(it.unit, unit, y, { size: 10.5, right: true })
    put(it.amount, R, y, { size: 10.5, right: true })
    y -= (text.length - 1) * 14 + 12
    line(M, y)
  }

  // ---- sums ----
  const rows = d.sums.length + (d.paid ? 1 : 0)
  room(rows * 19 + 92)
  y -= 26
  const left = M + half
  const sum = (k: string, v: string) => { put(k, left, y, { color: MUT }); put(v, R, y, { size: 10.5, right: true }); y -= 19 }
  d.sums.forEach(([k, v]) => sum(k, v))
  y += 5
  line(left, y, INK)
  y -= 20
  put('Total', left, y, { font: med, size: 12 }); put(d.total, R, y, { font: med, size: 12, right: true })
  y -= 22
  if (d.paid) sum('Paid so far', d.paid)
  if (d.owing || d.paid) {
    y -= 8
    put('Balance due', left, y, { font: med, size: 12 }); put(d.balance, R, y, { font: med, size: 19, right: true })
    y -= 20
  }

  if (d.notes) {
    const text = wrap(d.notes, 380)
    room(44)
    y -= 20
    put('Notes', M, y, { size: 9, color: MUT }); y -= 17
    text.forEach((l) => { room(14); put(l, M, y); y -= 14 })
  }

  const all = pdf.getPages()
  all.forEach((p, i) => {
    page = p
    line(M, M + 22)
    put(`Questions? ${d.email}${d.phone ? `, ${d.phone}` : ''}`, M, M + 4, { size: 9.5, color: MUT })
    put(all.length > 1 ? `Page ${i + 1} of ${all.length}` : d.site, R, M + 4, { size: 9.5, color: all.length > 1 ? MUT : INK, right: true })
  })
  return pdf.save()
}
