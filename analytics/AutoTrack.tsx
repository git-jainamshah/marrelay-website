'use client'

/**
 * =====================================================================
 * MARRELAY ANALYTICS - AUTOTRACK
 * =====================================================================
 * Mounts once (in LayoutWrapper) and drives the "ambient" events:
 *   - page_view          on every SPA route change (+ first load)
 *   - scroll_depth       25 / 50 / 75 / 90 % (once each per page)
 *   - engaged_visit      once per visit: 10s with the page in view, or a 2nd page
 *   - navigation_click / cta_click / outbound_click / link_click / social_click
 *   - contact_click (email, phone) / select_item / job_apply / menu_open
 * Click tracking is delegated (one listener) and classifies elements by
 * data-dl-* attributes first, then sensible DOM heuristics.
 * =====================================================================
 */

import { useEffect, useRef } from 'react'
import { local } from './storage'
import { getTrafficData } from './traffic-identification'
import { usePathname } from 'next/navigation'
import {
  trackPageView, trackScrollDepth, trackEngagedVisit,
  trackNav, trackCta, trackLinkClick, trackSocial, trackMenuOpen, trackSelectItem, trackContact, trackJobApply,
} from './events'

const SCROLL_MARKS = [25, 50, 75, 90]

const VIEWS = 'mk_session_views'
const ENGAGED = 'mk_session_engaged'
/** Kept with the visit, so a full page load or a second tab does not start again. */
const engagedOnce = (reason: string, ms?: number) => {
  if (local.getItem(ENGAGED)) return
  local.setItem(ENGAGED, '1')
  trackEngagedVisit(reason, ms)
}

export default function AutoTrack() {
  const pathname = usePathname()
  const scrollHit = useRef<Set<number>>(new Set())

  /* ---- page_view on every route change ---- */
  useEffect(() => {
    scrollHit.current = new Set()
    // let the title settle after navigation
    const t = setTimeout(() => {
      getTrafficData() // starts a new visit first if the last one has run out
      const n = (Number(local.getItem(VIEWS)) || 0) + 1
      local.setItem(VIEWS, String(n))
      trackPageView({ page_view_number: n })
      if (n >= 2) engagedOnce('multi_page')
    }, 30)
    return () => clearTimeout(t)
  }, [pathname])

  /* ---- engaged after 10s with the page actually in view ---- */
  useEffect(() => {
    let s = 0
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible' || ++s < 10) return
      clearInterval(t)
      engagedOnce('time_10s', 10000)
    }, 1000)
    return () => clearInterval(t)
  }, [])

  /* ---- scroll depth ---- */
  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const doc = document.documentElement
        const scrollable = doc.scrollHeight - window.innerHeight
        const pct = scrollable > 0 ? Math.round((window.scrollY / scrollable) * 100) : 100
        for (const m of SCROLL_MARKS) {
          if (pct >= m && !scrollHit.current.has(m)) {
            scrollHit.current.add(m)
            trackScrollDepth(m)
          }
        }
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* ---- delegated click tracking ---- */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target || !target.closest) return

      // A service card inside a tracked list is a GA4 select_item, alongside the click itself.
      const picked = target.closest('[data-service-key]') as HTMLElement | null
      const list = picked?.closest('[data-list-name]')
      if (picked && list) trackSelectItem(picked.getAttribute('data-service-key') || '', list.getAttribute('data-list-name') || 'Services')

      // explicit opt-in via data attributes wins
      const tagged = target.closest('[data-dl-event]') as HTMLElement | null
      if (tagged) {
        const d = tagged.dataset
        if (d.dlEvent === 'social_click') { trackSocial(d.dlPlatform || label(tagged)); return }
        if (d.dlEvent === 'menu_open') { trackMenuOpen(d.dlMenu || label(tagged)); return }
        if (d.dlEvent === 'job_apply') { trackJobApply({ id: d.dlJob || '', title: d.dlTitle, method: d.dlMethod }); return }
        if (d.dlEvent === 'cta_click') {
          trackCta({ text: label(tagged), destination: hrefOf(tagged), location: d.dlLocation || region(tagged), type: tagged.tagName === 'A' ? 'link' : 'button' })
          return
        }
      }

      const a = target.closest('a[href]') as HTMLAnchorElement | null
      if (a) {
        const href = a.getAttribute('href') || ''
        const scheme = href.match(/^(mailto|tel):/i)?.[1].toLowerCase()
        if (scheme) { trackContact(scheme === 'tel' ? 'phone' : 'email', region(a)); return }
        if (/^[a-z]+:/i.test(href) && !/^https?:/i.test(href)) return
        const at = region(a)
        // our own buttons first: "Book a free call" in the header is a call to action, not navigation
        if (a.classList.contains('btn')) { trackCta({ text: label(a), destination: href, location: at, type: 'link' }); return }
        if (href.startsWith('#')) return
        const outbound = isOutbound(href)
        const platform = outbound && (at === 'header' || at === 'footer') ? platformFromHref(href) : ''
        if (platform) { trackSocial(platform); return }
        if (at === 'header' || at === 'footer') { trackNav({ label: label(a), url: href, group: navGroup(a), location: at }); return }
        trackLinkClick({ url: href, text: label(a), domain: domainOf(href), outbound })
        return
      }

      // a form's own send button is not a call to action: the form events cover it
      const btn = target.closest('button') as HTMLButtonElement | null
      if (btn?.classList.contains('btn') && !(btn.type === 'submit' && btn.form)) {
        trackCta({ text: label(btn), destination: '', location: region(btn), type: 'button' })
      }
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return null
}

/* ---------------- helpers ---------------- */
function label(el: HTMLElement) {
  // what a person reads: without arrows and other marks hidden from screen readers
  const c = el.cloneNode(true) as HTMLElement
  c.querySelectorAll('[aria-hidden="true"]').forEach((x) => x.remove())
  return (el.getAttribute('aria-label') || c.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 100)
}
function hrefOf(el: HTMLElement) {
  const a = el.closest('a[href]') as HTMLAnchorElement | null
  return a ? a.getAttribute('href') || '' : ''
}
function region(el: HTMLElement) {
  if (el.closest('.v-hdr')) return 'header'
  if (el.closest('footer')) return 'footer'
  if (el.closest('.svc-hero, .cs-hero-grid, .v-hero, .lp-hero, .v-phero')) return 'hero'
  if (el.closest('form')) return 'form'
  return 'body'
}
/** Which menu, or which footer column, a link was in. */
function navGroup(el: HTMLElement) {
  const menu = el.closest('.nav-drop')?.querySelector('.nav-drop-btn')?.textContent?.trim()
  return menu || el.closest('.v-foot-cols > div')?.querySelector('.v-label')?.textContent?.trim() || ''
}
function domainOf(href: string) {
  try { return new URL(href, window.location.href).hostname } catch { return '' }
}
function isOutbound(href: string) {
  try { return new URL(href, window.location.href).hostname !== window.location.hostname } catch { return false }
}
function platformFromHref(href: string) {
  const h = domainOf(href)
  return h === 'x.com' ? 'x' : h.match(/(?:^|\.)(facebook|instagram|linkedin|twitter|tiktok|youtube|pinterest)\.com$/)?.[1] || ''
}
