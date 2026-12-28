/**
 * The engine behind /search. Runs on the server, so it can read the full text
 * of every article without sending any of it to the visitor's phone. The quick
 * search in the header uses the small index in lib/search-index.ts instead.
 *
 *   spelling   "analitycs" is matched to the closest word the site uses
 *   synonyms   "shopify", "blueprint" and "hiring" reach the right page
 *   meanings   "design" or "audit" can be several things: the page asks which
 */
import { SEARCH_INDEX } from './search-index'
import { POSTS } from './blog'
import { plainText } from './blog/richtext'
import { SERVICES_V3, CASES_V3, type ServiceKey } from './v3-content'
import { postPhotoKey } from './media-slots'
import { placeOf, type Role } from './careers'

export type Hit = { title: string; url: string; text: string; slot?: string; score: number }
export type Group = { name: string; hits: Hit[] }
export type Meaning = { title: string; text: string; url: string; slot: string }
export type SearchResult = { groups: Group[]; count: number; meanings: Meaning[]; corrected?: string; terms: string[] }

const STOP = new Set('a an and are at be by can do does for from get how i in is it me my need of on or our should so some that the their this to us want we what when where which who will with you your looking find please help someone much'.split(' '))

/** What people type, and the word the site uses for it. */
const SAME: Record<string, string[]> = {
  blueprint: ['drawing', 'cad'], drafting: ['cad'], autocad: ['cad'], solidworks: ['cad'], '3d': ['cad'], model: ['cad'], prototype: ['cad'],
  shop: ['store'], ecommerce: ['store'], shopify: ['store'], app: ['ui'], site: ['website'], homepage: ['website'], webpage: ['website'],
  job: ['careers'], jobs: ['careers'], hiring: ['careers'], vacancy: ['careers'], internship: ['careers'], career: ['careers'],
  price: ['pricing'], cost: ['pricing'], quote: ['pricing'], cheap: ['cheapest', 'pricing'], budget: ['pricing'], fee: ['pricing'],
  tag: ['tagging'], pixel: ['tracking'], ga: ['ga4'], stats: ['analytics'], metrics: ['analytics'], report: ['reporting'],
  adwords: ['ads'], ad: ['ads'], advertising: ['ads'], advertise: ['ads'], ppc: ['ads'], facebook: ['social'], instagram: ['social'], tiktok: ['social'], reels: ['social'],
  gdpr: ['consent', 'privacy'], cookie: ['cookies'], phone: ['contact'], email: ['contact'], address: ['contact'], call: ['contact'], slow: ['speed', 'vitals'], fast: ['speed'], ranking: ['seo'], google: ['seo'],
}

const svc = (k: ServiceKey) => SERVICES_V3.find((s) => s.key === k)!
const service = (k: ServiceKey, title: string, text: string): Meaning => ({ title, text, url: svc(k).url, slot: svc(k).posterSlot })
const guide = (slug: string, title: string): Meaning => ({ title, text: 'Guide', url: `/blogs/${slug}`, slot: postPhotoKey(slug) })
const example = (key: string, title: string): Meaning => { const c = CASES_V3.find((x) => x.key === key)!; return { title, text: 'Worked example', url: c.url, slot: c.poster } }

/** Words that mean different things to different people. First match wins. */
const MEANINGS: { words: string[]; list: () => Meaning[] }[] = [
  { words: ['design', 'designer', 'designing'], list: () => [service('web', 'A website or store', 'Web Development'), service('social', 'Posts and reels', 'Social'), service('eng', 'A part or product', 'Engineering & CAD')] },
  { words: ['drawing', 'drawings', 'drafting', '3d', 'model', 'cad', 'blueprint', 'file', 'files'], list: () => [service('eng', 'Get drawings made', 'Engineering & CAD'), guide('dwg-vs-step-vs-stl-cad-file-formats-explained', 'Pick the right file type'), example('eng', 'See finished drawings')] },
  { words: ['audit', 'review', 'check'], list: () => [service('data', 'Check my tracking', 'Data & Analytics'), service('seo', 'Check my Google ranking', 'SEO & Ads'), guide('core-web-vitals-for-non-developers', 'Check my site speed')] },
  { words: ['redesign', 'rebuild', 'migration', 'relaunch'], list: () => [service('web', 'Get my site rebuilt', 'Web Development'), guide('website-redesign-without-losing-seo', 'Keep my Google ranking'), example('web', 'See a finished rebuild')] },
  { words: ['ads', 'ad', 'advertising', 'advertise', 'campaign', 'ppc'], list: () => [service('seo', 'Have my ads run', 'SEO & Ads'), service('data', 'Measure what ads bring in', 'Data & Analytics'), guide('new-ways-to-advertise-ai-assistants', 'Advertise in ChatGPT')] },
  { words: ['marketing', 'growth', 'leads', 'customers', 'traffic', 'sales'], list: () => [service('seo', 'Be found on Google', 'SEO & Ads'), service('social', 'Grow on social', 'Social'), service('web', 'Turn visits into sales', 'Web Development')] },
  { words: ['content', 'video', 'videos', 'photo', 'writing', 'copy'], list: () => [service('social', 'Posts and reels', 'Social'), service('seo', 'Articles that rank', 'SEO & Ads'), service('web', 'Words and pages for my site', 'Web Development')] },
  { words: ['tracking', 'tracker', 'tag', 'tags', 'tagging', 'pixel', 'conversion', 'conversions', 'consent', 'cookies', 'cookie'], list: () => [service('data', 'Have tracking set up', 'Data & Analytics'), guide('google-consent-mode-v2-in-3-steps', 'Set up cookie consent'), guide('chatgpt-ads-conversion-tracking-setup', 'Track ChatGPT ads')] },
  { words: ['price', 'pricing', 'cost', 'costs', 'cheap', 'budget', 'quote', 'much'], list: () => [{ title: 'See our prices', text: 'Pricing', url: '/pricing', slot: 'service-web-detail' }, guide('how-much-does-a-small-business-website-cost', 'What a website costs'), guide('cheapest-way-to-start-a-business-online', 'Start for almost nothing')] },
  { words: ['website', 'websites', 'site', 'web', 'online', 'page'], list: () => [service('web', 'Have one built', 'Web Development'), guide('wordpress-vs-webflow-vs-custom-built', 'Choose a platform'), example('web', 'See a finished one')] },
  { words: ['google', 'ranking', 'rank', 'seo', 'search'], list: () => [service('seo', 'Rank higher', 'SEO & Ads'), service('data', 'Understand my visitors', 'Data & Analytics'), guide('website-redesign-without-losing-seo', 'Protect my ranking')] },
]

const START = (): Meaning[] => [
  { title: 'Talk to a person', text: 'Contact us', url: '/contact', slot: 'service-social-photo' },
  { title: 'See what we do', text: 'Services', url: '/services', slot: 'service-web-photo' },
  { title: 'See our prices', text: 'Pricing', url: '/pricing', slot: 'service-web-detail' },
]

/* -------------------------------------------------------------- the text */

type Doc = { group: string; title: string; url: string; text: string; slot?: string; head: string; keys: string; parts: { id?: string; text: string }[] }

const words = (s: string) => s.toLowerCase().match(/[a-z0-9]+/g) ?? []
const SKIP = new Set(['t', 'id', 'href', 'url', 'code', 'lang', 'src', 'slug', 'kind', 'tone', 'brand', 'icon'])
const strings = (v: unknown): string[] =>
  typeof v === 'string' ? [plainText(v)] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => (SKIP.has(k) ? [] : strings(x))) : []

const GROUP: Record<string, string> = { Services: 'Services', Blog: 'Guides', 'Case Studies': 'Worked examples' }
const slotFor = (url: string) =>
  SERVICES_V3.find((s) => s.url === url)?.posterSlot ?? CASES_V3.find((c) => c.url === url)?.poster ?? (url.startsWith('/blogs/') ? postPhotoKey(url.slice(7)) : undefined)

const DOCS: Doc[] = SEARCH_INDEX.filter((d) => d.url !== '/').map((d) => {
  const post = POSTS.find((p) => `/blogs/${p.slug}` === d.url)
  const parts: Doc['parts'] = []
  let id: string | undefined
  post?.blocks.forEach((b) => {
    if (b.t === 'h2') id = b.id
    if (b.t !== 'code' && b.t !== 'brands' && b.t !== 'sources') strings(b).forEach((text) => parts.push({ id, text }))
  })
  return { group: GROUP[d.section] ?? 'Studio', title: post ? post.cardTitle ?? post.title : d.title.replace(' - Case Study', ''), url: d.url, text: post ? plainText(post.excerpt) : d.description, slot: slotFor(d.url), head: `${d.title} ${post?.title ?? ''}`, keys: [...d.keywords, ...(post?.tags ?? [])].join(' '), parts }
})
const VOCAB = new Set([...DOCS.flatMap((d) => words(`${d.head} ${d.keys} ${d.text} ${d.parts.map((p) => p.text).join(' ')}`)), ...Object.keys(SAME), ...MEANINGS.flatMap((m) => m.words)])
const COMMON = [...new Set([...DOCS.flatMap((d) => words(`${d.head} ${d.keys}`)), ...Object.keys(SAME), ...MEANINGS.flatMap((m) => m.words)])].filter((w) => w.length > 3)

/* -------------------------------------------------------------- matching */

function distance(a: string, b: string): number {
  // letters added, missing, changed, or two swapped
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}
const root = (w: string) => (w.length > 4 ? w.replace(/(ies|es|s|ing)$/, '') : w)
const one = (w: string) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)
const same = (w: string) => SAME[w] ?? SAME[one(w)] ?? []
const known = (w: string) => [w, one(w), root(w), `${root(w)}e`].some((x) => VOCAB.has(x)) || [...VOCAB].some((v) => v.startsWith(w))

function correct(w: string): string {
  if (w.length < 4 || known(w)) return w
  const most = w.length > 7 ? 3 : w.length > 5 ? 2 : 1
  let best = w, score = most + 1
  for (const v of COMMON) {
    if (Math.abs(v.length - w.length) > most || v[0] !== w[0]) continue
    const n = distance(w, v)
    if (n < score) { best = v; score = n }
  }
  return best
}

/** Whole words, or the start of one: "ad" finds "ads", never "download". */
const hit = (text: string, w: string) => new RegExp(`(^|[^a-z0-9])${root(w)}${w.length < 4 ? '(s?)(?![a-z0-9])' : ''}`, 'i').test(text)

const cut = (s: string, w: string) => {
  const at = Math.max(0, s.toLowerCase().indexOf(root(w)))
  if (s.length <= 170) return s
  const from = at < 90 ? 0 : s.indexOf(' ', at - 70) + 1
  const end = s.lastIndexOf(' ', from + 165)
  return `${from ? '...' : ''}${s.slice(from, end > from ? end : from + 165)}...`
}

export function siteSearch(raw: string, roles: Role[]): SearchResult {
  const typed = words(raw.slice(0, 80))
  const fixed = typed.map(correct)
  const terms = fixed.filter((w) => !STOP.has(w)).slice(0, 8)
  const corrected = fixed.join(' ') !== typed.join(' ') ? fixed.join(' ') : undefined
  // "I need help": nothing to look up, so offer the ways to start
  if (!terms.length) return { groups: [], count: 0, terms: [], meanings: typed.length ? START() : [] }

  const jobs: Doc[] = roles.map((r) => ({
    group: 'Open roles', title: r.title, url: `/careers/${r.id.toLowerCase()}`, text: `${placeOf(r)}. ${r.type}, ${r.setup.toLowerCase()}.`,
    head: r.title, keys: `careers ${r.field} ${r.type} ${r.setup} ${placeOf(r)}`, parts: [],
  }))

  const wantsJob = terms.some((t) => same(t).includes('careers') || t === 'careers')
  const scored = [...DOCS, ...jobs].map((d) => {
    let score = 0, matched = 0, text = d.text, url = d.url
    for (const t of terms) {
      const best = (w: string, k: number) => (hit(d.head, w) ? 12 : hit(d.keys, w) ? 9 : hit(d.text, w) ? 5 : 0) * k
      let s = Math.max(best(t, 1), ...same(t).map((w) => best(w, 0.6)))
      const p = d.parts.find((x) => x.text.length > 40 && hit(x.text, t))
      if (p) {
        s += 2
        // the match is inside the article, so show that line and link to it
        if (!hit(d.head, t) && !hit(d.text, t)) { text = cut(p.text, t); if (p.id) url = `${d.url}#${p.id}` }
      }
      if (s) matched++
      score += s
    }
    if (d.group === 'Services') score *= 1.25
    if (d.group === 'Open roles' && !wantsJob) score *= 0.4
    return { d, matched, h: { title: d.title, url, text, slot: d.slot, score } as Hit }
  }).filter((x) => x.matched)

  // Every word if possible; otherwise the pages that match the most of them.
  const top = Math.max(0, ...scored.map((x) => x.matched))
  const keep = scored.filter((x) => x.matched === top)
  const groups: Group[] = []
  for (const { d, h } of keep.sort((a, b) => b.h.score - a.h.score)) {
    const g = groups.find((x) => x.name === d.group)
    if (g) g.hits.push(h)
    else groups.push({ name: d.group, hits: [h] })
  }

  // Only a short search is unclear. "website redesign seo checklist" is not.
  const unclear = terms.length <= 2 ? MEANINGS.find((m) => terms.some((t) => m.words.includes(t) || m.words.includes(one(t)))) : undefined
  return { groups, count: keep.length, meanings: unclear?.list() ?? [], corrected, terms: [...terms, ...terms.flatMap(same)] }
}
