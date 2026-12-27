import { getSessionUser } from '@/lib/admin/auth'
import { getSitePages } from '@/lib/site-pages'
import PhotoEditor from '@/components/admin/PhotoEditor'

/** Pages with photos of their own. Job and legal pages have none. */
export default async function PhotosPage({ searchParams }: { searchParams: { page?: string; spot?: string } }) {
  const [pages, user] = await Promise.all([getSitePages(), getSessionUser()])
  const list = pages.filter((p) => p.group !== 'Legal' && !p.path.startsWith('/careers/')).map(({ path, title, group }) => ({ path, title, group }))
  return <PhotoEditor pages={list} start={list.some((p) => p.path === searchParams.page) ? searchParams.page! : '/'} spot={searchParams.spot} canEdit={user?.role === 'admin' || user?.role === 'editor'} />
}
