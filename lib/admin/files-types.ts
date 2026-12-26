export type FileUse = { label: string; href?: string }
export type FileKind = 'photo' | 'video' | 'file'

export type SiteFile = {
  /** What the site points at: /assets/... for files that ship with it, a full address for uploads. */
  relPath: string
  filename: string
  kind: FileKind
  size: number
  addedAt: string
  source: 'site' | 'upload'
  links: FileUse[]
  /** How many files this stands for: the four cuts of our own footage, or a folder of lists. */
  parts?: number
  deleted?: { at: string; by: string }
}

export type Snapshot = {
  uploads: { on: boolean; used: number; elsewhere: number; limit: number; checkedAt: string | null; error?: string }
  database: { used: number; limit: number; limitIsLive: boolean; groups: { label: string; bytes: number }[] } | null
  missing: { path: string; uses: FileUse[] }[]
}

/** A site file that a past release has already left out. */
export type LeftOut = { path: string; at: string; by: string }

export type FilesResponse = { media: SiteFile[]; leftOut: LeftOut[]; slots: Record<string, string>; storage: Snapshot }

/** What may be uploaded. Web pages and scripts are left out on purpose. */
export const UPLOAD_TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  pdf: 'application/pdf', txt: 'text/plain', csv: 'text/csv', zip: 'application/zip',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}
export const MAX_UPLOAD = 200 * 1024 * 1024
export const extOf = (name: string) => (name.split(/[?#]/)[0].split('.').pop() || '').toLowerCase()
export const kindOf = (name: string): FileKind => {
  const t = UPLOAD_TYPES[extOf(name)] || ''
  return t.startsWith('image/') ? 'photo' : t.startsWith('video/') ? 'video' : 'file'
}
