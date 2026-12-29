'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react'
import { ExternalLink, Eye } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import SaveBar from '@/components/admin/SaveBar'
import { HistoryButton } from '@/components/admin/HistoryDrawer'
import { Toggle } from '@/components/admin/ui'
import { loadSetting, saveSetting } from '@/lib/admin/client'
import { MediaField } from '@/components/admin/MediaPicker'

type Bar = { pill: string; text: string; ctaLabel: string; ctaHref: string; contactHref: string }
type Announcement = { enabled?: boolean; default: Bar; pages?: string[] }
type Promo = {
  enabled: boolean; template: 'copy' | 'picture' | 'signup'
  title: string; body: string; finePrint?: string; imageUrl: string
  primaryLabel: string; primaryHref: string; secondaryLabel: string; secondaryHref: string
  delaySeconds: number; frequency: 'once-per-session' | 'every-visit'
}

/** Mirrors STRIP_PAGES in the site header. */
const DEFAULT_PAGES = ['/', '/services', '/services/web-development']

/* ---------- previews: same type, colours and spacing as the live components ---------- */

function renderBold(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>
  )
}

function BarPreview({ bar, enabled }: { bar: Bar; enabled: boolean }) {
  return (
    <div className={`ad-prev ad-prev-bar${enabled ? '' : ' off'}`} aria-label="Preview of the top bar">
      <div className="ad-prev-chrome"><i /><i /><i /><span>marrelay.com</span></div>
      <div className="bar">
        <span className="l">
          <span>{renderBold(bar.text || 'Your message will appear here.')}</span>
        </span>
        {bar.ctaLabel && <span className="cta">{bar.ctaLabel} →</span>}
      </div>
      <div className="site">
        <span className="logo"><img src="/assets/marrelay-mark.png" alt="" /><b>Marrelay</b></span>
        <span className="nav"><i /><i /><i /><i /></span>
      </div>
      {!enabled && <div className="ad-prev-off">Bar is switched off. Visitors will not see it.</div>}
    </div>
  )
}

function PromoPreview({ p }: { p: Promo }) {
  return (
    <div className={`ad-prev ad-prev-promo${p.enabled ? '' : ' off'}`} aria-label="Preview of the promo pop-up">
      <div className="ad-prev-chrome"><i /><i /><i /><span>marrelay.com</span></div>
      <div className="scene">
        <div className="card">
          <span className="x">×</span>
          {p.template !== 'copy' && (
            p.imageUrl ? <img src={p.imageUrl} alt="" className="pic" /> : p.template === 'picture' && <div className="pic ph">Add a picture</div>
          )}
          <h3>{p.title || 'Your headline'}</h3>
          {p.body && <p>{p.body}</p>}
          {p.template === 'signup' ? (
            <div className="form">
              <span className="in">First and last name *</span>
              <span className="in">Email address *</span>
              <span className="in">Phone (optional)</span>
              <span className="consent"><i /> I consent to sharing my personal details…</span>
              <span className="btn pri">{p.primaryLabel || 'Sign up'}</span>
            </div>
          ) : (
            <div className="btns">
              {p.primaryLabel && <span className="btn pri">{p.primaryLabel}</span>}
              {p.secondaryLabel && <span className="btn sec">{p.secondaryLabel}</span>}
            </div>
          )}
          {p.finePrint && <p style={{ margin: '8px 0 0', fontSize: 10 }}>{p.finePrint}</p>}
        </div>
      </div>
      <div className="ad-prev-meta">
        {p.enabled
          ? <>Shows <b>{p.delaySeconds}s</b> after a page opens, <b>{p.frequency === 'once-per-session' ? 'once per visit' : 'on every page load'}</b>.</>
          : 'Pop-up is switched off. Visitors will not see it.'}
      </div>
    </div>
  )
}

/* ---------- page ---------- */

export default function AnnouncementsPage() {
  const [ann, setAnn] = useState<Announcement | null>(null)
  const [promo, setPromo] = useState<Promo | null>(null)
  const [savedAnn, setSavedAnn] = useState('')
  const [savedPromo, setSavedPromo] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    loadSetting<Announcement>('announcement').then((v) => { if (v) { setAnn(v); setSavedAnn(JSON.stringify(v)) } })
    loadSetting<Promo>('promo_banner').then((v) => { if (v) { setPromo(v); setSavedPromo(JSON.stringify(v)) } })
  }, [])

  const annDirty = !!ann && JSON.stringify(ann) !== savedAnn
  const promoDirty = !!promo && JSON.stringify(promo) !== savedPromo
  const dirty = annDirty || promoDirty

  async function saveAll() {
    setBusy(true)
    if (annDirty && ann) { if (await saveSetting('announcement', ann)) setSavedAnn(JSON.stringify(ann)) }
    if (promoDirty && promo) { if (await saveSetting('promo_banner', promo)) setSavedPromo(JSON.stringify(promo)) }
    setBusy(false)
  }
  function discard() {
    if (savedAnn) setAnn(JSON.parse(savedAnn))
    if (savedPromo) setPromo(JSON.parse(savedPromo))
  }

  const input = 'ad-input'
  const barFields = (bar: Bar, set: (patch: Partial<Bar>) => void) => (
    <div className="ad-grid2">
      <div><label className="ad-label">Button text</label>
        <input className={input} value={bar.ctaLabel} placeholder="See pricing" onChange={(e) => set({ ctaLabel: e.target.value })} /></div>
      <div className="span2"><label className="ad-label">Message · wrap words in **double asterisks** to make them bold</label>
        <input className={input} value={bar.text} onChange={(e) => set({ text: e.target.value })} /></div>
      <div><label className="ad-label">Button link</label>
        <input className={input} value={bar.ctaHref} placeholder="/pricing" onChange={(e) => set({ ctaHref: e.target.value })} /></div>
    </div>
  )

  return (
    <div className="ad-page">
      <PageHeader
        title="Top bar & pop-up"
        description="The thin line above the menu, and the pop-up that opens after a few seconds. Turn each one on or off here."
        actions={<a href="/" target="_blank" className="ad-btn-ghost sm"><ExternalLink size={14} /> Open site</a>}
      />

      {/* ================= Top bar ================= */}
      {ann && (
        <section className="ad-block" id="bar">
          <header className="ad-block-head">
            <div>
              <h2>Top announcement bar</h2>
              <p>The single line above the menu. Good for an offer, a launch, or a short notice.</p>
            </div>
            <div className="ad-block-tools">
              <HistoryButton settingKey="announcement" onRestored={(v) => { setAnn(v); setSavedAnn(JSON.stringify(v)) }} />
              <div className="ad-live-ctl">
                <Toggle checked={ann.enabled !== false} onChange={(v) => setAnn({ ...ann, enabled: v })} ariaLabel="Enable the top bar on the live site" />
                <span className={ann.enabled !== false ? 'on' : ''}>{ann.enabled !== false ? 'Enabled on LIVE site' : 'Not shown on the live site'}</span>
                {ann.enabled !== false
                  ? <button type="button" className="ad-btn-ghost sm danger" onClick={() => setAnn({ ...ann, enabled: false })}>End / disable bar now</button>
                  : <button type="button" className="ad-btn sm" onClick={() => setAnn({ ...ann, enabled: true })}>Enable on LIVE site</button>}
              </div>
            </div>
          </header>

          <div className="ad-split">
            <div className="ad-split-form">
              <div className="ad-card">
                <div className="ad-kicker" style={{ marginBottom: 12 }}>The message</div>
                {barFields(ann.default, (p) => setAnn({ ...ann, default: { ...ann.default, ...p } }))}
              </div>

              <div className="ad-card">
                <label className="ad-label" htmlFor="ann-pages">Show it on these pages, one address per line (the home page is /)</label>
                <textarea id="ann-pages" rows={4} className={input} value={(ann.pages ?? DEFAULT_PAGES).join('\n')}
                  onChange={(e) => setAnn({ ...ann, pages: e.target.value.split('\n').map((x) => x.trim()) })} />
              </div>
            </div>

            <aside className="ad-split-preview">
              <div className="ad-prev-head">
                <span><Eye size={14} /> Live preview</span>
              </div>
              <BarPreview bar={ann.default} enabled={ann.enabled !== false} />
              <p className="ad-prev-note">Updates as you type. On phones only the bold words show, and the whole line is the link.</p>
            </aside>
          </div>
        </section>
      )}

      {/* ================= Promo pop-up ================= */}
      {promo && (
        <section className="ad-block" id="promo">
          <header className="ad-block-head">
            <div>
              <h2>Promo pop-up</h2>
              <p>A card that appears over the page. Use it for a time-limited offer or to collect sign-ups. Keep it off when there is nothing to say.</p>
            </div>
            <div className="ad-block-tools">
              <HistoryButton settingKey="promo_banner" onRestored={(v) => { setPromo(v); setSavedPromo(JSON.stringify(v)) }} />
              <div className="ad-live-ctl">
                <Toggle checked={promo.enabled} onChange={(v) => setPromo({ ...promo, enabled: v })} ariaLabel="Enable the pop-up on the live site" />
                <span className={promo.enabled ? 'on' : ''}>{promo.enabled ? 'Enabled on LIVE site' : 'Not shown on the live site'}</span>
                {promo.enabled
                  ? <button type="button" className="ad-btn-ghost sm danger" onClick={() => setPromo({ ...promo, enabled: false })}>End / disable pop-up now</button>
                  : <button type="button" className="ad-btn sm" onClick={() => setPromo({ ...promo, enabled: true })}>Enable on LIVE site</button>}
              </div>
            </div>
          </header>

          <div className="ad-split">
            <div className="ad-split-form">
              <div className="ad-card">
                <label className="ad-label">Style</label>
                <div className="ad-seg">
                  {([
                    ['copy', 'Text + buttons', 'A headline, a line of text and up to two buttons.'],
                    ['picture', 'Picture + buttons', 'Same, with a photo beside the text.'],
                    ['signup', 'Sign-up form', 'Name, email and phone, with a photo if you add one. Goes straight into Leads.'],
                  ] as const).map(([k, label, hint]) => (
                    <button key={k} type="button" className={promo.template === k ? 'on' : ''} onClick={() => setPromo({ ...promo, template: k })} title={hint}>
                      {label}
                    </button>
                  ))}
                </div>

                <div className="ad-grid2" style={{ marginTop: 16 }}>
                  <div className="span2"><label className="ad-label">Headline</label>
                    <input className={input} value={promo.title} onChange={(e) => setPromo({ ...promo, title: e.target.value })} /></div>
                  <div className="span2"><label className="ad-label">Text</label>
                    <textarea rows={2} className={input} value={promo.body} onChange={(e) => setPromo({ ...promo, body: e.target.value })} /></div>
                  <div className="span2"><label className="ad-label">Small print (optional)</label>
                    <textarea rows={2} className={input} value={promo.finePrint ?? ''} onChange={(e) => setPromo({ ...promo, finePrint: e.target.value })} /></div>
                  {promo.template !== 'copy' && (
                    <div className="span2">
                      <MediaField label="Picture" value={promo.imageUrl} onChange={(p) => setPromo({ ...promo, imageUrl: p })}
                        hint="Pick one from Files, or upload from this computer. It sits beside the text on a computer and above it on a phone, so tall photos look best." />
                    </div>
                  )}
                  <div><label className="ad-label">{promo.template === 'signup' ? 'Submit button' : 'Main button'}</label>
                    <input className={input} value={promo.primaryLabel} onChange={(e) => setPromo({ ...promo, primaryLabel: e.target.value })} /></div>
                  {promo.template !== 'signup' && (
                    <div><label className="ad-label">Main button link</label>
                      <input className={input} value={promo.primaryHref} placeholder="/contact" onChange={(e) => setPromo({ ...promo, primaryHref: e.target.value })} /></div>
                  )}
                  {promo.template !== 'signup' && (
                    <>
                      <div><label className="ad-label">Second button (optional)</label>
                        <input className={input} value={promo.secondaryLabel} onChange={(e) => setPromo({ ...promo, secondaryLabel: e.target.value })} /></div>
                      <div><label className="ad-label">Second button link</label>
                        <input className={input} value={promo.secondaryHref} onChange={(e) => setPromo({ ...promo, secondaryHref: e.target.value })} /></div>
                    </>
                  )}
                  <div><label className="ad-label">Show after (seconds)</label>
                    <input type="number" min={0} className={input} value={promo.delaySeconds}
                      onChange={(e) => setPromo({ ...promo, delaySeconds: Number(e.target.value) })} /></div>
                  <div><label className="ad-label">How often</label>
                    <select className={input} value={promo.frequency} onChange={(e) => setPromo({ ...promo, frequency: e.target.value as Promo['frequency'] })}>
                      <option value="once-per-session">Once per visit (recommended)</option>
                      <option value="every-visit">Every page load</option>
                    </select></div>
                </div>
                {promo.template === 'signup' && <p className="ad-hint">Sign-ups land in Leads automatically, tagged “promo-banner”. Phone is optional.</p>}
              </div>
            </div>

            <aside className="ad-split-preview">
              <div className="ad-prev-head"><span><Eye size={14} /> Live preview</span></div>
              <PromoPreview p={promo} />
              <p className="ad-prev-note">Already dismissed it on the live site? It shows once per visit, so open the site in a private window to see it again.</p>
            </aside>
          </div>
        </section>
      )}

      <SaveBar dirty={dirty} busy={busy} onSave={saveAll} onDiscard={discard}
        note={annDirty && promoDirty ? 'Both the top bar and the pop-up have changes.' : annDirty ? 'The top bar has changes.' : 'The pop-up has changes.'} />
    </div>
  )
}
