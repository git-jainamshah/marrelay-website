export const MB = 1024 ** 2
export const GB = 1024 ** 3

export function fmtBytes(b: number): string {
  if (b >= GB) return `${(b / GB).toFixed(b % GB ? 2 : 0)} GB`
  if (b >= 100 * MB) return `${Math.round(b / MB)} MB`
  if (b >= MB) return `${(b / MB).toFixed(1)} MB`
  return b ? `${Math.max(1, Math.round(b / 1024))} KB` : '0 MB'
}
