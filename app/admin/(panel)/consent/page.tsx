'use client'

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import PageHeader from '@/components/admin/PageHeader'
import SaveBar from '@/components/admin/SaveBar'
import { HistoryButton } from '@/components/admin/HistoryDrawer'
import { Toggle } from '@/components/admin/ui'
import { loadSetting, saveSetting } from '@/lib/admin/client'
import { PROVINCES } from '@/lib/locations'
import { toRegionCode } from '@/lib/geo-codes'
import { cleanConsentCfg, CONSENT_DEFAULTS, DO_NOT_SELL, signalRules, SIGNALS, type BannerButton, type BannerText, type ConsentCfg, type Signal, type SignalRule } from '@/lib/consent-settings'
import type { ConsentRow } from '@/lib/consent-stats'

const TABS = [['answers', 'Answers'], ['banner', 'Banner'], ['rules', 'Google & privacy']] as const
const PLACES = [['global', 'Most places'], ['california', 'California'], ['quebec', 'Quebec'], ['gdpr', 'EU & UK']] as const
const RULE_NAMES: Record<string, string> = Object.fromEntries(PLACES)
const BUTTONS: Record<BannerButton, string> = { accept: 'Accept', reject: 'Reject', choose: 'Settings' }
const COPY: [keyof BannerText, string][] = [
  ['lead', 'First sentence'], ['optIn', 'Second sentence where you must ask first (Quebec, EU, UK)'], ['optOut', 'Second sentence everywhere else'],
  ['accept', 'Accept button'], ['reject', 'Reject button'], ['choose', 'Settings link'], ['save', 'Save button in the settings'],
]
const SIGNAL_TEXT: Record<Signal, [string, string]> = {
  analytics_storage: ['Analytics', 'Lets Google Analytics count visits'],
  ad_storage: ['Ads', 'Lets Google Ads save which ad was clicked'],
  ad_user_data: ['Ad user data', 'Sends visitor data to Google for ads'],
  ad_personalization: ['Personalised ads', 'Lets Google show your ads to past visitors'],
  personalization_storage: ['Personalisation', 'Saves preferences, such as recommendations'],
  functionality_storage: ['Site functions', 'Saves things like language'],
  security_storage: ['Security', 'Prevents fraud and protects sign-in'],
}
const RULE_TEXT: Record<SignalRule, string> = { analytics: 'When analytics is allowed', marketing: 'When marketing is allowed', always: 'Always on', never: 'Always off' }
const RELOAD: [ConsentCfg['reload'], string, string][] = [
  ['withdraw', 'Only when someone takes a yes back', 'Recommended. A tracker that is running can only be stopped by reloading.'],
  ['always', 'After every change', 'The strictest. Visitors see the page load again when they first accept or refuse, if that changes anything.'],
  ['never', 'Never', 'Smoothest, but a tracker that is running keeps going until the next page load.'],
]

const countries = new Intl.DisplayNames(['en'], { type: 'region' })
const areas: Record<string, string> = Object.fromEntries((['Canada', 'United States'] as const).flatMap((c) => PROVINCES[c].map((p) => [`${c === 'Canada' ? 'CA' : 'US'}-${toRegionCode(c, p)}`, p])))
const placeName = (r: ConsentRow) => {
  let country = 'Unknown'
  try { if (r.country) country = countries.of(r.country) ?? r.country } catch { country = r.country }
  return r.area ? `${areas[`${r.country}-${r.area}`] ?? r.area}, ${country}` : country
}
const pct = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)}%` : '–')

function Answers() {
  const [days, setDays] = useState(30)
  const [rows, setRows] = useState<ConsentRow[] | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    let on = true
    fetch(`/api/admin/consent?days=${days}`, { cache: 'no-store' }).then(async (r) => { if (!r.ok) throw 0; const d = await r.json(); if (on) { setRows(d.rows); setErr(false) } }).catch(() => on && setErr(true))
    return () => { on = false }
  }, [days])
  const all = useMemo(() => (rows ?? []).reduce((a, r) => {
    for (const k of ['shown', 'yes', 'some', 'no', 'later_no', 'later_some', 'gpc'] as const) a[k] += r[k]
    return a
  }, { shown: 0, yes: 0, some: 0, no: 0, later_no: 0, later_some: 0, gpc: 0 }), [rows])
  const answered = all.yes + all.some + all.no

  return (
    <>
      <div className="ad-chips" role="group" aria-label="Period">{[7, 30, 90, 365].map((d) => <button key={d} type="button" className={d === days ? 'on' : ''} aria-pressed={d === days} onClick={() => setDays(d)}>{d === 365 ? 'A year' : `${d} days`}</button>)}</div>
      {err ? <p className="ad-mut lead">The numbers could not be loaded. Refresh to try again.</p> : !rows ? <p className="ad-mut lead">Loading…</p> : rows.length === 0 ? (
        <div className="ad-empty" style={{ marginTop: 28 }}><b>No answers yet.</b><span>They show here as soon as visitors see the banner.</span></div>
      ) : (
        <>
          <div className="nums">
            <div><b>{pct(all.yes, answered)}</b><span>said yes</span></div>
            <div><b>{pct(all.no, answered)}</b><span>said no</span></div>
            <div><b>{pct(all.some, answered)}</b><span>chose some</span></div>
            <div><b>{pct(Math.max(0, all.shown - answered), all.shown)}</b><span>did not answer</span></div>
          </div>
          {answered > 0 && <div className="split" aria-hidden="true"><i style={{ flexGrow: all.yes, background: '#3E8E68' }} /><i style={{ flexGrow: all.some, background: '#D9A034' }} /><i style={{ flexGrow: all.no, background: '#D7262C' }} /></div>}
          <p className="ad-mut lead">{answered.toLocaleString('en')} {answered === 1 ? 'answer' : 'answers'} from {all.shown.toLocaleString('en')} banners shown.
            {all.later_no + all.later_some > 0 && ` ${all.later_no + all.later_some} later took back all or part of a yes.`}{all.gpc > 0 && ` ${all.gpc} arrived with the browser's opt-out signal on.`}</p>
          <div className="tbl">
            <table>
              <thead><tr><th>Place</th><th>Rules</th><th>Shown</th><th>Yes</th><th>Some</th><th>No</th><th>Opt-in</th><th>Opt-out</th></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const n = r.yes + r.some + r.no
                  return (
                    <tr key={`${r.country}-${r.area}-${r.rules}`}>
                      <td>{placeName(r)}</td><td>{RULE_NAMES[r.rules] ?? r.rules}</td><td>{r.shown}</td><td>{r.yes}</td><td>{r.some}</td><td>{r.no}</td>
                      <td>{pct(r.yes, n)}</td><td>{pct(r.no, n)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="ad-mut lead">Opt-in and opt-out are shares of the people who answered. Outside Quebec, the EU and the UK, cookies are on until someone says no, so silence there counts as allowed. Only totals are stored, never who answered.</p>
        </>
      )}
    </>
  )
}

function Preview({ cfg, lang, place }: { cfg: ConsentCfg; lang: 'en' | 'fr'; place: string }) {
  const t = cfg[lang]
  const ask = place === 'quebec' || place === 'gdpr'
  const b = {
    accept: <span key="a" className="b yes">{t.accept}</span>,
    reject: <span key="r" className="b">{place === 'california' ? DO_NOT_SELL : t.reject}</span>,
    choose: <span key="c" className="more">{t.choose}</span>,
  }
  return (
    <div className="pv">
      <div><span className="logo"><img src="/assets/marrelay-mark.png" alt="" />Marrelay</span><p><b>{t.lead}</b> {ask ? t.optIn : t.optOut} <u>{lang === 'fr' ? 'Politique sur les témoins' : 'Cookie Policy'}</u></p></div>
      <div className="row">{cfg.order.map((k) => b[k])}</div>
    </div>
  )
}

export default function ConsentAdmin() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('answers')
  const [cfg, setCfg] = useState<ConsentCfg | null>(null)
  const [saved, setSaved] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [lang, setLang] = useState<'en' | 'fr'>('en')
  const [place, setPlace] = useState<string>('global')
  const take = (v: unknown) => { const c = cleanConsentCfg(v); setCfg(c); setSaved(JSON.stringify(c)) }
  useEffect(() => { loadSetting('consent').then((v) => (v ? take(v) : setFailed(true))).catch(() => setFailed(true)) }, [])

  const dirty = !!cfg && JSON.stringify(cfg) !== saved
  async function save() {
    const c = cleanConsentCfg(cfg)
    setBusy(true)
    if (await saveSetting('consent', c)) { setCfg(c); setSaved(JSON.stringify(c)) }
    setBusy(false)
  }
  const swap = (i: number, by: number) => { const order = [...cfg!.order]; order.splice(i + by, 0, ...order.splice(i, 1)); setCfg({ ...cfg!, order }) }

  return (
    <div className="ad-page ad-ck">
      <PageHeader title="Cookie banner" description="What the banner says, what it switches on, and how people answer."
        actions={<HistoryButton settingKey="consent" onRestored={take} />} />
      <div className="ad-tabs">{TABS.map(([k, n]) => <button key={k} type="button" className={`ad-tab${tab === k ? ' active' : ''}`} aria-pressed={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>

      {tab === 'answers' ? <Answers /> : !cfg ? <p className="ad-mut lead">{failed ? 'The settings could not be loaded. Refresh to try again.' : 'Loading…'}</p> : tab === 'banner' ? (
        <>
          <div className="ad-chips" role="group" aria-label="Preview as">{PLACES.map(([k, n]) => <button key={k} type="button" className={place === k ? 'on' : ''} aria-pressed={place === k} onClick={() => { setPlace(k); if (k !== 'quebec') setLang('en') }}>{n}</button>)}</div>
          <Preview cfg={cfg} lang={lang} place={place} />

          <h2>Button order</h2>
          <div className="order">
            {cfg.order.map((b, i) => (
              <div key={b}>
                <button type="button" aria-label={`Move ${BUTTONS[b]} earlier`} disabled={i === 0} onClick={() => swap(i, -1)}><ArrowLeft size={15} /></button>
                <b>{BUTTONS[b]}</b>
                <button type="button" aria-label={`Move ${BUTTONS[b]} later`} disabled={i === 2} onClick={() => swap(i, 1)}><ArrowRight size={15} /></button>
              </div>
            ))}
          </div>

          <h2>Words</h2>
          <div className="ad-chips" role="group" aria-label="Language">
            <button type="button" className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
            <button type="button" className={lang === 'fr' ? 'on' : ''} aria-pressed={lang === 'fr'} onClick={() => { setLang('fr'); setPlace('quebec') }}>French, for Quebec</button>
          </div>
          <div className="words">
            {COPY.map(([k, label], i) => (
              <div key={k} className={i < 3 ? 'w' : ''}>
                <label className="ad-label" htmlFor={`k-${k}`}>{label}</label>
                <input id={`k-${k}`} className="ad-input" maxLength={i === 0 ? 200 : i < 3 ? 140 : i === 6 ? 32 : 24} value={cfg[lang][k]} placeholder={CONSENT_DEFAULTS[lang][k]} onChange={(e) => setCfg({ ...cfg, [lang]: { ...cfg[lang], [k]: e.target.value } })} />
              </div>
            ))}
          </div>
          <p className="ad-mut lead">In California the reject button always reads “{DO_NOT_SELL}”, because the law sets those words. Leave a field empty to get the standard text back.</p>
        </>
      ) : (
        <>
          <h2>Google Consent Mode</h2>
          <p className="ad-mut lead top">Which choice switches each Google signal on. Tag Manager and Google tags follow these.</p>
          <div className="maps">
            {SIGNALS.map((s) => (
              <div key={s}>
                <label htmlFor={`g-${s}`}><b>{SIGNAL_TEXT[s][0]}</b><small>{SIGNAL_TEXT[s][1]}</small><code>{s}</code></label>
                <select id={`g-${s}`} value={cfg.gcm[s]} onChange={(e) => setCfg({ ...cfg, gcm: { ...cfg.gcm, [s]: e.target.value as SignalRule } })}>
                  {signalRules(s).map((r) => <option key={r} value={r}>{RULE_TEXT[r]}</option>)}
                </select>
              </div>
            ))}
          </div>

          <h2>Global Privacy Control</h2>
          <div className="gpc">
            <Toggle checked={cfg.gpc} onChange={(gpc) => setCfg({ ...cfg, gpc })} ariaLabel="Respect the browser's opt-out signal" />
            <span><b>Respect the browser&apos;s opt-out signal</b><small>Marketing cookies stay off for people whose browser asks for it.</small></span>
          </div>
          {!cfg.gpc && <p className="ad-alert err" role="alert">Keep this on unless your lawyer agrees. California and several other states require many businesses to respect it, and your Cookie Policy says that you do.</p>}

          <h2>Reload the page after a change</h2>
          <div className="opts" role="radiogroup" aria-label="Reload the page after a change">
            {RELOAD.map(([k, t, d]) => <label key={k}><input type="radio" name="reload" checked={cfg.reload === k} onChange={() => setCfg({ ...cfg, reload: k })} /><span><b>{t}</b><small>{d}</small></span></label>)}
          </div>
        </>
      )}
      <SaveBar dirty={dirty} busy={busy} onSave={save} onDiscard={() => setCfg(JSON.parse(saved))} label="Save and publish" />
    </div>
  )
}
