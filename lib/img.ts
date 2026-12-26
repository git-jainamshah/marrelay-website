/**
 * Responsive image props for plain <img> tags.
 *
 * The site uses <img> everywhere (media slots can be swapped from the admin),
 * so phones were downloading the full desktop JPGs. This routes local raster
 * images through Next's built-in optimizer, which resizes and re-encodes them
 * (WebP/AVIF) per width, so a phone fetches ~60-120KB instead of ~400KB.
 *
 * Photos uploaded in the admin live in our Vercel Blob store and get the same treatment.
 * Anything else (SVG, GIF, video, other addresses) is passed through untouched.
 */
const WIDTHS = [640, 828, 1200, 1920, 2560] as const
const RASTER = /^\/(?!\/)[^?#]+\.(jpe?g|png|webp)$/i

/** A file uploaded in Admin > Files. next.config.js only lets the optimizer read our own store. */
export const UPLOADED = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//

const opt = (src: string, w: number, q = 70) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=${q}`

export function rimg(src: string | undefined | null, sizes = '100vw', q = 70): { src: string; srcSet?: string; sizes?: string } {
  if (!src || !RASTER.test(src.replace(UPLOADED, '/'))) return { src: src || '' }
  return {
    src: opt(src, 1200, q),
    srcSet: WIDTHS.map((w) => `${opt(src, w, q)} ${w}w`).join(', '),
    sizes,
  }
}
