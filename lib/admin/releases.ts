import { unstable_cache } from 'next/cache'

/**
 * The website's versions, read from GitHub. Vercel has no copy of the git history, so nothing here
 * runs git. The repository is named by Vercel itself. GITHUB_TOKEN is optional while the repository
 * is public and required once it is private (a fine-grained, read-only token is enough).
 */
export type Release = { sha: string; title: string; details: string; author: string; date: string }
export type Place = { branch: string; label: string; sha: string | null }
export type Releases = { list: Release[]; places: Place[]; more: boolean }

const PER_PAGE = 30
export const BRANCHES = [
  { branch: 'main', label: 'Live site' },
  { branch: 'qa', label: 'QA' },
  { branch: 'dev', label: 'Dev' },
]

const owner = process.env.VERCEL_GIT_REPO_OWNER
const name = process.env.VERCEL_GIT_REPO_SLUG
export const repo = owner && name ? `${owner}/${name}` : null
export const thisSha = process.env.VERCEL_GIT_COMMIT_SHA || null
export const thisBranch = process.env.VERCEL_GIT_COMMIT_REF || null

/** main, qa and dev, plus the branch this preview was built from. */
export const branches = () =>
  thisBranch && !BRANCHES.some((b) => b.branch === thisBranch) ? [...BRANCHES, { branch: thisBranch, label: 'This preview' }] : BRANCHES

async function gh(path: string) {
  const token = process.env.GITHUB_TOKEN
  const r = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
    headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: 'no-store', signal: AbortSignal.timeout(8000),
  })
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`)
  return r.json()
}

const clean = (c: any): Release => {
  const [title, ...rest] = String(c.commit?.message || '').split('\n')
  return {
    sha: c.sha, title, author: c.commit?.author?.name || '', date: c.commit?.author?.date || '',
    // commit messages are wrapped at 72 letters: join each paragraph back into one line, keep lists
    details: rest.filter((l) => !/^(Co-Authored-By|Claude-Session|Signed-off-by):/i.test(l)).join('\n').trim().replace(/([^\n])\n(?!\n|\s*([-*]|\d+\.)\s)\s*/g, '$1 '),
  }
}

// Kept for five minutes, so GitHub is rarely asked.
const cached = unstable_cache(async (branch: string, page: number): Promise<Releases> => {
  const [list, ...heads] = await Promise.all([
    gh(`commits?sha=${encodeURIComponent(branch)}&per_page=${PER_PAGE}&page=${page}`),
    ...branches().map((b) => gh(`commits?sha=${encodeURIComponent(b.branch)}&per_page=1`).then((x) => x[0]?.sha ?? null, () => null)),
  ])
  return { list: list.map(clean), more: list.length === PER_PAGE, places: branches().map((b, i) => ({ ...b, sha: heads[i] })) }
}, ['releases'], { revalidate: 300 })

// If GitHub is busy, the last good answer is better than an error.
const last = new Map<string, Releases>()
export async function getReleases(branch: string, page: number): Promise<Releases> {
  const key = `${branch}:${page}`
  try {
    const r = await cached(branch, page)
    last.set(key, r)
    return r
  } catch (e) {
    const old = last.get(key)
    if (old) return old
    throw e
  }
}

/** The address Vercel gave this exact version when it was built, so it can be opened and compared. */
export const getReleaseUrl = unstable_cache(async (sha: string): Promise<string | null> => {
  for (const d of (await gh(`deployments?sha=${sha}&per_page=5`)) as { id: number }[]) {
    const done = (await gh(`deployments/${d.id}/statuses?per_page=10`)).find((s: any) => s.state === 'success' && s.environment_url)
    if (done && /^https:\/\/[\w.-]+\.vercel\.app\/?$/.test(done.environment_url)) return done.environment_url
  }
  return null
}, ['release-url'], { revalidate: 3600 })
