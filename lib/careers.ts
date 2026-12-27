/**
 * What a job looks like, and how it is written out. The jobs themselves live in the database and are
 * managed in Admin > Job postings (lib/careers-store.ts reads them).
 *
 * The roles in this file are test roles. They fill the page on local, preview, dev and QA until the
 * first real job is added, and never show on the live site.
 * Safe to import from client components.
 */

export const CAREERS_EMAIL = 'hello@marrelay.com'
export const FIELDS = ['Web development', 'Data & analytics', 'SEO & paid ads', 'Social', 'Engineering & CAD'] as const
export const TYPES = ['Full-time', 'Part-time', 'Contract'] as const
export const JOB_TYPES = [...TYPES, 'Part-time contract'] as const
export const SETUPS = ['Remote', 'Hybrid', 'On-site'] as const
export const CURRENCIES = ['CAD', 'USD', 'INR'] as const

export type Role = {
  id: string
  title: string
  field: (typeof FIELDS)[number]
  type: (typeof JOB_TYPES)[number]
  setup: (typeof SETUPS)[number]
  city: string
  province: string
  country: string
  summary: string
  description: string[]
  duties: { t: string; items: string[] }[]
  qualifications: string[]
  /** Nice to have, never required. */
  plus: string[]
  /** In Canadian dollars unless `currency` says otherwise. Ontario caps the advertised range at $50,000 a year. */
  pay: { min: number; max: number; per: 'year' | 'hour'; currency?: (typeof CURRENCIES)[number] }
  /** YYYY-MM-DD. */
  posted: string
  /** Last day to apply, YYYY-MM-DD, Toronto time. */
  deadline: string
  /** Ontario asks postings to say whether the role is a current vacancy. */
  vacancy: boolean
  /** Set it (a LinkedIn posting, for example) to send Apply now there instead of the email steps. */
  applyUrl?: string
  sample?: boolean
}

export const ABOUT_COMPANY =
  'Marrelay is a small digital studio in Toronto, Canada. We build websites, set up data and analytics, run marketing, and draft engineering drawings for startups and small businesses in Canada and the US. Every project has one fixed price, agreed before the work starts, and the people doing the work talk to the client directly.'

export const SAMPLE_ROLES: Role[] = [
  {
    id: 'MR-1001', title: 'Front-End Developer', field: 'Web development', type: 'Full-time', setup: 'Hybrid',
    city: 'Toronto', province: 'Ontario', country: 'Canada',
    summary: 'Build fast, calm websites from first layout to launch.',
    description: ['You will build client websites from the first layout to launch, and look after how they feel on a phone. You will show working pages to the client every Friday and take their notes first-hand.'],
    duties: [
      { t: 'Building', items: ['Build responsive pages in React and Next.js from agreed designs', 'Keep pages fast, accessible and easy to edit', 'Test on real phones, tablets and slow connections'] },
      { t: 'Working with clients', items: ['Show progress to the client in a weekly demo', 'Turn their notes into clear, sized tasks', 'Explain technical choices in plain language'] },
      { t: 'Quality and support', items: ['Review other people’s code and write clear notes', 'Fix bugs and support sites in the weeks after launch'] },
    ],
    qualifications: ['Two or more years building websites for real users', 'Strong HTML, CSS, JavaScript and React', 'Work you can show, with your part in it explained', 'Clear written and spoken English'],
    plus: ['Experience with a headless content system', 'An eye for type, spacing and motion'],
    pay: { min: 65000, max: 85000, per: 'year' }, posted: '2026-12-14', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1002', title: 'Analytics Implementation Specialist', field: 'Data & analytics', type: 'Full-time', setup: 'Remote',
    city: 'Vancouver', province: 'British Columbia', country: 'Canada',
    summary: 'Set up tracking people can trust, and explain what it says.',
    description: ['You will plan and set up tracking for client websites, check that the numbers are right, and turn them into reports a business owner can read in a minute.'],
    duties: [
      { t: 'Planning and setup', items: ['Write tracking plans that match what the client needs to know', 'Set up tags, triggers and variables in Google Tag Manager and GA4', 'Set up consent so tracking follows Canadian, US and European rules'] },
      { t: 'Testing and upkeep', items: ['Test and document every tag before it goes live', 'Find and fix gaps in existing tracking'] },
      { t: 'Reporting', items: ['Build simple dashboards', 'Explain the numbers to clients, including what they cannot tell you'] },
    ],
    qualifications: ['Two or more years with GA4 and Google Tag Manager', 'Working knowledge of JavaScript and the data layer', 'Experience with ad platform conversion tracking', 'Careful documentation habits'],
    plus: ['Experience with server-side tagging', 'Working knowledge of BigQuery or SQL'],
    pay: { min: 70000, max: 90000, per: 'year' }, posted: '2026-12-14', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1003', title: 'Paid Ads Specialist', field: 'SEO & paid ads', type: 'Part-time', setup: 'Remote',
    city: 'Calgary', province: 'Alberta', country: 'Canada',
    summary: 'Run small ad budgets with care, and report on them honestly.',
    description: ['You will plan and run search and social ads for small businesses, about 20 hours a week. Budgets are modest, so every dollar needs a reason.'],
    duties: [
      { t: 'Campaigns', items: ['Plan, launch and adjust Google and Meta campaigns', 'Research search terms and write ad copy', 'Keep each account inside its monthly budget'] },
      { t: 'Results', items: ['Suggest changes to landing pages', 'Send a short monthly report in plain language', 'Join a monthly call with the client'] },
    ],
    qualifications: ['One or more years running Google Ads or Meta Ads', 'Confidence with budgets, bids and conversion data', 'Good, plain writing', 'Comfortable working on your own schedule'],
    plus: ['Experience with Microsoft or LinkedIn Ads', 'Some knowledge of conversion tracking'],
    pay: { min: 30, max: 40, per: 'hour' }, posted: '2026-12-16', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1004', title: 'Social Content Designer', field: 'Social', type: 'Contract', setup: 'Remote',
    city: 'Halifax', province: 'Nova Scotia', country: 'Canada',
    summary: 'Design posts and short videos that look like the brand behind them.',
    description: ['This is a six-month contract. You will design posts, reels and short video ads for our clients and for Marrelay’s own channels.'],
    duties: [
      { t: 'Design', items: ['Design post sets and short videos for Instagram and LinkedIn', 'Edit footage and add captions', 'Keep each client’s look consistent'] },
      { t: 'Planning', items: ['Plan a month of content at a time', 'Prepare files in the right size for each platform', 'Share drafts early and take notes well'] },
    ],
    qualifications: ['A portfolio of social or motion work', 'Skill with Figma and a video editor such as Premiere Pro or CapCut', 'An eye for type and spacing', 'Reliable with dates'],
    plus: ['Motion graphics skills', 'Experience making paid social ads'],
    pay: { min: 32, max: 42, per: 'hour' }, posted: '2026-12-16', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1005', title: 'CAD Drafter', field: 'Engineering & CAD', type: 'Full-time', setup: 'On-site',
    city: 'Mississauga', province: 'Ontario', country: 'Canada',
    summary: 'Turn sketches and models into drawings a shop can build from.',
    description: ['You will prepare 2D drawings and 3D models from sketches, site notes and client files, and check them before they leave the studio.'],
    duties: [
      { t: 'Drafting', items: ['Draft and revise drawings in AutoCAD and SolidWorks', 'Work from sketches, site notes and client files', 'Apply the right drawing standards, tolerances and title blocks'] },
      { t: 'Checking and records', items: ['Check drawings for errors before issue', 'Keep files and revisions in order', 'Raise unclear dimensions before they become a problem'] },
    ],
    qualifications: ['A diploma in mechanical, civil or architectural drafting, or matching experience', 'Two or more years with AutoCAD; SolidWorks is a plus', 'Comfort reading technical drawings', 'Close attention to detail'],
    plus: ['Experience with fabrication or shop drawings', 'Working knowledge of Revit'],
    pay: { min: 55000, max: 72000, per: 'year' }, posted: '2026-12-17', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1006', title: 'React Developer', field: 'Web development', type: 'Full-time', setup: 'Remote',
    city: 'Bengaluru', province: 'Karnataka', country: 'India',
    summary: 'Build and look after React websites with a team in Toronto.',
    description: ['You will build client websites in React and Next.js, working from home in India. We plan around a few shared hours with Toronto each day, and the rest of the schedule is yours.'],
    duties: [
      { t: 'Building', items: ['Build pages and components in React and Next.js', 'Connect websites to content and form services', 'Test on real phones and slow connections'] },
      { t: 'Working with the team', items: ['Join the weekly client demo', 'Keep code reviewed, documented and easy to change', 'Hand work over clearly at the end of your day'] },
    ],
    qualifications: ['Three or more years with React and TypeScript', 'Experience shipping and supporting live websites', 'Clear written and spoken English', 'Able to overlap with Toronto mornings'],
    plus: ['Experience with Vercel and Postgres', 'Experience working with a team in another time zone'],
    pay: { min: 1200000, max: 1800000, per: 'year', currency: 'INR' }, posted: '2026-12-21', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1007', title: 'Paid Media Manager', field: 'SEO & paid ads', type: 'Full-time', setup: 'Remote',
    city: 'New York', province: 'New York', country: 'United States',
    summary: 'Own paid search and social for our US clients.',
    description: ['You will run paid media for small businesses across the US, from the first plan to the monthly report, and speak with each client directly.'],
    duties: [
      { t: 'Campaigns', items: ['Plan and run Google, Meta and LinkedIn campaigns', 'Set budgets and explain where the money goes', 'Test ads and landing pages, and drop what does not work'] },
      { t: 'Measurement', items: ['Work with our analytics team on conversion tracking', 'Report on leads and sales, not only clicks'] },
      { t: 'Clients', items: ['Lead a monthly call with each client', 'Say plainly when a channel is not worth the spend'] },
    ],
    qualifications: ['Four or more years running paid media', 'Experience managing several accounts at once', 'Strong grasp of conversion tracking and attribution', 'Confident speaking with business owners'],
    plus: ['Google Ads or Meta certification', 'Experience in an agency or studio'],
    pay: { min: 75000, max: 95000, per: 'year', currency: 'USD' }, posted: '2026-12-21', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1008', title: 'Tag Management Consultant', field: 'Data & analytics', type: 'Part-time contract', setup: 'Remote',
    city: 'Toronto', province: 'Ontario', country: 'Canada',
    summary: 'Audit and repair tracking, a few days a month.',
    description: ['This is a six-month contract at about 10 hours a week. You will audit tracking on client websites, fix what is broken, and leave clear notes behind.'],
    duties: [
      { t: 'Audits', items: ['Audit Google Tag Manager and GA4 setups', 'Check that consent choices are respected', 'Rank what to fix first'] },
      { t: 'Repairs and handover', items: ['Fix or rebuild tags, triggers and variables', 'Test each change before it is published', 'Write a short handover for each project'] },
    ],
    qualifications: ['Three or more years with Google Tag Manager', 'Experience with Consent Mode and server-side tagging', 'Comfortable reading JavaScript', 'Able to invoice as a contractor in Canada'],
    plus: ['Experience with ecommerce tracking', 'French, spoken or written'],
    pay: { min: 50, max: 65, per: 'hour' }, posted: '2026-12-22', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1009', title: 'SEO Content Writer', field: 'SEO & paid ads', type: 'Part-time contract', setup: 'Remote',
    city: 'Austin', province: 'Texas', country: 'United States',
    summary: 'Write useful pages that answer what people search for.',
    description: ['This is a six-month contract at about 15 hours a week. You will write service pages and articles for small businesses in the US and Canada.'],
    duties: [
      { t: 'Writing', items: ['Write service pages and articles from a clear brief', 'Answer what people search for, plainly and early', 'Update older pages that have slipped in search'] },
      { t: 'Research and checks', items: ['Research search terms and questions', 'Check facts and link to sources', 'Work through one round of edits per piece'] },
    ],
    qualifications: ['Two or more years writing for the web', 'Published work you can share', 'Working knowledge of SEO', 'Able to work as an independent contractor in the US'],
    plus: ['Experience writing about technology or trades', 'Comfort working in a content system'],
    pay: { min: 35, max: 45, per: 'hour', currency: 'USD' }, posted: '2026-12-22', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1010', title: 'CAD Drafter, 2D and 3D', field: 'Engineering & CAD', type: 'Part-time contract', setup: 'Remote',
    city: 'Ahmedabad', province: 'Gujarat', country: 'India',
    summary: 'Draft clean drawings to Canadian and US standards.',
    description: ['This is a six-month contract at about 20 hours a week. You will turn sketches, markups and models into finished drawings, with a senior drafter checking each set.'],
    duties: [
      { t: 'Drafting', items: ['Prepare 2D drawings in AutoCAD', 'Build 3D parts and assemblies in SolidWorks', 'Make revisions from marked-up drawings'] },
      { t: 'Standards and checks', items: ['Follow Canadian and US drawing standards', 'Check your own work before it goes to the senior drafter', 'Keep file names and revisions in order'] },
    ],
    qualifications: ['Two or more years of drafting work', 'Strong AutoCAD skills; SolidWorks is a plus', 'Comfortable with metric and imperial units', 'Clear written English'],
    plus: ['Experience with clients in Canada or the US', 'Experience with sheet metal or weldments'],
    pay: { min: 600, max: 900, per: 'hour', currency: 'INR' }, posted: '2026-12-23', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1011', title: 'Short Video Editor', field: 'Social', type: 'Part-time contract', setup: 'Remote',
    city: 'Mumbai', province: 'Maharashtra', country: 'India',
    summary: 'Cut short videos that hold attention without shouting.',
    description: ['This is a three-month contract at about 15 hours a week, with the option to extend. You will edit reels and short ads for our clients.'],
    duties: [
      { t: 'Editing', items: ['Edit reels and short ads from supplied footage', 'Add captions, music and simple motion graphics', 'Cut several openings for the same ad, so they can be tested'] },
      { t: 'Delivery', items: ['Prepare versions for each platform', 'Use only music and footage we have the rights to', 'Keep project files tidy'] },
    ],
    qualifications: ['A reel of short-form work', 'Skill with Premiere Pro, After Effects or DaVinci Resolve', 'A good sense of pace and sound', 'Reliable with dates'],
    plus: ['Experience with paid social ads', 'Colour grading skills'],
    pay: { min: 500, max: 800, per: 'hour', currency: 'INR' }, posted: '2026-12-23', deadline: '2027-03-12', vacancy: true, sample: true,
  },
]

/** Today in Toronto, YYYY-MM-DD. A role leaves the site by itself the day after its deadline. */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())

export const placeOf = (r: Role) => `${r.city}, ${r.province}, ${r.country}`
export const payOf = (r: Role) => {
  const [sign, locale] = { CAD: ['CA$', 'en-CA'], USD: ['US$', 'en-US'], INR: ['₹', 'en-IN'] }[r.pay.currency ?? 'CAD']
  const f = (n: number) => `${sign}${n.toLocaleString(locale)}`
  return `${r.pay.min === r.pay.max ? f(r.pay.min) : `${f(r.pay.min)} to ${f(r.pay.max)}`} ${r.pay.per === 'year' ? 'a year' : 'an hour'}`
}
/** The short form for lists: CA$65k to 85k a year, ₹12L to 18L a year. */
export const payShort = (r: Role) => {
  if (r.pay.per === 'hour') return payOf(r)
  const [sign, unit, by] = r.pay.currency === 'INR' ? ['₹', 'L', 100000] : [r.pay.currency === 'USD' ? 'US$' : 'CA$', 'k', 1000]
  const n = (x: number) => `${Math.round((x / Number(by)) * 10) / 10}${unit}`
  return r.pay.min === r.pay.max ? `${sign}${n(r.pay.min)} a year` : `${sign}${n(r.pay.min)} to ${n(r.pay.max)} a year`
}
const dateOf = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
export const deadlineOf = (r: Role) => dateOf(r.deadline)
export const postedOf = (r: Role) => dateOf(r.posted)

/** Up to three other open roles: the same field first, then the same country. */
export const similarTo = (r: Role, open: Role[]) => {
  const near = (x: Role) => (x.field === r.field ? 2 : 0) + (x.country === r.country ? 1 : 0)
  return open.filter((x) => x.id !== r.id).sort((a, b) => near(b) - near(a)).slice(0, 3)
}

/** The posting in the form Google's job search reads. */
export const jobLd = (r: Role) => {
  const country = { Canada: 'CA', 'United States': 'US', India: 'IN' }[r.country] ?? r.country
  const t = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const list = (a: string[]) => `<ul>${a.map((x) => `<li>${t(x)}</li>`).join('')}</ul>`
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: r.title,
    identifier: { '@type': 'PropertyValue', name: 'Marrelay', value: r.id },
    description: `${r.description.map((p) => `<p>${t(p)}</p>`).join('')}${r.duties.map((d) => `<h3>${t(d.t)}</h3>${list(d.items)}`).join('')}<h3>Qualifications</h3>${list(r.qualifications)}`,
    datePosted: r.posted,
    validThrough: `${r.deadline}T23:59:59-05:00`,
    employmentType: TYPES.filter((t) => r.type.toLowerCase().includes(t.toLowerCase())).map((t) => ({ 'Full-time': 'FULL_TIME', 'Part-time': 'PART_TIME', Contract: 'CONTRACTOR' })[t]),
    hiringOrganization: { '@type': 'Organization', name: 'Marrelay', sameAs: 'https://www.marrelay.com', logo: 'https://www.marrelay.com/assets/marrelay-mark.png' },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: r.city, addressRegion: r.province, addressCountry: country } },
    ...(r.setup === 'Remote' ? { jobLocationType: 'TELECOMMUTE', applicantLocationRequirements: { '@type': 'Country', name: r.country } } : {}),
    baseSalary: { '@type': 'MonetaryAmount', currency: r.pay.currency ?? 'CAD', value: { '@type': 'QuantitativeValue', minValue: r.pay.min, maxValue: r.pay.max, unitText: r.pay.per.toUpperCase() } },
  }
}
