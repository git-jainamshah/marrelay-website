import { NextRequest, NextResponse } from 'next/server'
import { issueSignedToken } from '@vercel/blob'
import { handleUpload, handleUploadPresigned } from '@vercel/blob/client'
import { requireEditor } from '@/lib/admin/auth'
import { FOLDER, getFiles, uploadsOn } from '@/lib/admin/files'
import { fmtBytes } from '@/lib/admin/bytes'
import { MAX_UPLOAD, UPLOAD_TYPES, extOf } from '@/lib/admin/files-types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** What the browser needs to know before it uploads. */
export async function GET() {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  return NextResponse.json({ on: uploadsOn(), folder: FOLDER, signed: !process.env.BLOB_READ_WRITE_TOKEN })
}

/**
 * A one-file pass for the browser. Files go straight to Vercel Blob, because a request to our
 * own server may only carry 4.5 MB. Older stores sign with a token, newer ones by project.
 */
export async function POST(req: NextRequest) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  if (!uploadsOn()) return NextResponse.json({ error: 'Uploads are not turned on yet.' }, { status: 501 })

  const body = await req.json().catch(() => null)
  const pathname = String(body?.payload?.pathname || '')
  const size = Number(body?.payload?.clientPayload)
  const type = UPLOAD_TYPES[extOf(pathname)]
  const refuse = (error: string, status = 400) => NextResponse.json({ error }, { status })
  if (!String(body?.type).startsWith('blob.generate-')) return refuse('Unknown request.')
  if (!pathname.startsWith(FOLDER) || !/^[a-z]+\/[\w.-]+$/.test(pathname) || !type) return refuse('That type of file cannot be uploaded.')
  if (!(size > 0) || size > MAX_UPLOAD) return refuse(`Files can be up to ${fmtBytes(MAX_UPLOAD)}.`)

  const { uploads } = (await getFiles()).storage
  const left = uploads.limit - uploads.used - uploads.elsewhere
  if (size > left) return refuse(`Not enough space. This file is ${fmtBytes(size)} and ${fmtBytes(Math.max(0, left))} is left.`, 413)

  const rules = { allowedContentTypes: [type], maximumSizeInBytes: size }
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json(await handleUpload({ body, request: req, onBeforeGenerateToken: async () => ({ ...rules, addRandomSuffix: true }) }))
    }
    return NextResponse.json(await handleUploadPresigned({
      body, request: req, webhookPublicKey: 'not-used', // we ask the store ourselves afterwards
      getSignedToken: async () => ({
        token: await issueSignedToken({ ...rules, pathname, operations: ['put'], validUntil: Date.now() + 3_600_000 }),
        urlOptions: { ...rules, addRandomSuffix: true },
      }),
    }))
  } catch (e) {
    console.error('[files] could not start an upload', e)
    return refuse('Vercel did not accept the upload. Please try again.', 502)
  }
}
