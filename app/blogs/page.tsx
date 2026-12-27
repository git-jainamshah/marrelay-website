import type { Metadata } from 'next'
import Link from 'next/link'
import { postPhotoKey } from '@/lib/media-slots'
import { POSTS, sortByPopularity, formatPostDate } from '@/lib/blog'
import { getSlots } from '@/lib/media-slots-server'
import JournalIndex, { PostCard } from '@/components/v3/JournalIndex'
import { getViewCounts } from '@/lib/blog/views-server'
import { plainText } from '@/lib/blog/richtext'
import { OG_IMAGES } from '@/lib/og'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Journal: Web, Analytics & SEO Guides',
  description:
    'Practical guides on analytics, web performance, and engineering/CAD for small and mid-size businesses. Written to be used, not skimmed.',
  alternates: { canonical: '/blogs' },
  openGraph: {
    images: OG_IMAGES,
    title: 'Journal: Web, Analytics & SEO Guides | Marrelay',
    description: 'Practical guides on analytics, web performance, and engineering/CAD for small and mid-size businesses.',
    url: '/blogs',
  },
}

export default async function BlogsPage() {
  const [views, slots] = await Promise.all([getViewCounts(), getSlots()])
  // Most-read first (real view counts), exactly as before; the top post is featured.
  const posts: PostCard[] = sortByPopularity(POSTS, views).map((p) => ({
    slug: p.slug,
    title: p.title,
    card: p.cardTitle ?? p.title,
    excerpt: plainText(p.excerpt),
    category: p.category,
    date: formatPostDate(p.date),
    mins: p.readMinutes,
    tags: p.tags,
    photo: slots[postPhotoKey(p.slug)] ?? '',
  }))

  return (
    <section className="v-wrap v-top v-sec-b">
      <div className="v-pr-head">
        <h1 data-reveal>Journal</h1>
        <p data-reveal data-delay="1">Straight answers on websites, tracking, ads and drawings.</p>
      </div>
      <JournalIndex posts={posts} />
      <p className="v-aside">
        Got a question you want answered properly? <Link href="/contact">Ask us</Link> and we may write it up.
      </p>
    </section>
  )
}
