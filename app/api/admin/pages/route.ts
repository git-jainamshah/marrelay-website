import { NextResponse } from 'next/server'
import { ensureDb } from '@/lib/admin/db'
import { q } from '@/lib/admin/pg'
import { requireUser } from '@/lib/admin/auth'
import { getSitePages } from '@/lib/site-pages'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  await ensureDb()
  const [pages, rows] = await Promise.all([
    getSitePages(),
    q<{ path: string; n: number }>("SELECT path, COUNT(*)::int AS n FROM page_views WHERE created_at >= now() - interval '30 days' GROUP BY path").catch(() => []),
  ])
  const views = new Map<string, number>()
  for (const r of rows) {
    const k = r.path.split(/[?#]/)[0].replace(/(.)\/$/, '$1')
    views.set(k, (views.get(k) ?? 0) + Number(r.n))
  }
  return NextResponse.json({ pages: pages.map((p) => ({ ...p, views: views.get(p.path) ?? 0 })) })
}
