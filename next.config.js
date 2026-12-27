// Photos uploaded in the admin are resized like the built-in ones, but only from our own store.
const blobStore = (process.env.BLOB_READ_WRITE_TOKEN?.split('_')[3] || process.env.BLOB_STORE_ID?.replace(/^store_/, '') || '').toLowerCase()

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // the social graphics read these files while running, so they must ship with those functions
    outputFileTracingIncludes: Object.fromEntries(['/social-card/*', '/api/cron/social', '/api/admin/social/**'].map((route) => [route, [
      './lib/admin/fonts/*.ttf', './public/assets/marrelay-mark.png',
      ...['hills-hd', 'stairs-white', 'white-forms-blue', 'sea-horizon', 'desk-window', 'drafting-hands', 'keys-door', 'road-fields'].map((f) => `./public/assets/scenes/${f}.jpg`),
    ]])),
  },
  images: {
    remotePatterns: blobStore ? [{ protocol: 'https', hostname: `${blobStore}.public.blob.vercel-storage.com` }] : [],
    unoptimized: false,
    // the defaults, plus 2560 so full-width photos stay sharp on large and high density screens
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560, 3840],
    minimumCacheTTL: 2678400,
  },
  // Legacy brand asset paths (pre Martek -> Marrelay rename). The production DB
  // settings (company logo/icon), previously shared links and cached social cards
  // may still point at the old filenames, so keep serving them transparently.
  // Baseline security headers. Deliberately no Content-Security-Policy here:
  // GTM, Cookiebot, Meta and the admin all inject scripts at runtime, so a CSP
  // needs to be built against a real inventory of sources and tested, rather
  // than guessed at and shipped.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
        ],
      },
      // Background footage is large and never changes under the same name, so browsers keep it.
      { source: '/assets/scenes/:file(.*-hd.*\\.mp4)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ]
  },
  async rewrites() {
    return [
      { source: '/assets/martek-mark.png', destination: '/assets/marrelay-mark.png' },
      { source: '/assets/martek-group-header.png', destination: '/assets/marrelay-header.png' },
      { source: '/assets/martek-offical-logo.png', destination: '/assets/marrelay-official-logo.png' },
      { source: '/assets/martek-only-logo.png', destination: '/assets/marrelay-only-logo.png' },
    ]
  },
  async redirects() {
    return [
      // Landing pages live under /lp/* so they are easy to identify.
      { source: '/launch', destination: '/lp/launch', permanent: true },
      // The "coming soon" page never got its content.
      { source: '/abstracts', destination: '/case-studies', permanent: false },
      { source: '/landing-page/launch', destination: '/lp/launch', permanent: true },
    ]
  },
}

module.exports = nextConfig
