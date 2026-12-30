import { ImageResponse } from 'next/og'
import { getPost, postSlugs } from '@/lib/blog'

/**
 * Per-article social card.
 *
 * Every post used to share one generic site header, which meant nine different
 * articles looked identical in a Slack unfurl, a LinkedIn share or a Google
 * Discover card. Generating one per post costs nothing at request time (these
 * are static, produced at build via generateStaticParams) and gives each
 * article its own recognisable card.
 *
 * Deliberately typographic: no network fonts and no remote images, so the
 * route cannot fail at build because a font CDN was slow.
 */

export const alt = 'Marrelay article'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export function generateStaticParams() {
  return postSlugs().map((slug) => ({ slug }))
}

export default function OgImage({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug)
  const title = post?.cardTitle ?? post?.title ?? 'Marrelay'
  const category = post?.category ?? 'Article'
  const minutes = post?.readMinutes

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0E0E0D',
          padding: '72px 80px',
          color: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg width="42" height="45" viewBox="41 28 419 446">
            <path fill="#ED1C24" d="M41 28H130A162 162 0 0 1 292 190V309A81.5 81.5 0 0 0 373.5 390.5H460V474H371A162 162 0 0 1 209 312V193A81.5 81.5 0 0 0 127.5 111.5H41ZM41 162H114.5V325A75 75 0 0 0 182 400A207 207 0 0 0 240 474H185A144 146 0 0 1 41 328ZM460 340H386.5V177A75 75 0 0 0 319 102A207 207 0 0 0 261 28H316A144 146 0 0 1 460 174Z" />
          </svg>
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 600, letterSpacing: -0.3 }}>Marrelay</div>
          <div style={{ display: 'flex', fontSize: 20, color: '#9A9A98' }}>Digital studio, Toronto</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          <div
            style={{
              display: 'flex',
              fontSize: 20,
              letterSpacing: 2,
              textTransform: 'uppercase',
              color: '#ED1C24',
              fontWeight: 600,
            }}
          >
            {category}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: title.length > 52 ? 62 : 74,
              lineHeight: 1.1,
              fontWeight: 700,
              letterSpacing: -1.6,
              maxWidth: 980,
            }}
          >
            {title}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 22, color: '#9A9A98' }}>
          <div style={{ display: 'flex', width: 40, height: 3, background: '#ED1C24' }} />
          <div style={{ display: 'flex' }}>marrelay.com</div>
          {minutes ? <div style={{ display: 'flex' }}>{`· ${minutes} min read`}</div> : null}
        </div>
      </div>
    ),
    size
  )
}
