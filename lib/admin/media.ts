/**
 * The database's first-run setup asks for a list of files to index. Files that ship with the
 * site are no longer kept in the database (see files.ts), so there is nothing to hand over.
 */
type Indexed = { filename: string; relPath: string; kind: 'photo' | 'video'; mime: string; size: number; modifiedAt: string }
export const loadMediaManifest = (): { files: Indexed[] } => ({ files: [] })
