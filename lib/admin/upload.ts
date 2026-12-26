'use client'

import { MAX_UPLOAD, UPLOAD_TYPES, extOf, type SiteFile } from './files-types'
import { fmtBytes } from './bytes'

const URL = '/api/admin/media/upload'
export const UPLOADS_OFF = 'Uploads are not turned on yet. Open Files to see how.'

/** Uploads one file straight to storage and returns it as the admin lists it. Throws a plain sentence. */
export async function uploadFile(f: File, onProgress?: (pct: number) => void): Promise<SiteFile> {
  const ext = extOf(f.name)
  if (!UPLOAD_TYPES[ext]) throw new Error(/^hei[cf]$/.test(ext) ? 'Browsers cannot show HEIC photos. Export it as JPG first.' : `${ext ? `.${ext}` : 'These'} files cannot be uploaded.`)
  if (f.size > MAX_UPLOAD) throw new Error(`Files can be up to ${fmtBytes(MAX_UPLOAD)}. This one is ${fmtBytes(f.size)}.`)

  const ask = await fetch(URL, { cache: 'no-store' }).then((r) => r.json())
  if (ask.error) throw new Error(ask.error)
  if (!ask.on) throw new Error(UPLOADS_OFF)

  const base = f.name.slice(0, -(ext.length + 1)).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80) || 'file'
  const pathname = `${ask.folder}${base}.${ext}`
  const client = await import('@vercel/blob/client')

  // the library hides why it was refused, so ask first and say it properly
  const type = ask.signed ? 'blob.generate-presigned-url' : 'blob.generate-client-token'
  const pass = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, payload: { pathname, clientPayload: String(f.size), multipart: false } }) })
  if (!pass.ok) throw new Error((await pass.json().catch(() => ({}))).error || 'The upload could not start.')

  const options = {
    access: 'public' as const, handleUploadUrl: URL, clientPayload: String(f.size), contentType: UPLOAD_TYPES[ext],
    multipart: f.size > 20 * 1024 * 1024, onUploadProgress: (e: { percentage: number }) => onProgress?.(Math.round(e.percentage)),
  }
  const blob = await (ask.signed ? client.uploadPresigned(pathname, f, options) : client.upload(pathname, f, options)).catch(() => { throw new Error('The upload stopped part way. Please try again.') })

  const r = await fetch('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: blob.url }) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'The upload could not be saved.')
  return d.file
}
