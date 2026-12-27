import { getSocialPost } from '@/lib/social-posts'
import { renderCard } from '@/lib/social-card'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * A post's graphic. Public, because Instagram and Facebook collect it from
 * here, and outside /api/ because robots.txt closes that to Meta's fetcher.
 */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const post = await getSocialPost(params.id).catch(() => null)
  if (!post) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(await renderCard(post.draft)), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300, s-maxage=86400', 'X-Robots-Tag': 'noindex' } })
}
