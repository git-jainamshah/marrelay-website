import { MetadataRoute } from 'next'
import { getSitePages } from '@/lib/site-pages'
import { SITE_URL } from '@/lib/env'

// Jobs come and go in the admin, so the map is always read fresh.
export const dynamic = 'force-dynamic'

// No lastModified: we do not track real edit dates, and search engines learn to distrust made-up ones.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await getSitePages()
  return pages.filter((p) => p.search).map((p) => ({
    url: `${SITE_URL}${p.path === '/' ? '' : p.path}`,
    changeFrequency: p.search!.often,
    priority: p.search!.priority,
  }))
}
