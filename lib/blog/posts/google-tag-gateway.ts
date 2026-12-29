import type { Post } from '../types'

export const googleTagGateway: Post = {
  slug: 'google-tag-gateway-setup-guide',
  title: 'Google Tag Gateway: What It Does, How to Set It Up, and the Consent Trap',
  cardTitle: 'Google Tag Gateway, Explained',
  seoTitle: 'Google Tag Gateway: Setup Guide and Consent Fix',
  excerpt:
    'It is free, it takes minutes on Cloudflare, and one switch in it can make Google Ads ignore your cookie banner. How to get the benefit without the problem.',
  brief: [
    'It loads your Google tags from your own domain, so fewer of them get lost.',
    'On Cloudflare it is free on every plan and needs no server.',
    'If you use a cookie banner, turn the automatic tag setup off, then test a refusal.',
  ],
  description:
    'What Google tag gateway does, what the 11% uplift really means, how to set it up on Cloudflare, and the setting to turn off if you use Consent Mode.',
  category: 'Analytics',
  date: '2026-12-28',
  readMinutes: 8,
  author: { name: 'Marrelay', role: 'Digital studio, Toronto' },
  tags: ['Google tag gateway', 'GTM', 'Cloudflare', 'Google Ads', 'Consent Mode v2'],
  seedViews: 260,
  blocks: [
    {
      t: 'lead',
      text: 'Google tag gateway serves your Google tags from your own website address instead of from Google. For most sites on Cloudflare it is free and takes a few minutes. It is worth having. But if your site has a cookie banner, one switch can let Google Ads run before your visitor’s choice is known, and nothing warns you.',
    },

    { t: 'h2', id: 'what-it-is', text: 'What is Google tag gateway?' },
    {
      t: 'p',
      text: 'Normally, your page asks googletagmanager.com for the tag, and the tag reports back to Google directly. With the gateway on, the page asks your own domain, and measurement goes through your domain on its way to Google. Your CDN, such as Cloudflare, passes it along in the background.',
    },
    {
      t: 'figure',
      kind: 'gateway-route',
      caption: 'The same visit with and without the gateway. `/metrics` is only an example: you choose the path.',
    },
    {
      t: 'p',
      text: 'The full name is Google tag gateway for advertisers. Older guides call it first-party mode. Google says only some measurement requests take the new route, so seeing a few that still go straight to Google does not mean the setup failed.',
    },

    { t: 'h2', id: 'worth-it', text: 'Is it worth it? What the 11% really means' },
    {
      t: 'p',
      text: 'Google reports an 11% uplift in signals for advertisers who turned it on. That number gets repeated as if it meant 11% more sales. It does not. The footnote says it compares how often the Google tag script loaded, with and without the gateway, over one week in April 2025.',
    },
    {
      t: 'p',
      text: 'So expect to see more of what was already happening, not more customers. That still matters: Google Ads bids on the conversions it can see. Just do not promise anyone 11% more revenue.',
    },
    {
      t: 'table',
      caption: 'Who should turn it on.',
      head: ['Your situation', 'Our advice'],
      rows: [
        ['You run Google Ads and your site is on Cloudflare', 'Yes. It is free and quick to undo.'],
        ['You only use Google Analytics', 'Worth doing, but not urgent.'],
        ['You use a cookie banner', 'Yes, with the automatic tag setup turned off.'],
        ['Your site does not use a CDN', 'Possible through a load balancer or web server, but you will want a developer.'],
      ],
    },

    { t: 'h2', id: 'before', text: 'What you need before you start' },
    {
      t: 'ul',
      items: [
        'A Google tag or Tag Manager container already working on the site.',
        'A domain that runs through Cloudflare. Cloudflare says the feature is free on every plan, and its requests do not count toward your usage.',
        'The right Cloudflare role: Super Administrator, Administrator or Zaraz Admin.',
        'A path your site does not use, for example `/metrics`. Do not pick one that already has a page.',
      ],
    },

    { t: 'h2', id: 'setup', text: 'How to set up Google tag gateway on Cloudflare' },
    {
      t: 'steps',
      items: [
        { title: 'Open it in Tag Manager', body: 'In your container, go to Admin, choose Google tag gateway, then Continue.' },
        { title: 'Scan your site', body: 'Enter your website address and select Scan. Confirm that Cloudflare is picked in the results.' },
        { title: 'Check the measurement path', body: 'Keep the suggested path, or type your own unused one.' },
        { title: 'Sign in to Cloudflare', body: 'Choose the domains you want, then select Complete setup. The status should change to Active.' },
        { title: 'Decide on "Set up tag"', body: 'This setting lives in Cloudflare, on the Google tag gateway page. If you use Consent Mode or a cookie banner, turn it off. The next section explains why.' },
      ],
    },
    {
      t: 'callout',
      kind: 'note',
      title: 'It covers every subdomain',
      text: 'The gateway applies to the whole domain, including shop. and staging. addresses. To leave one out, add a Cloudflare configuration rule that uses the "Disable Google tag gateway" setting.',
    },

    { t: 'h2', id: 'consent', text: 'The consent trap: tags that run before your banner' },
    {
      t: 'p',
      text: 'With automatic setup on, Cloudflare can add its own copy of your tag at the very top of the page. That is handy if you have no tag. If your site already sets consent, that copy gets in ahead of it.',
    },
    {
      t: 'p',
      text: 'We saw this on a live site in December 2026. The banner worked. Every tag in Tag Manager had the right consent settings. Visitors rejected cookies, and Google Ads still sent a page view on every page, because its copy of the tag started before it had been told the answer was no.',
    },
    {
      t: 'figure',
      kind: 'gateway-consent',
      caption: 'What happens on the next page after a visitor has rejected cookies. The tags are the same. Only the order changes.',
    },
    {
      t: 'callout',
      kind: 'warn',
      title: 'Google says this too, in the small print',
      text: 'Near the end of its Cloudflare guide: "If you use consent mode, you must turn off automated script set up." It is easy to miss, because the same page recommends the setting for first-time setups.',
    },
    { t: 'h3', text: 'How to fix it' },
    {
      t: 'ol',
      items: [
        'In Cloudflare, open the Google tag gateway page, pick your domain and turn off "Set up tag". The gateway itself can stay on.',
        'Point your own tag at your new path. With automatic setup off, a page that still asks googletagmanager.com for the tag skips the gateway. The guided option in Tag Manager gives you the exact snippet.',
        'Keep your consent defaults above that tag. Our guide to [setting up Consent Mode v2](/blogs/google-consent-mode-v2-in-3-steps) has the code and the order.',
      ],
    },
    {
      t: 'p',
      text: 'If you have a developer, there is a useful safety net. This moves your consent default to the front of the queue, so a tag that something else added still reads it first.',
    },
    {
      t: 'code',
      lang: 'javascript',
      caption: 'Put this straight after your consent default, as high in <head> as you can.',
      code: `gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied'
});

// Something may have queued a tag before us.
// If it has not started yet, let consent go first.
var queue = window.dataLayer;
if (queue.length > 1 && !window.google_tag_manager) {
  queue.unshift(queue.pop());
}`,
    },
    {
      t: 'p',
      text: 'It only helps while the other tag is still loading, so treat it as a backup and not as the fix.',
    },

    { t: 'h2', id: 'verify', text: 'How to check that it works' },
    { t: 'h3', text: 'Check the gateway' },
    {
      t: 'ol',
      items: [
        'Open Google Tag Assistant and connect your website.',
        'Click through a few pages so that your tags fire.',
        'Go to Summary, then Output, then Hits Sent. The hits should go to your own path.',
      ],
    },
    { t: 'h3', text: 'Check consent' },
    {
      t: 'ol',
      items: [
        'Open your site in a private window and reject cookies.',
        'Open the browser’s developer tools, choose the Network tab, and load another page.',
        'Filter for `doubleclick`, then for `ccm/collect`. If a Google Ads page view shows up after a refusal, look at what started it.',
        'In the Elements tab, search for `google_tags_first_party`. In our test, that text marked the copy Cloudflare had added.',
      ],
    },
    {
      t: 'callout',
      kind: 'tip',
      title: 'Not every request is a problem',
      text: 'With advanced Consent Mode, Google tags may send cookieless signals after a refusal. That is by design. What you should not see is an advertising cookie such as `_gcl_au`.',
    },

    { t: 'h2', id: 'server-side', text: 'Tag gateway or server-side tagging?' },
    {
      t: 'p',
      text: 'They solve different problems. The gateway changes where your tags load from. Server-side tagging gives you a server of your own, where you can change, filter or forward data before anyone else gets it.',
    },
    {
      t: 'table',
      caption: 'The practical difference.',
      head: ['', 'Tag gateway', 'Server-side tagging'],
      rows: [
        ['Cost', 'Free on Cloudflare', 'You pay for a server'],
        ['Upkeep', 'Almost none', 'Ongoing'],
        ['Works with', 'Google tags', 'Google, Meta and others'],
        ['Control over the data', 'Little', 'A lot'],
        ['Best for', 'Most small businesses', 'Larger ad budgets, several platforms'],
      ],
    },
    {
      t: 'p',
      text: 'Start with the gateway. Google recommends using both for the most durable setup, but the second step only pays off once your ad spend justifies running a server.',
    },

    { t: 'h2', id: 'faq', text: 'Questions we get asked' },
    {
      t: 'faq',
      items: [
        { q: 'Is Google tag gateway free?', a: 'On Cloudflare, yes, on every plan. Cloudflare also says these requests do not count toward usage of its other products. Other CDNs and cloud providers may charge for traffic.' },
        { q: 'Does Google tag gateway replace a cookie banner?', a: 'No. It changes how tags are delivered, not whether you may use them. You still need consent wherever the law asks for it.' },
        { q: 'Do I have to change the code on my site?', a: 'Not with the automated setup. With the guided setup, or with "Set up tag" turned off, you need to point your existing tag at your new path.' },
        { q: 'Does it work without Cloudflare?', a: 'Yes. Google has guides for Akamai, Fastly, Amazon CloudFront and Google Cloud, and a self-service route for other CDNs, load balancers and web servers.' },
        { q: 'How do I turn it off?', a: 'In Tag Manager, open Google tag gateway, click Configure, then Delete. This turns it off for every domain on that container. If you changed your tag to use the new path, change it back first, or it will stop reporting.' },
      ],
    },

    { t: 'h2', id: 'wrap', text: 'The short version' },
    {
      t: 'p',
      text: 'Turn it on, because it is free and your ads will see more of what they bring in. Turn the automatic tag setup off if you have a cookie banner. Then reject your own cookies and watch what your site sends. If you would like someone to do that check for you, it is part of our [data and analytics work](/services/data-analytics).',
    },
    {
      t: 'sources',
      title: 'Primary sources',
      items: [
        { label: 'Google: Set up the gateway in Tag Manager with Cloudflare', url: 'https://support.google.com/tagmanager/answer/16061641', note: 'the setup steps' },
        { label: 'Google: Set up the gateway in the Google tag with Cloudflare', url: 'https://support.google.com/google-ads/answer/16061406', note: 'includes the Consent Mode note' },
        { label: 'Google: the 11% announcement', url: 'https://support.google.com/google-ads/answer/16214371', note: 'read the footnote' },
        { label: 'Cloudflare: Google tag gateway', url: 'https://developers.cloudflare.com/google-tag-gateway/', note: 'pricing, roles and subdomains' },
      ],
    },
  ],
}
