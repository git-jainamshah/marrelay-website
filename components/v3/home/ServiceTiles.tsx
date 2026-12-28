/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import ViewItemList from '@/analytics/ViewItemList'
import { rimg } from '@/lib/img'

export type ServiceTile = { key: string; full: string; hook: string; url: string; price: string; unit: string; image: string; slot: string }

/**
 * The five services as photographs: name, price, tap. On desktop the tile
 * under the pointer widens, and a hover or a tap prints the photograph as
 * newspaper halftone ("newsprint" in v3-home.css). Prices come from the admin.
 */
export default function ServiceTiles({ items, listName }: { items: ServiceTile[]; listName: string }) {
  return (
    <>
      <ViewItemList listName={listName} />
      <div className="v-tiles" data-list-name={listName} data-reveal>
        {items.map((s) => (
          <Link key={s.key} href={s.url} data-service-key={s.key}>
            <span className="ph"><span className="ink"><img {...rimg(s.image, '(max-width: 760px) 100vw, 45vw')} data-slot={s.slot} alt="" loading="lazy" decoding="async" /></span></span>
            <span className="tx">
              <span className="nm">{s.full}</span>
              <span className="hk">{s.hook}</span>
              {s.price && <span className="pr">From {s.price}{s.unit && ` ${s.unit}`}</span>}
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}
