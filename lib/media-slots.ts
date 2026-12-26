/**
 * MEDIA SLOTS - the single source of truth for every media spot on the site.
 *
 * A slot is a named place on a page (hero video, banner, card image...).
 * Its VALUE is just a file path. The admin panel re-points slots to any file
 * in Storage by writing the mapping to the database (settings key
 * "media_slots") - no file copying, so it works on serverless too. The same
 * file can serve any number of slots.
 *
 * Site pages resolve values server-side via getSlot()/getSlots() with the
 * default below as fallback, so the site never breaks without a database.
 */

export type SlotDef = {
  key: string
  page: string        // human page name for the admin panel
  pageUrl: string
  section: string     // human section name within the page
  kind: 'photo' | 'video'
  defaultPath: string
}

export const SLOT_DEFS: SlotDef[] = [
  // ---- Home ----
  { key: 'home-proof-image', page: 'Home page', pageUrl: '/', section: 'Why work with us - photo', kind: 'photo', defaultPath: '/assets/office-dark-hero.png' },
  { key: 'home-minicta-image', page: 'Home page', pageUrl: '/', section: 'Lead form section - photo', kind: 'photo', defaultPath: '/assets/contact-us-form.jpg' },
  { key: 'home-hero-photo', page: 'Home page', pageUrl: '/', section: 'Hero photo', kind: 'photo', defaultPath: '/assets/scenes/stairs-sunset.jpg' },
  { key: 'home-intro-photo', page: 'Home page', pageUrl: '/', section: 'Statement photo', kind: 'photo', defaultPath: '/assets/scenes/pink-wall-curve.jpg' },
  { key: 'home-sprint-photo', page: 'Home page', pageUrl: '/', section: 'Launch Sprint background photo', kind: 'photo', defaultPath: '/assets/scenes/white-forms-blue.jpg' },
  { key: 'home-journal-photo', page: 'Home page', pageUrl: '/', section: 'Journal - featured article photo', kind: 'photo', defaultPath: '/assets/scenes/white-alley.jpg' },
  // ---- Campaign landing pages ----
  { key: 'lp-launch-hero', page: 'Landing: 30% offer', pageUrl: '/lp/launch', section: 'Hero background photo', kind: 'photo', defaultPath: '/assets/lp/photo-3.jpg' },
  // ---- Service pages (hero background; also used by the home services showcase) ----
  { key: 'service-web-hero', page: 'Service: Web Development', pageUrl: '/services/web-development', section: 'Studio loop video (plays behind the Launch Sprint band)', kind: 'video', defaultPath: '/assets/web-dev-bg.mp4' },
  { key: 'service-data-hero', page: 'Service: Data & Analytics', pageUrl: '/services/data-analytics', section: 'Studio loop video (plays behind the Launch Sprint band)', kind: 'video', defaultPath: '/assets/analytics-bg.mp4' },
  { key: 'service-eng-hero', page: 'Service: Engineering & CAD', pageUrl: '/services/engineering', section: 'Studio loop video (plays behind the Launch Sprint band)', kind: 'video', defaultPath: '/assets/engineering-drawings-bg.mp4' },
  { key: 'service-web-photo', page: 'Service: Web Development', pageUrl: '/services/web-development', section: 'Hero photo', kind: 'photo', defaultPath: '/assets/scenes/desk-window.jpg' },
  { key: 'service-data-photo', page: 'Service: Data & Analytics', pageUrl: '/services/data-analytics', section: 'Hero photo', kind: 'photo', defaultPath: '/assets/scenes/sand-dusk.jpg' },
  { key: 'service-seo-photo', page: 'Service: SEO & Ads', pageUrl: '/services/seo-ads', section: 'Hero photo', kind: 'photo', defaultPath: '/assets/scenes/road-fields.jpg' },
  { key: 'service-social-photo', page: 'Service: Social', pageUrl: '/services/social', section: 'Hero photo', kind: 'photo', defaultPath: '/assets/scenes/friends-pink-sky.jpg' },
  { key: 'service-eng-photo', page: 'Service: Engineering & CAD', pageUrl: '/services/engineering', section: 'Hero photo', kind: 'photo', defaultPath: '/assets/scenes/drafting-hands.jpg' },
  { key: 'service-web-detail', page: 'Service: Web Development', pageUrl: '/services/web-development', section: 'Second photo', kind: 'photo', defaultPath: '/assets/scenes/arch-green-door.jpg' },
  { key: 'service-data-detail', page: 'Service: Data & Analytics', pageUrl: '/services/data-analytics', section: 'Second photo', kind: 'photo', defaultPath: '/assets/scenes/sea-horizon.jpg' },
  { key: 'service-seo-detail', page: 'Service: SEO & Ads', pageUrl: '/services/seo-ads', section: 'Second photo', kind: 'photo', defaultPath: '/assets/scenes/house-field.jpg' },
  { key: 'service-social-detail', page: 'Service: Social', pageUrl: '/services/social', section: 'Second photo', kind: 'photo', defaultPath: '/assets/scenes/phone-shadow.jpg' },
  { key: 'service-eng-detail', page: 'Service: Engineering & CAD', pageUrl: '/services/engineering', section: 'Second photo', kind: 'photo', defaultPath: '/assets/scenes/spiral-blue.jpg' },
  { key: 'case-web-photo', page: 'Case study cards', pageUrl: '/case-studies', section: 'Web Development card (home and case studies)', kind: 'photo', defaultPath: '/assets/scenes/white-teal-sky.jpg' },
  { key: 'case-data-photo', page: 'Case study cards', pageUrl: '/case-studies', section: 'Data & Analytics card (home and case studies)', kind: 'photo', defaultPath: '/assets/scenes/patchwork-fields.jpg' },
  { key: 'case-eng-photo', page: 'Case study cards', pageUrl: '/case-studies', section: 'Engineering & CAD card (home and case studies)', kind: 'photo', defaultPath: '/assets/scenes/stairs-white.jpg' },
  // ---- About ----
  { key: 'about-hero-photo', page: 'About page', pageUrl: '/about', section: 'Hero photo', kind: 'photo', defaultPath: '/assets/scenes/house-russet.jpg' },
  { key: 'about-talk-photo', page: 'About page', pageUrl: '/about', section: 'Promise 1: you talk to the people doing the work', kind: 'photo', defaultPath: '/assets/scenes/chairs-sea.jpg' },
  { key: 'about-yours-photo', page: 'About page', pageUrl: '/about', section: 'Promise 2: everything is yours', kind: 'photo', defaultPath: '/assets/scenes/keys-door.jpg' },
  { key: 'about-small-photo', page: 'About page', pageUrl: '/about', section: 'Promise 3: we stay small', kind: 'photo', defaultPath: '/assets/scenes/boat-still.jpg' },
  // ---- Contact ----
  { key: 'contact-form-image', page: 'Contact page', pageUrl: '/contact', section: 'Form side photo', kind: 'photo', defaultPath: '/assets/contact-us-form.jpg' },
  { key: 'contact-sky-video', page: 'Contact page', pageUrl: '/contact', section: 'Moving sky behind the headline', kind: 'video', defaultPath: '/assets/scenes/clouds-pink.mp4' },
  { key: 'contact-sky-photo', page: 'Contact page', pageUrl: '/contact', section: 'Still shown before the sky plays', kind: 'photo', defaultPath: '/assets/scenes/clouds-pink.jpg' },
  // ---- Pricing ----
  { key: 'pricing-photo', page: 'Pricing page', pageUrl: '/pricing', section: 'Any project - photo', kind: 'photo', defaultPath: '/assets/scenes/white-wall-sky.jpg' },
  // ---- Services overview ----
  { key: 'services-banner', page: 'Services overview page', pageUrl: '/services', section: 'Top banner', kind: 'photo', defaultPath: '/assets/business-services-banner-bg.jpg' },
  // ---- Blog ----
  { key: 'blogs-banner', page: 'Blog page', pageUrl: '/blogs', section: 'Top banner', kind: 'photo', defaultPath: '/assets/blogs-banner-bg.jpg' },
  { key: 'blog-card-1', page: 'Blog page', pageUrl: '/blogs', section: 'Blog card 1 image', kind: 'photo', defaultPath: '/assets/blog-1.jpg' },
  { key: 'blog-card-2', page: 'Blog page', pageUrl: '/blogs', section: 'Blog card 2 image', kind: 'photo', defaultPath: '/assets/blog-2.jpg' },
  { key: 'blog-card-3', page: 'Blog page', pageUrl: '/blogs', section: 'Blog card 3 image', kind: 'photo', defaultPath: '/assets/blog-3.jpg' },
  // ---- Case studies ----
  { key: 'case-studies-banner', page: 'Case Studies page', pageUrl: '/case-studies', section: 'Top banner image', kind: 'photo', defaultPath: '/assets/sample-project-bg.jpg' },
  // ---- Project pages ----
  { key: 'project-web-video', page: 'Project: Web Development', pageUrl: '/projects/web-development', section: 'Top banner video', kind: 'video', defaultPath: '/assets/web-dev-bg.mp4' },
  { key: 'project-analytics-video', page: 'Project: Analytics & Tagging', pageUrl: '/projects/analytics-tagging', section: 'Top banner video', kind: 'video', defaultPath: '/assets/analytics-bg.mp4' },
  { key: 'project-eng-video', page: 'Project: Engineering Drawings', pageUrl: '/projects/engineering-drawings', section: 'Top banner video', kind: 'video', defaultPath: '/assets/engineering-drawings-bg.mp4' },
]
