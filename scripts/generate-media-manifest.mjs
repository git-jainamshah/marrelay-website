#!/usr/bin/env node
/**
 * Lists every file the site ships from public/ and where each one is used, for Admin > Files.
 * Written to lib/admin/media-manifest.json before every build (npm "prebuild").
 *
 * Use is worked out by following imports from the real pages, so a file only mentioned by
 * code nothing loads any more counts as unused. Media slots are left out here: which file a
 * slot shows is decided in the admin, so lib/admin/files.ts adds those when the page is opened.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const root = process.cwd()
const OUT = path.join(root, 'lib/admin/media-manifest.json')
const VIDEO = /\.(mp4|webm|mov)$/i
const PHOTO = /\.(jpe?g|png|gif|webp|svg|avif|ico)$/i
const REF = /\/(?:assets|geo)\/[\w\-./]*[\w-]\.[A-Za-z0-9]+/g
const PREFIX = /[`'"](\/(?:assets|geo)\/[\w\-./]*)(?:\$\{|['"]\s*\+)/g

// ---- which page loads which code ----
const code = /\.(tsx?|jsx?|css)$/
const walk = (d, out = []) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}
const resolve = (from, spec) => {
  const base = spec.startsWith('@/') ? path.join(root, spec.slice(2)) : spec.startsWith('.') ? path.resolve(path.dirname(from), spec) : null
  if (!base) return null
  return ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx'].map((x) => base + x).find((p) => fs.existsSync(p) && fs.statSync(p).isFile()) || null
}
const parsed = new Map()
const read = (file) => {
  if (parsed.has(file)) return parsed.get(file)
  const text = fs.readFileSync(file, 'utf8')
  const imports = [...text.matchAll(/(?:from|import|require\(|import\()\s*['"]([^'"]+)['"]/g)].map((m) => resolve(file, m[1])).filter((p) => p && code.test(p))
  const slots = file.endsWith('lib/media-slots.ts')
  // const B = '/assets/brands/' ... B + 'figma-mark.svg'
  const joined = [...text.matchAll(/const (\w+) = ['"](\/assets\/[\w\-./]*\/)['"]/g)]
    .flatMap(([, name, dir]) => [...text.matchAll(new RegExp(`\\b${name} \\+ ['"]([\\w\\-.]+)['"]`, 'g'))].map((m) => dir + m[1]))
  const info = { imports, refs: slots ? [] : [...new Set([...(text.match(REF) || []), ...joined])], prefixes: slots ? [] : [...text.matchAll(PREFIX)].map((m) => m[1]) }
  parsed.set(file, info)
  return info
}

const PAGES = {
  '': 'Home page', about: 'About page', contact: 'Contact page', pricing: 'Pricing page', careers: 'Careers page', blogs: 'Journal',
  'case-studies': 'Case studies page', services: 'Services page', 'lp/launch': 'Landing: 30% offer',
  'blogs/[slug]': 'Journal articles', 'careers/[id]': 'Job pages', cookies: 'Cookie Policy', privacy: 'Privacy Policy', terms: 'Terms & Conditions',
  'services/web-development': 'Service: Web Development', 'services/data-analytics': 'Service: Data & Analytics', 'services/seo-ads': 'Service: SEO & Ads',
  'services/social': 'Service: Social', 'services/engineering': 'Service: Engineering & CAD',
}
const HIDDEN = ['Behind the scenes', 'Link previews and browser icons']
function label(entry) {
  const p = path.relative(root, entry).replace(/\\/g, '/')
  if (p.startsWith('app/admin') || p.startsWith('app/api/admin')) return { label: 'Admin' }
  if (p === 'app/layout.tsx' || p === 'app/template.tsx') return { label: 'Every page' }
  const m = p.match(/^app\/(.*?)\/?(page|layout|route)\.tsx?$/)
  if (!m) return { label: 'Link previews and browser icons' }
  if (m[2] === 'route') return { label: 'Behind the scenes' }
  const url = m[1]
  return { label: PAGES[url] ?? url.split('/').map((s) => s.replace(/\[.*\]/, 'every page').replace(/-/g, ' ')).join(' / ').replace(/^./, (c) => c.toUpperCase()), ...(url.includes('[') ? {} : { href: `/${url}` }) }
}

const uses = new Map() // path or prefix -> Map(label -> use)
const add = (key, use) => { if (!uses.has(key)) uses.set(key, new Map()); uses.get(key).set(use.label, use) }
for (const entry of walk(path.join(root, 'app')).filter((f) => /\.tsx?$/.test(f))) {
  if (!/\/(page|layout|template|route|not-found|error|loading|manifest|robots|sitemap|icon|apple-icon|opengraph-image|twitter-image)\.tsx?$/.test(entry)) continue
  const use = label(entry)
  const seen = new Set()
  const queue = [entry]
  while (queue.length) {
    const f = queue.pop()
    if (seen.has(f)) continue
    seen.add(f)
    const { imports, refs, prefixes } = read(f)
    refs.forEach((r) => add(r, use))
    prefixes.forEach((r) => add(`${r}*`, use))
    queue.push(...imports)
  }
}
const config = fs.readFileSync(path.join(root, 'next.config.js'), 'utf8')
const aliases = [...config.matchAll(/source: '(\/assets\/[^']+)', destination: '(\/assets\/[^']+)'/g)]
for (const [, from, to] of aliases) { add(to, { label: 'Old links that still work' }); uses.delete(from) }

const usesOf = (p) => {
  const all = new Map(uses.get(p) || [])
  for (const [k, v] of uses) if (k.endsWith('*') && k.length > '/assets/*'.length && p.startsWith(k.slice(0, -1))) for (const [l, u] of v) all.set(l, u)
  // used on every page says it all
  const every = all.get('Every page')
  if (every) return [every]
  const list = [...all.values()].sort((a, b) => a.label.localeCompare(b.label))
  const pages = list.filter((u) => !HIDDEN.includes(u.label))
  return pages.length ? pages : list
}

// ---- files ----
let before = []
try { before = JSON.parse(fs.readFileSync(OUT, 'utf8')).files || [] } catch { /* first run */ }
const known = new Map(before.filter((f) => f.addedAt).map((f) => [f.path, f.addedAt]))
const added = (p) => {
  if (known.has(p)) return known.get(p)
  try {
    const d = execFileSync('git', ['log', '--diff-filter=A', '--format=%cI', '-1', '--', `public${p}`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
    if (d) return new Date(d).toISOString()
  } catch { /* no git here */ }
  return new Date().toISOString()
}

const pub = path.join(root, 'public')
const sizes = new Map(walk(pub).map((f) => ['/' + path.relative(pub, f).replace(/\\/g, '/'), fs.statSync(f).size]).sort(([a], [b]) => (a < b ? -1 : 1)))
const files = []
let geo = null
for (const [p, size] of sizes) {
  // the country, state and city lists are one thing to a person
  if (p.startsWith('/geo/')) { geo ??= { path: '/geo/', name: 'Country, state and city lists', kind: 'file', size: 0, count: 0, addedAt: added('/geo'), uses: [{ label: 'Careers page', href: '/careers' }] }; geo.size += size; geo.count++; continue }
  // our footage comes in four cuts (see SkyVideo); they belong to the main one
  const main = p.replace(/(-hd)(-sm)?(\.av1)?\.mp4$/, '$1.mp4')
  if (main !== p && sizes.has(main)) continue
  const cuts = [`-sm.mp4`, `.av1.mp4`, `-sm.av1.mp4`].map((x) => p.replace(/\.mp4$/, x)).filter((x) => /-hd\.mp4$/.test(p) && sizes.has(x))
  files.push({
    path: p, name: path.basename(p), kind: VIDEO.test(p) ? 'video' : PHOTO.test(p) ? 'photo' : 'file',
    size: size + cuts.reduce((n, c) => n + sizes.get(c), 0), ...(cuts.length ? { cuts } : {}), addedAt: added(p),
    uses: p.endsWith('CREDITS.md') ? [{ label: 'Record of where the photos came from' }] : p.startsWith('/assets/') ? usesOf(p) : [{ label: 'Read by search engines and other services' }],
  })
}
if (geo) files.push(geo)

const missing = [...uses].filter(([k]) => !k.endsWith('*') && k.startsWith('/assets/') && !sizes.has(k)).map(([k, v]) => ({ path: k, uses: [...v.values()] }))
fs.writeFileSync(OUT, JSON.stringify({ files, missing }, null, 1) + '\n')
const idle = files.filter((f) => !f.uses.length)
console.log(`files: ${files.length} listed, ${idle.length} with no direct use, ${missing.length} missing`)
