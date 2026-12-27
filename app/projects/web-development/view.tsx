'use client'

import type { SlotValues } from '@/lib/media-slots-server'
import CaseStudyPage, { CaseStudyData } from '@/components/case-studies/CaseStudyPage'
import WebBeforeAfter from '@/components/case-studies/WebBeforeAfter'

const data: CaseStudyData = {
  slug: 'web-development',
  accentClass: 'accent-web',
  contactQuery: 'web',
  category: 'Web Development',
  h1: <>A website that sells, not just sits there</>,
  short: 'A slow, hard-to-edit site, rebuilt into a fast one the team runs themselves.',
  summary: 'A good-looking site that loads slowly, needs a developer for every edit, and quietly loses leads.',
  challenge: [
    'Picture the setup we often hear about: a site built on a page builder that has grown into a tangle. Every edit needs a developer, pages take four to five seconds to load, and mobile visitors leave before the hero even renders.',
    'Leads come through a single contact form with no tracking, so no one can tell which pages or campaigns actually drive revenue. If this were the brief, our goal would be a site that is fast, measurable, and easy to update without touching code.',
  ],
  interactiveTitle: 'See the before and after.',
  approach: [
    { title: 'Audit & map', text: 'We would audit speed, SEO, and the current funnel, then map the pages and journeys that matter to revenue.', time: 'Week 1' },
    { title: 'Design the system', text: 'A reusable design system, not one-off pages, so the site stays consistent and cheap to extend later.', time: 'Week 1-2' },
    { title: 'Build & instrument', text: 'Hand-coded on a modern stack, with analytics and conversion tracking wired in from day one.', time: 'Week 2-3' },
    { title: 'Launch & hand over', text: 'We would ship, load-test, and hand you a CMS plus a short walkthrough so your team can edit confidently.', time: 'Week 4' },
  ],
  build: [
    { title: 'Conversion-first pages', text: 'Pages structured around one clear action, with copy and layout designed to move visitors to enquire.' },
    { title: 'Editable CMS', text: 'A clean content model so your team updates copy, images, and pages without a developer or fear of breaking layout.' },
    { title: 'Speed & SEO baseline', text: 'Image optimisation, clean markup, structured data, and Core Web Vitals in good shape from launch.' },
    { title: 'Analytics & tracking', text: 'GA4, event tracking, and a lead pipeline so enquiries are attributed to the page and campaign that earned them.' },
    { title: 'Scalable foundation', text: 'A component library and hosting that scale, so new pages and growth do not mean a rebuild.' },
    { title: 'Accessibility', text: 'WCAG-minded contrast, keyboard navigation, and semantic structure so the site works for everyone.' },
  ],
  outcomeText:
    'In a scenario like this, we would be aiming for pages that load quickly, rank for the terms that matter, and let the team ship campaigns in hours instead of weeks, with every enquiry tracked end to end. These are goals to work toward, not guarantees.',
  outcomeMetrics: [
    { v: '≈1.8', sup: 's', k: 'Load-time target' },
    { v: 'More', k: 'Qualified enquiries' },
    { v: 'Easier', k: 'For your team to run' },
  ],
  seoName: 'Web Development Case Study - A Faster, Measurable Site (Illustrative)',
  seoDescription: 'An illustrative example of how Marrelay would rebuild a slow, hard-to-edit website into a fast, measurable, conversion-focused site a team can run themselves.',
}

export default function WebDevelopmentPageView({ slots }: { slots: SlotValues }) {
  return <CaseStudyPage data={{ ...data, interactive: <WebBeforeAfter /> }} slots={slots} />
}
