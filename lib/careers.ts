/**
 * Open roles. Each entry becomes a card on /careers and its own page at /careers/<id>.
 *
 * `sample: true` marks a test role. Test roles show on local, preview, dev and QA, and never on the
 * live site. A role leaves the site by itself the day after its deadline.
 * Set `applyUrl` (a LinkedIn posting, for example) to send Apply now there instead of the email steps.
 */
import { isProduction } from '@/lib/env'

export const CAREERS_EMAIL = 'hello@marrelay.com'
export const FIELDS = ['Web development', 'Data & analytics', 'SEO & paid ads', 'Social', 'Engineering & CAD'] as const
export const TYPES = ['Full-time', 'Part-time', 'Contract'] as const

export type Role = {
  id: string
  title: string
  field: (typeof FIELDS)[number]
  type: (typeof TYPES)[number] | 'Part-time contract'
  setup: 'Remote' | 'Hybrid' | 'On-site'
  city: string
  province: string
  country: string
  summary: string
  description: string[]
  duties: string[]
  qualifications: string[]
  /** In Canadian dollars unless `currency` says otherwise. Ontario caps the advertised range at $50,000 a year. */
  pay: { min: number; max: number; per: 'year' | 'hour'; currency?: 'CAD' | 'USD' | 'INR' }
  /** YYYY-MM-DD. */
  posted: string
  /** Last day to apply, YYYY-MM-DD, Toronto time. */
  deadline: string
  /** Ontario asks postings to say whether the role is a current vacancy. */
  vacancy: boolean
  applyUrl?: string
  sample?: boolean
}

export const ABOUT_COMPANY =
  'Marrelay is a small digital studio in Toronto, Canada. We build websites, set up data and analytics, run marketing, and draft engineering drawings for startups and small businesses in Canada and the US. Every project has one fixed price, agreed before the work starts, and the people doing the work talk to the client directly.'

const ROLES: Role[] = [
  {
    id: 'MR-1001', title: 'Front-End Developer', field: 'Web development', type: 'Full-time', setup: 'Hybrid',
    city: 'Toronto', province: 'Ontario', country: 'Canada',
    summary: 'Build fast, calm websites from first layout to launch.',
    description: ['You will build client websites from the first layout to launch, and look after how they feel on a phone. You will show working pages to the client every Friday and take their notes first-hand.'],
    duties: ['Build responsive pages in React and Next.js from agreed designs', 'Keep pages fast, accessible and easy to edit', 'Show progress to the client in a weekly demo', 'Review other people’s code and write clear notes', 'Fix bugs and support sites in the weeks after launch'],
    qualifications: ['Two or more years building websites for real users', 'Strong HTML, CSS, JavaScript and React', 'Work you can show, with your part in it explained', 'Clear written and spoken English'],
    pay: { min: 65000, max: 85000, per: 'year' }, posted: '2026-12-14', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1002', title: 'Analytics Implementation Specialist', field: 'Data & analytics', type: 'Full-time', setup: 'Remote',
    city: 'Vancouver', province: 'British Columbia', country: 'Canada',
    summary: 'Set up tracking people can trust, and explain what it says.',
    description: ['You will plan and set up tracking for client websites, check that the numbers are right, and turn them into reports a business owner can read in a minute.'],
    duties: ['Write tracking plans and set them up in Google Tag Manager and GA4', 'Set up consent so tracking follows Canadian, US and European rules', 'Test and document every tag before it goes live', 'Build simple dashboards and explain them to clients', 'Find and fix gaps in existing tracking'],
    qualifications: ['Two or more years with GA4 and Google Tag Manager', 'Working knowledge of JavaScript and the data layer', 'Experience with ad platform conversion tracking', 'Careful documentation habits'],
    pay: { min: 70000, max: 90000, per: 'year' }, posted: '2026-12-14', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1003', title: 'Paid Ads Specialist', field: 'SEO & paid ads', type: 'Part-time', setup: 'Remote',
    city: 'Calgary', province: 'Alberta', country: 'Canada',
    summary: 'Run small ad budgets with care, and report on them honestly.',
    description: ['You will plan and run search and social ads for small businesses, about 20 hours a week. Budgets are modest, so every dollar needs a reason.'],
    duties: ['Plan, launch and adjust Google and Meta campaigns', 'Research search terms and write ad copy', 'Suggest changes to landing pages', 'Send a short monthly report in plain language'],
    qualifications: ['One or more years running Google Ads or Meta Ads', 'Confidence with budgets, bids and conversion data', 'Good, plain writing', 'Comfortable working on your own schedule'],
    pay: { min: 30, max: 40, per: 'hour' }, posted: '2026-12-16', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1004', title: 'Social Content Designer', field: 'Social', type: 'Contract', setup: 'Remote',
    city: 'Halifax', province: 'Nova Scotia', country: 'Canada',
    summary: 'Design posts and short videos that look like the brand behind them.',
    description: ['This is a six-month contract. You will design posts, reels and short video ads for our clients and for Marrelay’s own channels.'],
    duties: ['Design post sets and short videos for Instagram and LinkedIn', 'Edit footage and add captions', 'Keep each client’s look consistent', 'Plan a month of content at a time'],
    qualifications: ['A portfolio of social or motion work', 'Skill with Figma and a video editor such as Premiere Pro or CapCut', 'An eye for type and spacing', 'Reliable with dates'],
    pay: { min: 32, max: 42, per: 'hour' }, posted: '2026-12-16', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1005', title: 'CAD Drafter', field: 'Engineering & CAD', type: 'Full-time', setup: 'On-site',
    city: 'Mississauga', province: 'Ontario', country: 'Canada',
    summary: 'Turn sketches and models into drawings a shop can build from.',
    description: ['You will prepare 2D drawings and 3D models from sketches, site notes and client files, and check them before they leave the studio.'],
    duties: ['Draft and revise drawings in AutoCAD and SolidWorks', 'Apply the right drawing standards, tolerances and title blocks', 'Check drawings for errors before issue', 'Keep files and revisions in order'],
    qualifications: ['A diploma in mechanical, civil or architectural drafting, or matching experience', 'Two or more years with AutoCAD; SolidWorks is a plus', 'Comfort reading technical drawings', 'Close attention to detail'],
    pay: { min: 55000, max: 72000, per: 'year' }, posted: '2026-12-17', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1006', title: 'React Developer', field: 'Web development', type: 'Full-time', setup: 'Remote',
    city: 'Bengaluru', province: 'Karnataka', country: 'India',
    summary: 'Build and look after React websites with a team in Toronto.',
    description: ['You will build client websites in React and Next.js, working from home in India. We plan around a few shared hours with Toronto each day, and the rest of the schedule is yours.'],
    duties: ['Build pages and components in React and Next.js', 'Connect websites to content and form services', 'Test on real phones and slow connections', 'Join the weekly client demo', 'Keep code reviewed, documented and easy to change'],
    qualifications: ['Three or more years with React and TypeScript', 'Experience shipping and supporting live websites', 'Clear written and spoken English', 'Able to overlap with Toronto mornings'],
    pay: { min: 1200000, max: 1800000, per: 'year', currency: 'INR' }, posted: '2026-12-21', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1007', title: 'Paid Media Manager', field: 'SEO & paid ads', type: 'Full-time', setup: 'Remote',
    city: 'New York', province: 'New York', country: 'United States',
    summary: 'Own paid search and social for our US clients.',
    description: ['You will run paid media for small businesses across the US, from the first plan to the monthly report, and speak with each client directly.'],
    duties: ['Plan and run Google, Meta and LinkedIn campaigns', 'Set budgets and explain where the money goes', 'Work with our analytics team on conversion tracking', 'Test ads and landing pages, and drop what does not work', 'Lead a monthly call with each client'],
    qualifications: ['Four or more years running paid media', 'Experience managing several accounts at once', 'Strong grasp of conversion tracking and attribution', 'Confident speaking with business owners'],
    pay: { min: 75000, max: 95000, per: 'year', currency: 'USD' }, posted: '2026-12-21', deadline: '2027-02-26', vacancy: true, sample: true,
  },
  {
    id: 'MR-1008', title: 'Tag Management Consultant', field: 'Data & analytics', type: 'Part-time contract', setup: 'Remote',
    city: 'Toronto', province: 'Ontario', country: 'Canada',
    summary: 'Audit and repair tracking, a few days a month.',
    description: ['This is a six-month contract at about 10 hours a week. You will audit tracking on client websites, fix what is broken, and leave clear notes behind.'],
    duties: ['Audit Google Tag Manager and GA4 setups', 'Fix or rebuild tags, triggers and variables', 'Check that consent choices are respected', 'Write a short handover for each project'],
    qualifications: ['Three or more years with Google Tag Manager', 'Experience with Consent Mode and server-side tagging', 'Comfortable reading JavaScript', 'Able to invoice as a contractor in Canada'],
    pay: { min: 50, max: 65, per: 'hour' }, posted: '2026-12-22', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1009', title: 'SEO Content Writer', field: 'SEO & paid ads', type: 'Part-time contract', setup: 'Remote',
    city: 'Austin', province: 'Texas', country: 'United States',
    summary: 'Write useful pages that answer what people search for.',
    description: ['This is a six-month contract at about 15 hours a week. You will write service pages and articles for small businesses in the US and Canada.'],
    duties: ['Write service pages and articles from a clear brief', 'Research what people search for and answer it plainly', 'Update older pages that have slipped in search', 'Check facts and link to sources'],
    qualifications: ['Two or more years writing for the web', 'Published work you can share', 'Working knowledge of SEO', 'Able to work as an independent contractor in the US'],
    pay: { min: 35, max: 45, per: 'hour', currency: 'USD' }, posted: '2026-12-22', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1010', title: 'CAD Drafter, 2D and 3D', field: 'Engineering & CAD', type: 'Part-time contract', setup: 'Remote',
    city: 'Ahmedabad', province: 'Gujarat', country: 'India',
    summary: 'Draft clean drawings to Canadian and US standards.',
    description: ['This is a six-month contract at about 20 hours a week. You will turn sketches, markups and models into finished drawings, with a senior drafter checking each set.'],
    duties: ['Prepare 2D drawings in AutoCAD', 'Build 3D parts and assemblies in SolidWorks', 'Make revisions from marked-up drawings', 'Follow Canadian and US drawing standards'],
    qualifications: ['Two or more years of drafting work', 'Strong AutoCAD skills; SolidWorks is a plus', 'Comfortable with metric and imperial units', 'Clear written English'],
    pay: { min: 600, max: 900, per: 'hour', currency: 'INR' }, posted: '2026-12-23', deadline: '2027-03-12', vacancy: true, sample: true,
  },
  {
    id: 'MR-1011', title: 'Short Video Editor', field: 'Social', type: 'Part-time contract', setup: 'Remote',
    city: 'Mumbai', province: 'Maharashtra', country: 'India',
    summary: 'Cut short videos that hold attention without shouting.',
    description: ['This is a three-month contract at about 15 hours a week, with the option to extend. You will edit reels and short ads for our clients.'],
    duties: ['Edit reels and short ads from supplied footage', 'Add captions, music and simple motion graphics', 'Prepare versions for each platform', 'Keep project files tidy'],
    qualifications: ['A reel of short-form work', 'Skill with Premiere Pro, After Effects or DaVinci Resolve', 'A good sense of pace and sound', 'Reliable with dates'],
    pay: { min: 500, max: 800, per: 'hour', currency: 'INR' }, posted: '2026-12-23', deadline: '2027-03-12', vacancy: true, sample: true,
  },
]

const LIVE = isProduction && process.env.VERCEL_ENV === 'production'
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())

export const openRoles = () => ROLES.filter((r) => !(LIVE && r.sample) && r.deadline >= today())
export const findRole = (id: string) => openRoles().find((r) => r.id.toLowerCase() === id.toLowerCase())

export const placeOf = (r: Role) => `${r.city}, ${r.province}, ${r.country}`
export const payOf = (r: Role) => {
  const [sign, locale] = { CAD: ['CA$', 'en-CA'], USD: ['US$', 'en-US'], INR: ['₹', 'en-IN'] }[r.pay.currency ?? 'CAD']
  const f = (n: number) => `${sign}${n.toLocaleString(locale)}`
  return `${f(r.pay.min)} to ${f(r.pay.max)} ${r.pay.per === 'year' ? 'a year' : 'an hour'}`
}
/** The short form for lists: CA$65k to 85k a year, ₹12L to 18L a year. */
export const payShort = (r: Role) => {
  if (r.pay.per === 'hour') return payOf(r)
  const [sign, unit, by] = r.pay.currency === 'INR' ? ['₹', 'L', 100000] : [r.pay.currency === 'USD' ? 'US$' : 'CA$', 'k', 1000]
  return `${sign}${r.pay.min / Number(by)}${unit} to ${r.pay.max / Number(by)}${unit} a year`
}
export const deadlineOf = (r: Role) =>
  new Date(`${r.deadline}T12:00:00Z`).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
