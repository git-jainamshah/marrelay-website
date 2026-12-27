/**
 * Four weeks of weekday posts, loaded as drafts from Admin > Social posts.
 * Every fact comes from our own journal or pricing page. No invented clients,
 * results or numbers: keep it that way when adding more.
 * The id becomes the link's utm_campaign, so never reuse or rename one.
 */
import type { Draft } from '@/lib/social-types'

const blog = (slug: string) => `/blogs/${slug}`

export const STARTER_POSTS: (Omit<Draft, 'channels'> & { id: string })[] = [
  // Week 1
  {
    id: 's01-hourly', tone: 'red', kicker: 'Why we started', headline: 'Hours climb. Our price does not.', points: [],
    caption: `We spent years building websites and watching the bill outgrow the estimate.

It rarely happened because someone was dishonest. The work was scoped in hours, the hours ran out before the work did, and the client quietly covered the difference.

So we started Marrelay with one thing fixed: the price. You get one number, agreed before we start. If the work takes longer than we thought, that is our problem.

Have you ever had a project where the final invoice looked nothing like the quote? What happened?`,
    tags: '#SmallBusiness #WebDesign #Toronto', link: '/about',
  },
  {
    id: 's02-five-seconds', tone: 'paper', kicker: 'Homepage check', headline: 'Can a stranger tell what you do in five seconds?', points: [],
    caption: `Two ways to describe the same company:

"Innovative refrigeration solutions."

"We fix commercial fridges in the GTA."

Only one of them gets a call from a restaurant owner with a warm fridge.

Try this today. Show your homepage to someone outside your industry for five seconds, close it, and ask what you sell. If they hesitate, rewrite the headline before you touch anything else on the site.

Paste your headline below if you want a second opinion. We will be honest and kind about it.`,
    tags: '#SmallBusiness #Copywriting #WebDesign', link: '',
  },
  {
    id: 's03-vitals', tone: 'ink', kicker: 'Website speed', headline: 'Three numbers that say if your site feels slow', points: ['Loads: under 2.5 seconds', 'Responds to a tap: under 200 ms', 'Stays still: layout shift under 0.1'],
    caption: `"The site feels slow" is hard for a developer to act on. These three numbers are not.

1. How long until the main thing on the page shows up. Aim for under 2.5 seconds.
2. How long after a tap until something happens. Under 200 milliseconds.
3. How much the page jumps around while loading. A score under 0.1.

You can check yours for free at pagespeed.web.dev. Read the top section first: that part is real visitors. The big 0 to 100 score below it is a simulation, and Google does not rank you on it.

We wrote the rest up without any code.`,
    tags: '#CoreWebVitals #SEO #WebPerformance', link: blog('core-web-vitals-for-non-developers'),
  },
  {
    id: 's04-two-quotes', tone: 'paper', kicker: 'Buying a website', headline: 'Same brief. One quote is ten times the other. Why?', points: [],
    caption: `Usually nobody is lying. They are quoting different work.

The low quote is often a template filled with your content. The high one tends to include planning, custom design, help with the words, integrations and testing.

You cannot compare the totals until you can compare the lists. So ask both for the same thing: "Please itemise what I receive at the end."

The gap normally explains itself within a page.

What is the widest spread you have ever been quoted for one job?`,
    tags: '#SmallBusiness #WebDevelopment #BuyingGuide', link: blog('how-much-does-a-small-business-website-cost'),
  },
  {
    id: 's05-friday-demo', tone: 'photo', photo: 'desk-window', kicker: 'How we work', headline: 'Every Friday, you see it working.', points: [],
    caption: `Not a status report. Not a progress bar. The actual thing, running, that you can click.

A demo every Friday does two useful things. You catch "that is not what I meant" in week one, when it is cheap to fix. And we cannot hide behind "nearly done".

If you are hiring anyone to build anything, us or not, ask when you will first see it working. The answer tells you a lot.`,
    tags: '#ProjectManagement #WebDevelopment #Startups', link: '/services/web-development',
  },
  // Week 2
  {
    id: 's06-redirect-map', tone: 'ink', kicker: 'Before a redesign', headline: 'Google ranks addresses, not websites.', points: ['List every page you have now', 'Mark the ones that bring visits or enquiries', 'Give each old address a new one', 'Test ten of them on launch day'],
    caption: `A redesign is one of the easiest ways to lose your search traffic without noticing until the phone goes quiet.

If /services-web-design becomes /what-we-do/web and nothing connects the two, Google sees one page vanish and a stranger appear. Everything the first one earned is gone.

The fix is a spreadsheet with two columns: old address, new address. Build it before launch, not after.

And do not send everything to the homepage. Google treats that much like a missing page.`,
    tags: '#SEO #WebsiteRedesign #WebDesign', link: blog('website-redesign-without-losing-seo'),
  },
  {
    id: 's07-step-file', tone: 'photo', photo: 'drafting-hands', kicker: 'Engineering', headline: 'Someone asked for "a 3D file". Send STEP.', points: [],
    caption: `Quick guide for anyone who has ever stared at an email from a supplier:

STEP: precise 3D. The safe answer when they do not say which.
DXF: flat outlines for laser, waterjet or CNC cutting.
STL or 3MF: 3D printing only.
PDF: always send one too, because the tolerances live on the drawing, not in the model.

And if someone else drew it for you, ask for STEP and PDF along with their native file. Otherwise you are tied to their software.

Save this for the next time a supplier asks.`,
    tags: '#CAD #Engineering #Manufacturing', link: blog('dwg-vs-step-vs-stl-cad-file-formats-explained'),
  },
  {
    id: 's08-dont-hire', tone: 'red', kicker: 'Honest advice', headline: 'You may not need to hire us yet.', points: [],
    caption: `If you are just starting out, you can be online, taking payments and looking legitimate for under CA$130 in your first year.

A domain. One clear page on a free host. Email on your own domain. A payment link with no monthly fee.

That is a real answer, not a starter kit you are supposed to outgrow. Plenty of businesses run on it for years.

We build websites for a living and we still think most people should do this first. Get ten real conversations, then decide what the site needs to say.`,
    tags: '#Startups #SmallBusiness #Entrepreneur', link: blog('cheapest-way-to-start-a-business-online'),
  },
  {
    id: 's09-lost-quotes', tone: 'paper', kicker: 'Two-minute check', headline: 'Your quotes might be landing in spam.', points: [],
    caption: `Sometimes a client is not ignoring you. They never saw the email.

If you send from your own domain, three records tell other mail servers it is really you: SPF, DKIM and DMARC. Without them, a perfectly good quote can go straight to junk.

Search your email provider's help pages for those three names. Most walk you through it in about ten minutes.

Then send a test to a friend on Gmail and one on Outlook, and ask where it landed.`,
    tags: '#SmallBusiness #EmailTips #Freelance', link: '',
  },
  {
    id: 's10-sprint', tone: 'ink', kicker: 'The Launch Sprint', headline: 'A landing page, live in 14 days.', points: ['Day 1: kickoff call', 'Day 5: first demo', 'Day 12: second demo', 'Day 14: live on your domain'],
    caption: `What two weeks with us looks like.

One landing page, designed, built and launched. $2,400 CAD, fixed, with two rounds of changes included. You own all of it at the end.

It suits you if you have an offer ready and a date in mind. It does not suit you if you are still working out what you sell. For that, a call is free and a better place to start.

Got a launch coming up? Send us a message with the date.`,
    tags: '#LandingPage #Startups #Toronto', link: '/lp/launch',
  },
  // Week 3
  {
    id: 's11-track-day-one', tone: 'ink', kicker: 'Analytics', headline: 'Analytics cannot report on the past.', points: [],
    caption: `Connect it today and next year you will have a year of history to decide with.

Connect it next year and you will know nothing about this one.

Google Analytics and Search Console are both free, and setting them up takes about twenty minutes. Do it even if you do not plan to open them for months.

If you could go back a year and measure one thing about your business, what would it be?`,
    tags: '#Analytics #GA4 #SmallBusiness', link: '/services/data-analytics',
  },
  {
    id: 's12-who-owns-it', tone: 'red', kicker: 'Before you sign', headline: 'If you part ways, who owns the website?', points: [],
    caption: `Five lines worth having in any website contract:

1. You own the code, the design files and every account.
2. A written list of what gets delivered.
3. A fixed price, or a capped one.
4. A set period of free fixes after launch.
5. The rate for changes later.

None of them are rude to ask for. A studio that has thought about it will already have the answers.

Which one do you wish you had asked about sooner?`,
    tags: '#SmallBusiness #WebDevelopment #Contracts', link: blog('how-much-does-a-small-business-website-cost'),
  },
  {
    id: 's13-one-button', tone: 'paper', kicker: 'Small fix, big difference', headline: 'Pick one button.', points: [],
    caption: `"Book a call." "Learn more." "Download the guide." "Follow us."

Four buttons in a row ask your visitor to make a decision about your website instead of a decision about you.

Choose the one thing you most want people to do. Repeat that same button down the page. Let everything else be a quiet link.

What is the one action on your site? If it took you a moment to answer, that is the thing to fix.`,
    tags: '#WebDesign #UX #Conversion', link: '',
  },
  {
    id: 's14-platform', tone: 'paper', kicker: 'WordPress, Webflow or custom', headline: 'The platform matters less than you think.', points: ['Who will edit it?', 'How often does it change?', 'What does it cost to leave?'],
    caption: `We build custom sites. We would still tell many small businesses not to buy one.

A well-built WordPress site beats a badly built custom one every time, and costs less.

Three questions decide it faster than any comparison table:

Who will edit it? If that person is not technical, that outranks everything else.
How often does it change? Every week means you need a proper editor.
What does it cost to leave? WordPress and custom code can move to a new host. A Webflow site has to be rebuilt.

What is your site running on, and would you choose it again?`,
    tags: '#WordPress #Webflow #WebDevelopment', link: blog('wordpress-vs-webflow-vs-custom-built'),
  },
  {
    id: 's15-yours', tone: 'photo', photo: 'keys-door', kicker: 'What you can count on', headline: 'Everything is yours at the end.', points: [],
    caption: `Code, files, accounts and keys. Handed over when we finish.

It sounds obvious. Then you meet someone who cannot change their own website because the person who built it holds the login.

You should be able to leave us easily. It is a good reason for us to do work you would rather stay for.

If you are locked out of your own site right now, ask us about it. We are happy to point you in the right direction.`,
    tags: '#SmallBusiness #WebDevelopment #Toronto', link: '/about',
  },
  // Week 4
  {
    id: 's16-scripts', tone: 'ink', kicker: 'Site tidy-up', headline: 'What decision did this script inform last quarter?', points: [],
    caption: `Chat widgets. Heatmaps. A pixel from a campaign that ended two years ago.

Every one of them makes your visitor's phone do a bit more work before it can respond to a tap.

List every third-party script on your site and ask that one question of each. If nobody can answer, it can probably go.

Most sites can drop two or three straight away and lose nothing.

What is the oldest tag still running on yours?`,
    tags: '#WebPerformance #Analytics #GTM', link: blog('core-web-vitals-for-non-developers'),
  },
  {
    id: 's17-new-channel', tone: 'red', kicker: 'Advertising', headline: 'Trying a new ad channel? Track it first.', points: [],
    caption: `The most expensive mistake is running for two weeks and then finding out nothing was measured.

Before you spend anything:

1. Fire a real test conversion and see it arrive.
2. Write down what a good result is, before you see any results.
3. Change one thing at a time. New channel, new page and new offer together teach you nothing.
4. Put the decision date in your calendar.

This goes for ads in AI assistants too. They are new enough that nobody has years of data, including us.`,
    tags: '#DigitalMarketing #PPC #Advertising', link: blog('new-ways-to-advertise-ai-assistants'),
  },
  {
    id: 's18-consent', tone: 'paper', kicker: 'Cookie banners', headline: 'Click "Reject" on your own website.', points: [],
    caption: `A cookie banner that ignores the answer is worse than none at all. Here is how to test yours:

1. Open your site in a private window.
2. Decline the banner.
3. Look at the cookies the browser stored.

If you see names starting with _ga or _gcl, your tags are not listening.

It is a common fault, and usually it comes down to order: the default has to be set before any Google tag loads.

We wrote up the full setup for Tag Manager, Shopify and plain HTML.`,
    tags: '#Privacy #ConsentMode #Analytics', link: blog('google-consent-mode-v2-in-3-steps'),
  },
  {
    id: 's19-how-heard', tone: 'photo', photo: 'road-fields', kicker: 'Free and underrated', headline: '"How did you hear about us?"', points: [],
    caption: `Add that one question to your enquiry form.

People misremember. It is not precise. And it will still tell you things your dashboards cannot, because every ad platform counts in its own favour and none of them can see a recommendation over coffee.

When something new starts working, it tends to show up in those answers within weeks.

So, how did you hear about us?`,
    tags: '#Marketing #SmallBusiness #LeadGeneration', link: '',
  },
  {
    id: 's20-ask-us', tone: 'red', kicker: 'Ask us anything', headline: 'What would you ask a web studio if it were free?', points: [],
    caption: `Because it is.

Websites, tracking, SEO, ads, drawings. Leave your question below and one of us will answer it here, properly, without a pitch attached.

If it is a good one we may write it up in our journal so other people can use it too.

And if you would rather not ask in public, a 30-minute call is free as well.`,
    tags: '#SmallBusiness #AskMeAnything #Toronto', link: '/contact',
  },
]
