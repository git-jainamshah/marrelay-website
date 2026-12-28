/**
 * Every page of the site, in one list. The sitemap search engines read and the
 * Site map screen in the admin both come from here, so they cannot disagree.
 * A new page goes in this list.
 */
import { POSTS } from '@/lib/blog'
import { getOpenRoles } from '@/lib/careers-store'
import { SLOT_DEFS } from '@/lib/media-slots'

export type SitePage = {
  path: string
  title: string
  group: 'Main pages' | 'Services' | 'Case studies' | 'Journal' | 'Careers' | 'Campaigns' | 'Legal'
  /** In the sitemap for search engines. Left out: kept off it, and `why` says the reason. */
  search?: { often: 'weekly' | 'monthly'; priority: number }
  why?: string
  /** Admin screens that change this page. */
  edit?: { label: string; href: string }[]
}

const PRICING = { label: 'Prices', href: '/admin/pricing' }
const LEGAL = { label: 'Text', href: '/admin/legal' }
const ANNOUNCE = { label: 'Top bar', href: '/admin/announcements' }

export async function getSitePages(): Promise<SitePage[]> {
  const roles = await getOpenRoles()
  const w = (priority: number) => ({ often: 'weekly' as const, priority })
  const m = (priority: number) => ({ often: 'monthly' as const, priority })
  const pages: SitePage[] = [
    { path: '/', title: 'Home', group: 'Main pages', search: w(1), edit: [ANNOUNCE, PRICING, { label: 'Social links', href: '/admin/socials' }] },
    { path: '/about', title: 'About us', group: 'Main pages', search: m(0.5) },
    { path: '/pricing', title: 'Pricing', group: 'Main pages', search: m(0.5), edit: [PRICING] },
    { path: '/contact', title: 'Contact us', group: 'Main pages', search: m(0.8), edit: [{ label: 'Contact details', href: '/admin/company' }, { label: 'Social links', href: '/admin/socials' }] },
    { path: '/services', title: 'All services', group: 'Services', search: m(0.6), edit: [ANNOUNCE] },
    { path: '/services/web-development', title: 'Web development', group: 'Services', search: w(0.9), edit: [PRICING] },
    { path: '/services/data-analytics', title: 'Data & analytics', group: 'Services', search: w(0.9), edit: [PRICING] },
    { path: '/services/social', title: 'Social', group: 'Services', search: w(0.9), edit: [PRICING] },
    { path: '/services/seo-ads', title: 'SEO & ads', group: 'Services', search: w(0.9), edit: [PRICING] },
    { path: '/services/engineering', title: 'Engineering & CAD', group: 'Services', search: w(0.9), edit: [PRICING] },
    { path: '/case-studies', title: 'All case studies', group: 'Case studies', search: m(0.8) },
    { path: '/projects/web-development', title: 'Web development', group: 'Case studies', search: m(0.7) },
    { path: '/projects/analytics-tagging', title: 'Analytics & tagging', group: 'Case studies', search: m(0.7) },
    { path: '/projects/engineering-drawings', title: 'Engineering drawings', group: 'Case studies', search: m(0.7) },
    { path: '/blogs', title: 'All articles', group: 'Journal', search: w(0.8) },
    ...POSTS.map((p): SitePage => ({ path: `/blogs/${p.slug}`, title: p.title, group: 'Journal', search: m(0.7) })),
    { path: '/careers', title: 'Careers', group: 'Careers', search: m(0.4), edit: [{ label: 'Jobs', href: '/admin/careers' }] },
    ...roles.map((r): SitePage => ({
      path: `/careers/${r.id.toLowerCase()}`, title: `${r.title} (${r.id})`, group: 'Careers', edit: [{ label: 'Job', href: `/admin/careers?job=${r.id}` }],
      ...(r.sample ? { why: 'Test job. It never shows on the live site.' } : { search: w(0.5) }),
    })),
    { path: '/search', title: 'Search results', group: 'Main pages', why: 'Results change with every search, so search engines are asked to skip it.' },
    { path: '/lp/launch', title: 'Launch offer', group: 'Campaigns', why: 'For ads only, so it stays out of search on purpose.' },
    { path: '/privacy', title: 'Privacy Policy', group: 'Legal', why: 'Linked in the footer. Not listed for search.', edit: [LEGAL] },
    { path: '/cookies', title: 'Cookie Policy', group: 'Legal', why: 'Linked in the footer. Not listed for search.', edit: [LEGAL, { label: 'Banner', href: '/admin/consent' }] },
    { path: '/terms', title: 'Terms & Conditions', group: 'Legal', why: 'Linked in the footer. Not listed for search.', edit: [LEGAL] },
    { path: '/data-deletion', title: 'Delete my data', group: 'Legal', search: m(0.2), edit: [LEGAL, { label: 'Requests', href: '/admin/data-requests' }] },
  ]
  return pages.map((p) => {
    const n = SLOT_DEFS.filter((s) => s.pageUrl === p.path).length
    return n ? { ...p, edit: [...(p.edit ?? []), { label: n === 1 ? '1 photo' : `${n} photos and videos`, href: `/admin/media?page=${p.path}` }] } : p
  })
}
