import Link from 'next/link'
import ViewItemList from '@/analytics/ViewItemList'

/** GA4 item_list_name for the homepage services list. */
const LIST_NAME = 'Home services'

export type ServiceRow = { key: string; full: string; intro: string; url: string; price: string; unit: string }

/** The five disciplines as one quiet list. Prices come from the admin. */
export default function ServicesList({ items }: { items: ServiceRow[] }) {
  return (
    <>
      <ViewItemList listName={LIST_NAME} />
      <div className="v-svcs" data-list-name={LIST_NAME}>
        {items.map((s) => (
          <Link key={s.key} href={s.url} data-service-key={s.key} data-reveal>
            <span className="nm">{s.full}</span>
            <span className="ds">{s.intro}</span>
            <span className="pr">{s.price && <>From {s.price}{s.unit && ` ${s.unit}`}</>}</span>
            <span className="ar" aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </>
  )
}
