import { MetadataRoute } from 'next'
import { getSitePages } from '@/lib/site-pages'
import { SITE_URL } from '@/lib/env'

// Stable per-build timestamp. Using a fresh Date() on every request makes every
// URL look "changed" on every crawl, which search engines learn to distrust.
// This is fixed at build/module-load time and moves forward each deploy.
const LAST_BUILD = new Date()

// Jobs come and go in the admin, so the map is always read fresh.
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await getSitePages()
  return pages.filter((p) => p.search).map((p) => ({
    url: `${SITE_URL}${p.path === '/' ? '' : p.path}`,
    lastModified: LAST_BUILD,
    changeFrequency: p.search!.often,
    priority: p.search!.priority,
  }))
}
