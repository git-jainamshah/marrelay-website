'use client'

/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import MediaCard from './MediaCard'
import { rimg } from '@/lib/img'
import { postPhotoKey } from '@/lib/media-slots'

export type PostCard = {
  slug: string; title: string; card: string; excerpt: string; category: string
  date: string; mins: number; tags: string[]; photo: string
}

/** Journal index: category tabs + search, filtered in the browser. Same /blogs URL. */
export default function JournalIndex({ posts }: { posts: PostCard[] }) {
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const cats = useMemo(() => ['All', ...Array.from(new Set(posts.map((p) => p.category)))], [posts])

  const query = q.trim().toLowerCase()
  const unfiltered = cat === 'All' && !query
  const filtered = posts.filter((p) =>
    (cat === 'All' || p.category === cat) &&
    (!query || `${p.title} ${p.excerpt} ${p.category} ${p.tags.join(' ')}`.toLowerCase().includes(query)))
  const [featured, ...rest] = posts
  const grid = unfiltered ? rest : filtered

  return (
    <>
      <div className="v-jbar" data-reveal>
        <div className="cats">
          {cats.map((c) => (
            <button key={c} type="button" className={cat === c ? 'on' : undefined} onClick={() => setCat(c)} aria-pressed={cat === c}>
              {c}
            </button>
          ))}
        </div>
        <label className="v-jsearch">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" strokeLinecap="round" /></svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles" aria-label="Search articles" />
        </label>
      </div>

      {unfiltered && featured && (
        <MediaCard href={`/blogs/${featured.slug}`} className="v-jtop" data-reveal>
          <div className="m">{featured.photo && <img {...rimg(featured.photo, '(max-width: 760px) 100vw, 60vw')} data-slot={postPhotoKey(featured.slug)} alt="" fetchPriority="high" decoding="async" />}</div>
          <div className="bd">
            <span className="tt">{featured.title}</span>
            <span className="ex">{featured.excerpt}</span>
            <span className="dd">{featured.category} · {featured.mins} min read</span>
          </div>
        </MediaCard>
      )}

      <div className="v-jlist">
        <span className="sr" role="status">{filtered.length} articles</span>
        {filtered.length === 0 && (
          <p style={{ marginTop: 24, fontSize: 17, color: 'var(--v-mut)' }}>
            Nothing matches that yet. Try another word, or{' '}
            <button type="button" onClick={() => { setQ(''); setCat('All') }} style={{ textDecoration: 'underline', background: 'none', border: 0, cursor: 'pointer', font: 'inherit', color: 'inherit', padding: 0 }}>
              clear the filters
            </button>.
          </p>
        )}
        <div className="v-jgrid">
          {grid.map((p) => <PostTile key={p.slug} p={p} />)}
        </div>
      </div>
    </>
  )
}

/** One article: photograph, title, one quiet line. */
export function PostTile({ p }: { p: Pick<PostCard, 'slug' | 'card' | 'category' | 'mins' | 'photo'> }) {
  return (
    <Link href={`/blogs/${p.slug}`} className="v-ptile">
      <span className="m">{p.photo && <img {...rimg(p.photo, '(max-width: 760px) 40vw, 33vw')} data-slot={postPhotoKey(p.slug)} alt="" loading="lazy" decoding="async" />}</span>
      <span className="tt">{p.card}</span>
      <span className="dd">{p.category} · {p.mins} min read</span>
    </Link>
  )
}
