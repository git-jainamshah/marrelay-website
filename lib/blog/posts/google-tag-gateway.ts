import type { Post } from '../types'

export const googleTagGateway: Post = {
  slug: 'google-tag-gateway-setup-guide',
  title: 'Google Tag Gateway: What It Does, How to Set It Up, and the Consent Trap',
  cardTitle: 'Google Tag Gateway, Explained',
  seoTitle: 'Google Tag Gateway: Setup Guide and Consent Fix',
  excerpt:
    'It works with Cloudflare, Akamai, Fastly, CloudFront and more, and one switch in it can make Google Ads ignore your cookie banner. How to get the benefit without the problem.',
  brief: [
    'It loads your Google tags from your own domain, so fewer of them get lost.',
    'It works on Cloudflare, Akamai, Fastly, CloudFront, Google Cloud and other setups.',
    'If you use a cookie banner, turn the automatic tag setup off, then test a refusal.',
  ],
  description:
    'What Google tag gateway does and how to set it up in GTM on Cloudflare, Akamai, Fastly, CloudFront or Google Cloud, without breaking Consent Mode.',
  category: 'Analytics',
  date: '2026-12-28',
  readMinutes: 10,
  author: { name: 'Marrelay', role: 'Digital studio, Toronto' },
  tags: ['Google tag gateway', 'GTM', 'Cloudflare', 'CDN', 'Google Ads', 'Consent Mode v2'],
  seedViews: 260,
  blocks: [
    {
      t: 'lead',
      text: 'Google tag gateway serves your Google tags from your own website address instead of from Google. It works through the CDN, load balancer or web server you already have, and on Cloudflare it is free. It is worth having. But if your site has a cookie banner, one switch can let Google Ads run before your visitor’s choice is known, and nothing warns you.',
    },

    { t: 'h2', id: 'what-it-is', text: 'What is Google tag gateway?' },
    {
      t: 'p',
      text: 'Normally, your page asks googletagmanager.com for the tag, and the tag reports back to Google directly. With the gateway on, the page asks your own domain, and measurement goes through your domain on its way to Google. Your CDN, load balancer or web server passes it along in the background.',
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
    {
      t: 'callout',
      kind: 'note',
      title: 'Google’s own guide',
      text: 'Google keeps the official documentation at [Google tag gateway for advertisers](https://developers.google.com/tag-platform/tag-manager/gateway). Screens and steps change, so keep it open while you work.',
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
        ['Your site is on another CDN', 'Yes, if you run ads. Check what your CDN charges for traffic.'],
        ['Your site does not use a CDN', 'Possible through a load balancer or web server, but you will want a developer.'],
      ],
    },

    { t: 'h2', id: 'before', text: 'What you need before you start' },
    {
      t: 'ul',
      items: [
        'A Google tag or Tag Manager container already working on the site.',
        'A platform your site already runs through: Cloudflare, Akamai, Fastly, Amazon CloudFront, Google Cloud, or another CDN, load balancer or web server.',
        'Admin access to that platform, and permission to publish in Tag Manager. If someone else looks after your hosting, have them with you.',
        'A path your site does not use, for example `/metrics`. Everything on that path is sent to Google, so do not pick one that already has a page.',
      ],
    },

    { t: 'h2', id: 'setup', text: 'How to set up Google tag gateway in Tag Manager' },
    {
      t: 'p',
      text: 'The gateway is not a Cloudflare feature. Cloudflare is one of several ways to run it, and they all start on the same screen.',
    },
    {
      t: 'steps',
      items: [
        { title: 'Open Google tag gateway', body: 'In your Tag Manager container, go to Admin, choose Google tag gateway, then Continue.' },
        { title: 'Scan your site', body: 'Type your website address and select Scan. Tag Manager works out which platform you are on. If it cannot tell, pick yours from the list.' },
        { title: 'Connect your platform', body: 'Sign in when asked, check the measurement path and choose your domains. This is where the platforms differ, so use the steps for yours below.' },
      ],
    },
    {
      t: 'shot',
      src: '/assets/blog/gtm-gateway-platforms.png',
      small: '/assets/blog/gtm-gateway-platforms-sm.png',
      w: 1240,
      h: 866,
      alt: 'The Check compatibility step in Google Tag Manager, with a box to scan your site and a list of platforms: Akamai, Amazon CloudFront, Cloudflare, Fastly and Google Cloud Load Balancer.',
      caption: 'Step 2 in Tag Manager. Scan your site, or pick your platform yourself. Screen as of December 2026.',
    },
    { t: 'h3', text: 'Pick your platform' },
    {
      t: 'platforms',
      label: 'Platform',
      items: [
        {
          name: 'Cloudflare',
          need: 'the Super Administrator, Administrator or Zaraz Admin role.',
          steps: [
            'Sign in to Cloudflare from Tag Manager.',
            'Keep the suggested measurement path, or type your own unused one.',
            'Choose your domains and select Complete setup. The status should change to Active.',
            'In Cloudflare, open the Google tag gateway page and decide on "Set up tag". With a cookie banner, turn it off.',
          ],
          note: 'Free on every plan. It covers every subdomain, including staging. To leave one out, add a configuration rule with "Disable Google tag gateway".',
          guide: { label: 'Google’s Cloudflare guide', url: 'https://support.google.com/tagmanager/answer/16061641' },
        },
        {
          name: 'Akamai',
          need: 'an Akamai account with administrative permissions.',
          steps: [
            'Select Sign into Akamai, then Authorize in the window that opens.',
            'Choose the domains to turn on, up to 100 at a time.',
            'Select Complete setup.',
            'Open Configure, then View in Akamai, to see the change on their side.',
          ],
          note: 'No feature fee, but the extra traffic counts toward your Akamai plan. With Consent Mode, turn off the automated script setup here too.',
          guide: { label: 'Google’s Akamai guide', url: 'https://support.google.com/google-ads/answer/16698389' },
        },
        {
          name: 'Fastly',
          need: 'a Fastly account that can grant Google access. This connection is in beta.',
          steps: [
            'Select Sign into Fastly.',
            'Confirm the measurement path. Tag Manager then checks that the route works.',
            'Choose your domains, select Done, then Complete setup.',
            'Wait for the status to change to Active.',
          ],
          note: 'It supports one Google tag setup, so keep all your tags in one container. If the setup fails here, try it from the Fastly side.',
          guide: { label: 'Google’s Fastly guide', url: 'https://support.google.com/tagmanager/answer/16923354' },
        },
        {
          name: 'Amazon CloudFront',
          need: 'access to the AWS account, and Chrome with the Tag Assistant extension.',
          steps: [
            'Select Set up with Tag Assistant, then Do it for me.',
            'Sign in to AWS and click the distribution for your website.',
            'Let Tag Assistant fill in the new origin, then select Create Origin.',
            'Let it fill in the new behavior, then select Create Behavior.',
            'When the health check passes, copy the new tag and use it to replace the old one on every page.',
          ],
          note: 'You replace the tag yourself, so you also decide where it goes. Put it below your consent defaults.',
          guide: { label: 'Google’s CloudFront guide', url: 'https://support.google.com/google-ads/answer/17133552' },
        },
        {
          name: 'Google Cloud',
          need: 'the Google Tag Gateway Admin role, and a Global External Application Load Balancer.',
          steps: [
            'Choose Google Cloud Load Balancer, then Continue.',
            'Pick the Google Cloud project that holds your domains.',
            'Check the measurement path and the domains.',
            'Select Complete setup.',
          ],
          note: 'The gateway is free, but you still pay for normal load balancer use. The classic load balancer does not support it.',
          guide: { label: 'Google’s Google Cloud guide', url: 'https://support.google.com/google-ads/answer/16816376' },
        },
        {
          name: 'Other',
          need: 'a CDN, load balancer or web server that can route by path, and someone comfortable changing it.',
          steps: [
            'Choose an unused path, such as `/metrics`.',
            'Send that path to your tag’s own Google address. For a container called GTM-ABCDEF, that is `gtm-abcdef.fps.goog`.',
            'Open `yoursite.com/metrics/healthy`. It should say ok.',
            'Change the tag on your pages so that it loads from the new path.',
          ],
          note: 'Each container needs its own path. Google’s guide has the exact settings, including the location headers to pass on.',
          guide: { label: 'Google’s self-service guide', url: 'https://developers.google.com/tag-platform/tag-manager/gateway/setup-guide?setup=manual' },
        },
      ],
    },

    { t: 'h2', id: 'consent', text: 'The consent trap: tags that run before your banner' },
    {
      t: 'p',
      text: 'Some platforms can add the tag to your pages for you. On Cloudflare the setting is called "Set up tag". With it on, Cloudflare can add its own copy of your tag at the very top of the page. That is handy if you have no tag. If your site already sets consent, that copy gets in ahead of it.',
    },
    {
      t: 'p',
      text: 'We saw this on a live Cloudflare site in December 2026. The banner worked. Every tag in Tag Manager had the right consent settings. Visitors rejected cookies, and Google Ads still sent a page view on every page, because its copy of the tag started before it had been told the answer was no.',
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
      text: 'Near the end of its Cloudflare and Akamai guides: "If you use consent mode, you must turn off automated script set up." It is easy to miss, because the same page recommends the setting for first-time setups.',
    },
    { t: 'h3', text: 'How to fix it' },
    {
      t: 'ol',
      items: [
        'Turn the automatic tag setup off. In Cloudflare, open the Google tag gateway page, pick your domain and turn off "Set up tag". The gateway itself can stay on.',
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
    {
      t: 'shot',
      src: '/assets/blog/tag-assistant-hit.png',
      small: '/assets/blog/tag-assistant-hit-sm.png',
      w: 955,
      h: 319,
      alt: 'Tag Assistant hit details for a page view. The URL reads /metrics/g/collect, which is the site’s own path.',
      caption: 'What you want to see: the hit goes to `/metrics`, not to Google. Image: [Google](https://developers.google.com/tag-platform/tag-manager/gateway/setup-guide), cropped, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).',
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
        ['Cost', 'Free on Cloudflare, normal traffic costs elsewhere', 'You pay for a server'],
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
        { q: 'Is Google tag gateway free?', a: 'On Cloudflare, yes, on every plan. Cloudflare also says these requests do not count toward usage of its other products. Akamai has no feature fee and Google Cloud has no gateway fee, but the traffic itself counts as normal usage on both.' },
        { q: 'Does Google tag gateway replace a cookie banner?', a: 'No. It changes how tags are delivered, not whether you may use them. You still need consent wherever the law asks for it.' },
        { q: 'Do I have to change the code on my site?', a: 'Not with the automated setup. With the guided setup, or with "Set up tag" turned off, you need to point your existing tag at your new path.' },
        { q: 'Does it work without Cloudflare?', a: 'Yes. Tag Manager also connects to Akamai, Fastly, Amazon CloudFront and Google Cloud. For other CDNs, load balancers and web servers there is a self-service setup.' },
        { q: 'How do I turn it off?', a: 'In Tag Manager, open Google tag gateway, click Configure, then Delete. This turns it off for every domain on that container. If you changed your tag to use the new path, change it back first, or it will stop reporting.' },
      ],
    },

    { t: 'h2', id: 'wrap', text: 'The short version' },
    {
      t: 'p',
      text: 'Turn it on, because it costs little or nothing and your ads will see more of what they bring in. Turn the automatic tag setup off if you have a cookie banner. Then reject your own cookies and watch what your site sends. If you would like someone to do that check for you, it is part of our [data and analytics work](/services/data-analytics).',
    },
    {
      t: 'sources',
      title: 'Primary sources',
      items: [
        { label: 'Google: tag gateway documentation', url: 'https://developers.google.com/tag-platform/tag-manager/gateway', note: 'the official starting point' },
        { label: 'Google: Set up the gateway in Tag Manager with Cloudflare', url: 'https://support.google.com/tagmanager/answer/16061641', note: 'the setup steps' },
        { label: 'Google: Set up the gateway in the Google tag with Cloudflare', url: 'https://support.google.com/google-ads/answer/16061406', note: 'includes the Consent Mode note' },
        { label: 'Google: the 11% announcement', url: 'https://support.google.com/google-ads/answer/16214371', note: 'read the footnote' },
        { label: 'Cloudflare: Google tag gateway', url: 'https://developers.cloudflare.com/google-tag-gateway/', note: 'pricing, roles and subdomains' },
      ],
    },
  ],
}
