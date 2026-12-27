import {
  LayoutDashboard, Image as ImageIcon, HardDrive, BarChart3, DollarSign,
  Megaphone, Users, Inbox, Building2, Share2, ScrollText,
  LineChart, PhoneCall, Presentation, Wallet, Receipt, PieChart, TrendingUp,
  Cookie, UserX, FileText, Briefcase, Workflow, UserCog, History, Activity, Filter, BellRing, GitBranch, Map as MapIcon, Contact, FolderKanban, CalendarClock,
} from 'lucide-react'

export type NavItem = {
  href: string
  label: string
  icon: any
  /** Short plain-English line shown in the command palette. */
  hint?: string
  /** Extra words that should match in search. */
  keywords?: string
}
export type NavGroup = { label: string; items: NavItem[] }

/** Single source of truth for the admin's navigation (sidebar + Cmd+K). */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, hint: 'Leads, trends and what needs attention', keywords: 'home overview stats' },
      { href: '/admin/analytics/site', label: 'Site analytics', icon: Activity, hint: 'Users, sessions and channels, measured by the site itself', keywords: 'traffic visitors pageviews sessions ga4 analytics' },
      { href: '/admin/analytics/forms', label: 'Form funnel', icon: Filter, hint: 'Where people give up on your forms, and conversion rates', keywords: 'funnel friction drop off conversion forms' },
    ],
  },
  {
    label: 'Website',
    items: [
      { href: '/admin/pages', label: 'Site map', icon: MapIcon, hint: 'Every page in one place, with a link to edit it', keywords: 'pages sitemap urls links check broken google' },
      { href: '/admin/company', label: 'Company profile', icon: Building2, hint: 'Name, contact details, address and logos', keywords: 'email phone address logo tagline' },
      { href: '/admin/announcements', label: 'Top bar & pop-up', icon: Megaphone, hint: 'The message above the menu, and the promo pop-up', keywords: 'announcement banner offer promo bar pill toggle' },
      { href: '/admin/pricing', label: 'Prices', icon: DollarSign, hint: 'Package prices shown on the site', keywords: 'pricing packages cost plans' },
      { href: '/admin/media', label: 'Photos & videos', icon: ImageIcon, hint: 'Open a page and swap its photos and videos', keywords: 'manage media images slots hero' },
      { href: '/admin/storage', label: 'Files', icon: HardDrive, hint: 'Space used, uploads, and every file', keywords: 'storage upload assets space usage' },
      { href: '/admin/legal', label: 'Legal pages', icon: ScrollText, hint: 'Privacy, cookies, terms and data deletion', keywords: 'policy legal tos terms privacy cookies' },
      { href: '/admin/consent', label: 'Cookie banner', icon: Cookie, hint: 'The words, the buttons, Google consent and how people answer', keywords: 'consent gdpr gpc opt in opt out onetrust cookiebot gcm' },
      { href: '/admin/data-requests', label: 'Deletion requests', icon: UserX, hint: 'People who asked you to delete their data', keywords: 'privacy gdpr erase data deletion right to be forgotten' },
      { href: '/admin/analytics', label: 'Tracking & SEO', icon: LineChart, hint: 'Tag managers, scripts and search settings', keywords: 'gtm ga4 scripts tags robots' },
    ],
  },
  {
    label: 'Careers',
    items: [
      { href: '/admin/careers', label: 'Job postings', icon: Briefcase, hint: 'Add, edit and close jobs on the careers page', keywords: 'careers hiring roles openings vacancy' },
      { href: '/admin/careers/applicants', label: 'Applicants', icon: Contact, hint: 'People who filled in the careers form', keywords: 'candidates resume interested hiring' },
    ],
  },
  {
    label: 'Leads',
    items: [
      { href: '/admin/leads/dashboard', label: 'Leads dashboard', icon: BarChart3, hint: 'Where leads come from and how they convert' },
      { href: '/admin/leads', label: 'All leads', icon: Inbox, hint: 'Every enquiry from the website', keywords: 'inbox enquiries contacts' },
      { href: '/admin/leads/pipeline', label: 'Pipeline', icon: Workflow, hint: 'Leads by stage, drag to move', keywords: 'kanban stages' },
      { href: '/admin/leads/marketing', label: 'Lead sources', icon: Megaphone, hint: 'Campaign and channel attribution', keywords: 'utm campaign' },
      { href: '/admin/leads/offline', label: 'Offline leads', icon: PhoneCall, hint: 'Add a lead from a call, referral or event', keywords: 'manual phone referral add lead' },
      { href: '/admin/leads/pitches', label: 'Pitches', icon: Presentation, hint: 'Proposals and pitches in flight', keywords: 'proposal deck' },
    ],
  },
  {
    label: 'Marketing',
    items: [
      { href: '/admin/social', label: 'Social posts', icon: CalendarClock, hint: 'Approve daily posts, answer comments, and see which posts bring leads', keywords: 'linkedin instagram facebook meta schedule content calendar publish comments' },
    ],
  },
  {
    label: 'Money',
    items: [
      { href: '/admin/finance/revenue', label: 'Revenue', icon: TrendingUp, hint: 'Income over time, by client and project', keywords: 'money income report' },
      { href: '/admin/finance/invoices', label: 'Invoices & receipts', icon: FileText, hint: 'Create and track invoices', keywords: 'bill receipt' },
      { href: '/admin/finance/clients', label: 'Clients & projects', icon: FolderKanban, hint: 'Who you work with and what you are building' },
      { href: '/admin/finance/dashboard', label: 'Spending overview', icon: PieChart, hint: 'Spend by category and month' },
      { href: '/admin/finance/expenses', label: 'Expenses', icon: Receipt, hint: 'Log and review costs', keywords: 'spend costs' },
      { href: '/admin/finance/accounts', label: 'Billing accounts', icon: Wallet, hint: 'Bank and payment accounts', keywords: 'bank payment' },
    ],
  },
  {
    label: 'Settings',
    items: [
      { href: '/admin/socials', label: 'Social & Instagram', icon: Share2, hint: 'Social links on the site, and the Instagram feed', keywords: 'instagram linkedin feed token' },
      { href: '/admin/notifications', label: 'Lead alerts', icon: BellRing, hint: 'Email the team when a lead arrives', keywords: 'email notification alert outlook microsoft 365 new lead' },
      { href: '/admin/users', label: 'Team access', icon: Users, hint: 'Who can sign in and what they can do', keywords: 'team roles permissions invite' },
      { href: '/admin/users/activity', label: 'Sign-in activity', icon: History, hint: 'Who signed in and out, and when (admins only)', keywords: 'login history audit security' },
      { href: '/admin/versions', label: 'Version history', icon: GitBranch, hint: 'Every version of the website and its content, and how to go back', keywords: 'version control git rollback restore undo backup release deploy vc' },
      { href: '/admin/account', label: 'My account', icon: UserCog, hint: 'Your name and password', keywords: 'profile password' },
    ],
  },
]

const isLeads = (h: string) => h.startsWith('/admin/leads')
const isFinance = (h: string) => h.startsWith('/admin/finance')

/** The groups a given role is allowed to see. Mirrors RoleGate / layout rules. */
export function visibleGroups(role: string): NavGroup[] {
  return NAV_GROUPS.map((g) => {
    let items = g.items
    if (role === 'admin') {
      // everything
    } else if (role === 'manager') {
      items = items.filter((i) => i.href === '/admin' || i.href === '/admin/account' || i.href.startsWith('/admin/analytics/') || isLeads(i.href) || isFinance(i.href))
    } else if (role === 'leads_view' || role === 'leads_edit') {
      items = items.filter((i) => i.href === '/admin' || i.href === '/admin/account' || i.href.startsWith('/admin/analytics/') || isLeads(i.href))
    } else {
      // applicants and deletion requests are personal details: admins and editors only
      items = items.filter((i) => !i.href.startsWith('/admin/users') && i.href !== '/admin/versions' && !isFinance(i.href) && (role === 'editor' || (i.href !== '/admin/careers/applicants' && i.href !== '/admin/data-requests')))
    }
    return { ...g, items }
  }).filter((g) => g.items.length > 0)
}

/** Fast actions surfaced in the command palette and on the dashboard. */
export const QUICK_ACTIONS: NavItem[] = [
  { href: '/admin/announcements', label: 'Change the top bar message', icon: Megaphone, hint: 'Website', keywords: 'announcement offer toggle on off' },
  { href: '/admin/announcements#promo', label: 'Turn the promo pop-up on or off', icon: Megaphone, hint: 'Website', keywords: 'banner popup offer' },
  { href: '/admin/careers?job=new', label: 'Post a job', icon: Briefcase, hint: 'Careers', keywords: 'new job role opening' },
  { href: '/admin/leads/offline', label: 'Add a lead from a call', icon: PhoneCall, hint: 'Leads', keywords: 'new lead manual' },
  { href: '/admin/finance/invoices', label: 'Create an invoice', icon: FileText, hint: 'Money', keywords: 'new invoice bill' },
  { href: '/admin/finance/expenses', label: 'Log an expense', icon: Receipt, hint: 'Money', keywords: 'new expense cost' },
  { href: '/admin/legal', label: 'Update the privacy policy', icon: ScrollText, hint: 'Website', keywords: 'privacy terms' },
  { href: '/admin/pricing', label: 'Change a price', icon: DollarSign, hint: 'Website', keywords: 'pricing package' },
]
