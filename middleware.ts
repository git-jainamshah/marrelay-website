import { NextRequest, NextResponse } from 'next/server'
import { isProduction } from '@/lib/env'
import { REGION_COOKIE, REGIONS, regionFor } from '@/lib/consent-region'

const SESSION_COOKIE = 'marrelay_admin_session'

/** Hard "do not index" header. */
const NOINDEX = 'noindex, nofollow, noarchive, nosnippet'

/**
 * Tells the page which consent rules apply, and whether the browser sent a
 * Global Privacy Control signal: `mr_region` = "<region>.<gpc>". Pages stay
 * cached; only this small cookie differs per visitor.
 *
 * Off production, `?consent_region=quebec` (or california, gdpr, global, auto)
 * previews another region's banner, and `&gpc=1` adds the privacy signal.
 */
function withRegion(req: NextRequest, res: NextResponse) {
  if (req.nextUrl.pathname.startsWith('/api/')) return res
  const opts = { path: '/', sameSite: 'lax' as const, secure: req.nextUrl.protocol === 'https:' }
  const now = req.cookies.get(REGION_COOKIE)?.value
  if (process.env.VERCEL_ENV !== 'production') {
    const ask = req.nextUrl.searchParams.get('consent_region')
    if (ask && (REGIONS as string[]).includes(ask)) {
      res.cookies.set(REGION_COOKIE, `${ask}.${req.nextUrl.searchParams.get('gpc') === '1' ? 1 : 0}.test`, opts)
      res.cookies.delete('mr_consent')
      return res
    }
    if (now?.endsWith('.test') && ask !== 'auto') return res
  }
  const region = regionFor(req.headers.get('x-vercel-ip-country'), req.headers.get('x-vercel-ip-country-region'))
  const value = `${region}.${req.headers.get('sec-gpc') === '1' ? 1 : 0}`
  if (now !== value) res.cookies.set(REGION_COOKIE, value, opts)
  return res
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    // Never index the admin area (belt-and-suspenders on top of robots + metadata)
    const noindex = (res: NextResponse) => {
      res.headers.set('X-Robots-Tag', NOINDEX)
      return res
    }

    const isPublicAdminPath =
      pathname === '/admin/login' ||
      pathname.startsWith('/api/admin/auth/login')

    const hasSession = !!req.cookies.get(SESSION_COOKIE)?.value

    if (!isPublicAdminPath && !hasSession) {
      if (pathname.startsWith('/api/')) {
        return noindex(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      }
      const url = req.nextUrl.clone()
      url.pathname = '/admin/login'
      url.searchParams.set('next', pathname)
      return noindex(NextResponse.redirect(url))
    }
    return noindex(NextResponse.next())
  }

  // On QA / DEV every page carries a noindex header. robots.txt asks crawlers not
  // to fetch; this header guarantees that anything they do reach stays out of the
  // index, which matters because a page can be indexed purely from an inbound link.
  // Production is untouched: this branch never runs there.
  if (!isProduction) {
    const res = NextResponse.next()
    res.headers.set('X-Robots-Tag', NOINDEX)
    return withRegion(req, res)
  }

  return withRegion(req, NextResponse.next())
}

export const config = {
  // Admin paths always; everything else so non-production can be marked noindex.
  // Static assets and image optimisation are skipped to keep this cheap.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|assets/).*)'],
}
