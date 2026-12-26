import { NextRequest, NextResponse } from 'next/server'
import { ensureDb, listSettingVersions } from '@/lib/admin/db'
import { requireAdmin } from '@/lib/admin/auth'
import { ALLOWED_SETTING_KEYS } from '@/lib/admin/settings-keys'
import { branches, getReleases, getReleaseUrl, repo, thisSha } from '@/lib/admin/releases'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET ?branch=main&page=1 -> website versions; ?url=<sha> -> where that version can be opened;
 * ?content=1 -> every saved change to the site's content, newest first. Admins only.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin()
  if ('error' in auth) return auth.error
  const p = req.nextUrl.searchParams

  if (p.get('content')) {
    await ensureDb()
    const all = await Promise.all(ALLOWED_SETTING_KEYS.map(async (key) => {
      const versions = await listSettingVersions(key)
      return versions.map((v: any, i: number) => ({ id: v.id, key, by: v.changed_by, note: v.note, at: v.created_at, current: i === 0 }))
    }))
    return NextResponse.json({ changes: all.flat().sort((a, b) => +new Date(b.at) - +new Date(a.at) || b.id - a.id).slice(0, 200) })
  }

  if (!repo) return NextResponse.json({ error: 'Website versions show once the site runs on Vercel, connected to GitHub.' }, { status: 503 })
  try {
    const sha = p.get('url')
    if (sha) {
      if (!/^[0-9a-f]{40}$/.test(sha)) return NextResponse.json({ error: 'Bad request.' }, { status: 400 })
      return NextResponse.json({ url: await getReleaseUrl(sha) })
    }
    const branch = p.get('branch') || 'main'
    if (!branches().some((b) => b.branch === branch)) return NextResponse.json({ error: 'Unknown branch.' }, { status: 400 })
    const page = Math.min(50, Math.max(1, Number(p.get('page')) || 1))
    return NextResponse.json({ ...(await getReleases(branch, page)), repo, thisSha })
  } catch (e) {
    console.error('versions:', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'GitHub did not answer. Try again in a few minutes. If this keeps happening, or the repository is private, add a read-only GITHUB_TOKEN in Vercel.' }, { status: 502 })
  }
}
