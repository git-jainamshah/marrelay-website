import { NextRequest, NextResponse } from 'next/server'
import { audit } from '@/lib/admin/db'
import { requireUser, requireEditor } from '@/lib/admin/auth'
import { changeFiles, getFiles, registerUpload, type FileAction } from '@/lib/admin/files'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Every file, where it is used, and how much room is left. ?refresh=1 asks the upload store again. */
export async function GET(req: NextRequest) {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  return NextResponse.json(await getFiles(req.nextUrl.searchParams.get('refresh') === '1'))
}

/** The browser has finished an upload: { url }. */
export async function POST(req: NextRequest) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const { url } = await req.json().catch(() => ({}))
  const file = typeof url === 'string' ? await registerUpload(url) : null
  if (!file) return NextResponse.json({ error: 'That upload could not be found. Please try again.' }, { status: 400 })
  await audit(auth.user.email, 'media_upload', file.filename)
  return NextResponse.json({ file })
}

/** Delete, restore or remove for good: { action, paths }. */
export async function PATCH(req: NextRequest) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const { action, paths } = await req.json().catch(() => ({}))
  if (!['delete', 'restore', 'forever'].includes(action) || !Array.isArray(paths) || !paths.length || paths.length > 500 || !paths.every((p) => typeof p === 'string')) {
    return NextResponse.json({ error: 'Choose at least one file.' }, { status: 400 })
  }
  try {
    const r = await changeFiles(paths, action as FileAction, `${auth.user.first_name} ${auth.user.last_name}`.trim())
    if (r.done.length) await audit(auth.user.email, `media_${action}`, r.done.map((p) => p.split('/').pop()).join(', ').slice(0, 500))
    return NextResponse.json(r)
  } catch (e) {
    console.error('[files]', e)
    return NextResponse.json({ error: 'Vercel did not answer, so nothing was removed. Please try again.' }, { status: 502 })
  }
}
