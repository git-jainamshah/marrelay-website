'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
/* eslint-disable @next/next/no-img-element */
import { ChevronDown, LogOut, Globe, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import NotificationBell from './NotificationBell'
import { NAV_GROUPS, visibleGroups } from './nav'

export default function Sidebar({ userName, userEmail, role = 'admin' }: { userName: string; userEmail: string; role?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [rail, setRail] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [unfolded, setUnfolded] = useState<string[]>(['Overview'])
  // the narrow rail is a desktop choice; the phone drawer always shows words
  const collapsed = rail && !drawer
  const [isMac, setIsMac] = useState(true)

  useEffect(() => {
    setRail(localStorage.getItem('marrelay_admin_sidebar') === 'collapsed')
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform))
  }, [])

  function toggle() {
    if (drawer) { setDrawer(false); return }
    const next = !rail
    setRail(next)
    localStorage.setItem('marrelay_admin_sidebar', next ? 'collapsed' : 'open')
  }

  async function logout() {
    await fetch('/api/admin/auth/logout', { method: 'POST' })
    router.push('/admin/login')
    router.refresh()
  }

  const allHrefs = NAV_GROUPS.flatMap((gr) => gr.items.map((i) => i.href))
  const groups = visibleGroups(role)
  const isActive = (href: string) => href === '/admin'
    ? pathname === '/admin'
    : pathname === href ||
      (!!pathname?.startsWith(href + '/') &&
        !allHrefs.some((h) => h !== href && h.startsWith(href) && pathname?.startsWith(h)))
  const here = groups.find((g) => g.items.some((i) => isActive(i.href)))?.label

  // arriving somewhere closes the drawer and unfolds that part of the menu
  useEffect(() => {
    setDrawer(false)
    if (here) setUnfolded((u) => (u.includes(here) ? u : [...u, here]))
  }, [pathname, here])
  useEffect(() => {
    if (!drawer) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false) }
    window.addEventListener('keydown', k)
    document.documentElement.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.documentElement.style.overflow = '' }
  }, [drawer])
  const palette = () => { setDrawer(false); window.dispatchEvent(new Event('admin:palette')) }

  return (
    <>
    <div className="ad-top">
      <Link href="/admin"><img src="/assets/marrelay-mark.png" alt="" />Marrelay admin</Link>
      <button type="button" onClick={palette} aria-label="Search the admin"><Search size={20} /></button>
      <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer}><Menu size={22} /></button>
    </div>
    {drawer && <button type="button" className="ad-side-scrim" onClick={() => setDrawer(false)} aria-label="Close menu" />}
    <aside className={`ad-side ${collapsed ? 'collapsed' : ''}${drawer ? ' open' : ''}`}>
      <div className="ad-side-head">
        <img src="/assets/marrelay-mark.png" alt="Marrelay" />
        {!collapsed && (
          <div className="ad-side-title" style={{ flex: 1 }}>
            <b>Marrelay admin</b>
            <small title={userEmail}>{userName}</small>
          </div>
        )}
        <button onClick={toggle} className="ad-collapse-btn" style={{ width: 'auto', padding: 6 }}
          title={drawer ? 'Close menu' : collapsed ? 'Expand menu' : 'Collapse menu'} aria-label={drawer ? 'Close menu' : collapsed ? 'Expand menu' : 'Collapse menu'}>
          {drawer ? <X size={20} /> : collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      <div className="ad-side-search">
        <button type="button" className="ad-search-trigger" onClick={palette}
          title="Search pages and actions">
          <Search size={15} />
          {!collapsed && <><span>Find anything…</span><kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd></>}
        </button>
      </div>

      <nav className="ad-nav">
        <NotificationBell collapsed={collapsed} />
        {groups.map((g) => {
          const open = collapsed || unfolded.includes(g.label)
          return (
            <div key={g.label} className="ad-nav-group">
              {!collapsed && (
                <button type="button" className="ad-nav-group-label" aria-expanded={open}
                  onClick={() => setUnfolded((u) => (u.includes(g.label) ? u.filter((x) => x !== g.label) : [...u, g.label]))}>
                  {g.label}<ChevronDown />
                </button>
              )}
              {open && (
                <div>
                  {g.items.filter((i) => i.href !== '/admin/account').map(({ href, label, icon: Icon }) => (
                    <Link key={href} href={href} title={collapsed ? label : undefined} aria-label={collapsed ? label : undefined}
                      aria-current={isActive(href) ? 'page' : undefined} className={`ad-nav-item ${isActive(href) ? 'active' : ''}`}>
                      <Icon />
                      {!collapsed && label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      <div className="ad-side-foot">
        <Link href="/admin/account" className={`ad-nav-item${pathname === '/admin/account' ? ' active' : ''}`} title="My account">
          <span className="ad-avatar" aria-hidden="true">{(userName || '?').trim().charAt(0).toUpperCase()}</span>
          {!collapsed && 'My account'}
        </Link>
        <a href="/" target="_blank" className="ad-nav-item" title="View site">
          <Globe />
          {!collapsed && 'View site'}
        </a>
        <button onClick={logout} className="ad-nav-item" style={{ border: 0, background: 'transparent', cursor: 'pointer' }} title="Sign out">
          <LogOut />
          {!collapsed && 'Sign out'}
        </button>
      </div>
    </aside>
    </>
  )
}
