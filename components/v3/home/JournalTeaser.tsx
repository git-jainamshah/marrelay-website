/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { POSTS, sortByPopularity } from '@/lib/blog'
import { postPhotoKey } from '@/lib/media-slots'
import type { SlotValues } from '@/lib/media-slots-server'
import { getViewCounts } from '@/lib/blog/views-server'
import MediaCard from '../MediaCard'
import { rimg } from '@/lib/img'

/** Home journal section: the four most-read guides, the first one with a photo. */
export default async function JournalTeaser({ slots }: { slots: SlotValues }) {
  const [feat, ...rest] = sortByPopularity(POSTS, await getViewCounts())
  if (!feat) return null

  return (
    <section id="journal" className="v-wrap v-sec">
      <div className="v-head" data-reveal>
        <h2 className="v-h2">Read this before you hire anyone.</h2>
        <Link href="/blogs" className="v-link">All {POSTS.length} articles →</Link>
      </div>
      <div className="v-jr">
        <MediaCard href={`/blogs/${feat.slug}`} data-reveal>
          <div className="m"><img {...rimg(slots[postPhotoKey(feat.slug)], '(max-width: 760px) 100vw, 50vw')} data-slot={postPhotoKey(feat.slug)} alt="" loading="lazy" decoding="async" /></div>
          <span className="tt">{feat.title}</span>
          <span className="dd">{feat.category} · {feat.readMinutes} min read</span>
        </MediaCard>
        <div className="ls">
          {rest.slice(0, 3).map((p) => (
            <Link key={p.slug} href={`/blogs/${p.slug}`} data-reveal>
              <span className="tt">{p.cardTitle ?? p.title}</span>
              <span className="dd">{p.category} · {p.readMinutes} min read</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
