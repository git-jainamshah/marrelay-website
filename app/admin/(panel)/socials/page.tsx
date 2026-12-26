'use client'

import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Toggle } from '@/components/admin/ui'
import PageHeader from '@/components/admin/PageHeader'
import SaveBar from '@/components/admin/SaveBar'
import { HistoryButton } from '@/components/admin/HistoryDrawer'
import { loadSetting, saveSetting } from '@/lib/admin/client'

type Social = { platform: string; label: string; href: string; enabled: boolean }

type Feed = { token: boolean; handle: string; href: string; posts: { href: string; image: string; caption: string }[] }

const KNOWN_PLATFORMS = ['Instagram', 'LinkedIn', 'X', 'Facebook', 'YouTube', 'TikTok', 'Pinterest', 'Threads']

export default function SocialsPage() {
  const [socials, setSocials] = useState<Social[] | null>(null)
  const [saved, setSaved] = useState('')
  const [busy, setBusy] = useState(false)
  const [feed, setFeed] = useState<Feed | null>(null)
  useEffect(() => { fetch('/api/admin/instagram').then((r) => (r.ok ? r.json() : null)).then(setFeed).catch(() => {}) }, [])

  useEffect(() => {
    loadSetting<Social[]>('socials').then((v) => { const list = v || []; setSocials(list); setSaved(JSON.stringify(list)) })
  }, [])

  const dirty = !!socials && JSON.stringify(socials) !== saved
  async function save() {
    setBusy(true)
    if (await saveSetting('socials', socials)) setSaved(JSON.stringify(socials))
    setBusy(false)
  }

  const set = (i: number, patch: Partial<Social>) =>
    setSocials((s) => (s ? s.map((x, j) => (j === i ? { ...x, ...patch } : x)) : s))

  if (!socials) return <p className="ad-mut" style={{ fontSize: 14 }}>Loading…</p>

  return (
    <div className="ad-page" style={{ maxWidth: 820 }}>
      <PageHeader title="Social & Instagram"
        description="The links in the footer, menu and contact page. Switch one off to take it off the site."
        actions={<HistoryButton settingKey="socials" onRestored={(v) => { setSocials(v); setSaved(JSON.stringify(v)) }} />} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {socials.map((s, i) => (
          <div key={i} className="ad-card" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', opacity: s.enabled ? 1 : 0.55 }}>
            <Toggle checked={s.enabled} onChange={(v) => set(i, { enabled: v })} ariaLabel={`Show ${s.platform} on site`} />
            <div style={{ width: 130 }}>
              <select className="ad-input" value={s.platform} onChange={(e) => set(i, { platform: e.target.value })}>
                {[...new Set([...KNOWN_PLATFORMS, s.platform])].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div style={{ width: 180 }}>
              <input className="ad-input" placeholder="@handle" value={s.label} onChange={(e) => set(i, { label: e.target.value })} />
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <input className="ad-input mono" placeholder="https://…" value={s.href} onChange={(e) => set(i, { href: e.target.value })} />
            </div>
            <span className={`ad-badge ${s.enabled ? 'green' : 'grey'}`}>{s.enabled ? 'On site' : 'Hidden'}</span>
            <button className="ad-icon-btn danger" title="Remove"
              onClick={() => setSocials(socials.filter((_, j) => j !== i))}>
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>

      <button className="ad-btn-ghost" style={{ marginTop: 16 }}
        onClick={() => setSocials([...socials, { platform: 'Instagram', label: '', href: '', enabled: false }])}>
        <Plus size={15} /> Add platform
      </button>
      <section style={{ marginTop: 44 }}>
        <h2 style={{ marginBottom: 6 }}>Instagram posts on the site</h2>
        {!feed ? <p className="ad-mut" style={{ fontSize: 14 }}>Checking…</p> : (
          <>
            <p className="ad-mut" style={{ fontSize: 14, margin: '0 0 16px' }}>
              <span className={`ad-badge ${feed.posts.length ? 'green' : 'amber'}`} style={{ marginRight: 10 }}>{feed.posts.length ? 'Working' : feed.token ? 'Not loading' : 'Not connected'}</span>
              {feed.posts.length
                ? `The newest posts from ${feed.handle} show on the homepage and the Social page. New ones appear within about 30 minutes.`
                : feed.token
                  ? 'Instagram is not answering, or the token belongs to another account. Visitors see the calm photos instead. If this lasts, make a new token in Meta and save it in Vercel as INSTAGRAM_ACCESS_TOKEN.'
                  : 'Visitors see the calm photos instead. Add INSTAGRAM_ACCESS_TOKEN in Vercel to connect it.'}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 150px))', gap: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {feed.posts.map((p) => <a key={p.href} href={p.href} target="_blank" rel="noopener noreferrer"><img src={p.image} alt={p.caption || 'Instagram post'} style={{ width: '100%', aspectRatio: '3 / 4', objectFit: 'cover', display: 'block' }} /></a>)}
            </div>
          </>
        )}
      </section>
      <SaveBar dirty={dirty} busy={busy} onSave={save} onDiscard={() => saved && setSocials(JSON.parse(saved))} label="Save links" />
    </div>
  )
}
