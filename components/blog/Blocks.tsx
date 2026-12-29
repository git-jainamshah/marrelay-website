import type { Block } from '@/lib/blog'
import { plainText } from '@/lib/blog/richtext'
import CodeBlock from './CodeBlock'
import { richText } from './RichText'
import { BrandRow } from './Brands'
import { rimg } from '@/lib/img'
import Platforms from './Platforms'
import { ConsentFlow, CwvMeters, CadFormats, RedirectMap, RedesignRecovery, PlatformTradeoff, OaiMeasureFlow, CpmVsCpc, FiveYearCost, GatewayRoute, GatewayConsent } from './Figures'

/** Renders one authored content block. Server component: no client JS needed. */
export function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'h2':
      return <h2 id={b.id} className="bp-h2">{richText(b.text)}</h2>
    case 'h3':
      return <h3 className="bp-h3">{richText(b.text)}</h3>
    case 'lead':
      return <p className="bp-lead">{richText(b.text)}</p>
    case 'p':
      return <p className="bp-p">{richText(b.text)}</p>
    case 'ul':
      return <ul className="bp-ul">{b.items.map((i, n) => <li key={n}>{richText(i)}</li>)}</ul>
    case 'ol':
      return <ol className="bp-ol">{b.items.map((i, n) => <li key={n}>{richText(i)}</li>)}</ol>
    case 'steps':
      return (
        <ol className="bp-steps">
          {b.items.map((s, n) => (
            <li key={n}>
              <span className="bp-step-n">{n + 1}</span>
              <div>
                <b>{richText(s.title)}</b>
                <span>{richText(s.body)}</span>
              </div>
            </li>
          ))}
        </ol>
      )
    case 'code':
      return <CodeBlock code={b.code} lang={b.lang} caption={b.caption} />
    case 'callout':
      return (
        <aside className={`bp-callout ${b.kind}`}>
          {b.title && <b>{richText(b.title)}</b>}
          <span>{richText(b.text)}</span>
        </aside>
      )
    case 'quote':
      return <blockquote className="bp-quote">{richText(b.text)}</blockquote>
    case 'table':
      return (
        <figure className="bp-tablewrap">
          <table className="bp-table">
            <thead><tr>{b.head.map((h, n) => <th key={n}>{richText(h)}</th>)}</tr></thead>
            <tbody>
              {b.rows.map((r, n) => (
                <tr key={n}>{r.map((c, m) => <td key={m} data-l={m ? plainText(b.head[m] ?? '') : undefined}>{richText(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
          {b.caption && <figcaption>{richText(b.caption)}</figcaption>}
        </figure>
      )
    case 'figure':
      return (
        <figure className="bp-figure">
          {b.kind === 'consent-flow' && <ConsentFlow />}
          {b.kind === 'cwv-meters' && <CwvMeters />}
          {b.kind === 'cad-formats' && <CadFormats />}
          {b.kind === 'redirect-map' && <RedirectMap />}
          {b.kind === 'redesign-recovery' && <RedesignRecovery />}
          {b.kind === 'platform-tradeoff' && <PlatformTradeoff />}
          {b.kind === 'oai-measure-flow' && <OaiMeasureFlow />}
          {b.kind === 'cpm-vs-cpc' && <CpmVsCpc />}
          {b.kind === 'five-year-cost' && <FiveYearCost />}
          {b.kind === 'gateway-route' && <GatewayRoute />}
          {b.kind === 'gateway-consent' && <GatewayConsent />}
          <figcaption>{richText(b.caption)}</figcaption>
        </figure>
      )
    case 'shot':
      return (
        <figure className="bp-figure bp-shot">
          <picture>
            {b.small && <source media="(max-width: 700px)" srcSet={rimg(b.small, '100vw', 85).srcSet} sizes="100vw" />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...rimg(b.src, '(max-width: 900px) 100vw, 760px', 85)} width={b.w} height={b.h} alt={b.alt} loading="lazy" decoding="async" />
          </picture>
          <figcaption>{richText(b.caption)}</figcaption>
        </figure>
      )
    case 'platforms':
      return (
        <Platforms
          label={b.label}
          names={b.items.map((i) => i.name)}
          panels={b.items.map((i) => (
            <div key={i.name}>
              <h3>{i.name}</h3>
              <p className="need"><b>You need</b> {richText(i.need)}</p>
              <ol>{i.steps.map((s, n) => <li key={n}>{richText(s)}</li>)}</ol>
              <p className="note">{richText(i.note)}</p>
              <a href={i.guide.url} target="_blank" rel="noopener noreferrer">{i.guide.label}</a>
            </div>
          ))}
        />
      )
    case 'faq':
      return (
        <div className="bp-faq">
          {b.items.map((f, n) => (
            <details key={n}>
              <summary><span>{richText(f.q)}</span></summary>
              <p>{richText(f.a)}</p>
            </details>
          ))}
        </div>
      )
    case 'sources':
      return (
        <aside className="bp-sources">
          <div className="bp-sources-title">{b.title ?? 'Reference'}</div>
          <ul>
            {b.items.map((s, n) => (
              <li key={n}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
                {s.note && <span className="bp-sources-note">{richText(s.note)}</span>}
              </li>
            ))}
          </ul>
        </aside>
      )
    case 'brands':
      return <BrandRow items={b.items} />
    case 'divider':
      return <hr className="bp-hr" />
    default:
      return null
  }
}
