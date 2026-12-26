import { NextResponse } from 'next/server'
import { requireUser } from '@/lib/admin/auth'
import { getInstagram } from '@/lib/instagram'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Is the Instagram feed working? Says nothing about the token itself. */
export async function GET() {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  const feed = await getInstagram(3)
  return NextResponse.json({
    token: !!process.env.INSTAGRAM_ACCESS_TOKEN?.trim(), handle: feed.handle, href: feed.href,
    posts: feed.posts.map((p) => ({ href: p.href, image: p.slides[0].image, caption: p.caption })),
  })
}
