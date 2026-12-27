# Social media: how it runs, and how to connect it

Admin > Marketing > **Social posts**. One approved post a day goes to LinkedIn, Facebook and Instagram at about
9 am Toronto time (10 am in summer; on Vercel's free plan it can be up to an hour later). Nothing goes out unapproved.

| Automatic | By a person |
|---|---|
| Drawing the graphic from the headline | Approving each post, or all at once |
| Posting to the three networks, once each | Writing replies (comments from Facebook and Instagram are listed in the admin) |
| Tracking visits and leads for every post | Liking, commenting on and following other people |
| An email if a post does not go out | Direct messages |

**Why the right column stays manual.** LinkedIn bans bots that like, comment, follow or message, and Meta bans fake
engagement. Both restrict accounts for it. A restricted handle costs far more than fifteen minutes a day.

## Start

1. Connect the networks below. Any one of them is enough to begin; untick the others on each post.
2. Social posts > **Load the starter posts**: 20 weekday drafts, written from our own journal and pricing.
3. Read them, change what does not sound like you, and approve.

## Connect (Vercel > Settings > Environment Variables, Production only, then redeploy)

| Variable | What it is |
|---|---|
| `CRON_SECRET` | Any long random text. Lets Vercel, and nobody else, start the daily post. |
| `INSTAGRAM_ACCESS_TOKEN` | Already used for the homepage feed. Needs more permissions, below. |
| `FACEBOOK_PAGE_ID` | Facebook Page > About > Page transparency. |
| `FACEBOOK_PAGE_TOKEN` | Only if the Instagram token does not also cover the Page. |
| `LINKEDIN_ACCESS_TOKEN` | Lasts 60 days. |
| `LINKEDIN_AUTHOR` | `urn:li:organization:NUMBER` for the company page, `urn:li:person:ID` for a personal profile. |
| `LINKEDIN_VERSION` | Optional. A `YYYYMM` API version, if LinkedIn says the built-in `202608` is retired. |

**Meta.** In the app that already feeds the homepage, generate a new token for the system user, with both the Page and the
Instagram account assigned to it, and these permissions: `instagram_basic`, `instagram_content_publish`,
`instagram_manage_comments`, `pages_show_list`, `pages_read_engagement`, `pages_read_user_content`, `pages_manage_posts`,
`pages_manage_engagement`. Switch the app to **Live**: posts made by an app in development are hidden from the public.

**LinkedIn.** The two routes need two separate apps (https://www.linkedin.com/developers/apps):
- *Personal profile:* on the app's Products tab add "Share on LinkedIn" and "Sign In with LinkedIn using OpenID Connect",
  then make a token with `openid`, `profile` and `w_member_social`. For `LINKEDIN_AUTHOR`, open
  `https://api.linkedin.com/v2/userinfo` with that token: the ID is the `sub` value.
- *Company page:* request the "Community Management API" from a new app linked to the company page **with no other
  products on it**: LinkedIn does not grant it to an app that already has some. The token needs `w_organization_social`.
  LinkedIn reviews this, so use the personal profile, or post by hand, while you wait.

The Client ID and Client Secret are not the access token, and this site needs neither. Never paste a secret or a token
into a chat or a file: the token goes only into Vercel.

The token tool is under Docs and tools > OAuth token tools. When a token runs out, the alert email says so.
Put a reminder in the calendar for day 55.

Test with one post: approve it, open it, **Post now**, and check it on each network.

## Fifteen minutes a day (this is what grows the handle)

1. **Answer** every comment on our posts, ideally the same day. A question back keeps it going.
2. **Comment** on five posts by people we would like to work with: Toronto founders, small business owners, local trades.
   Add something they can use. "Great post!" does nothing.
3. **Connect** with two or three of them on LinkedIn, with one line on why.
4. **Move** real interest to a call: "Happy to look at it properly, here is a link", with
   `https://www.marrelay.com/contact?utm_source=linkedin&utm_medium=social&utm_campaign=dm`.
5. **Friday:** share the week's best company post from your own profile, with a line of your own.

People follow people. The company page looks established; your personal profile will bring most of the conversations.

**Monthly:** look down the Posted list for leads, then visits. Write more of the top three and drop the bottom three. Expect the first
weeks to be quiet.

## Profile copy

**LinkedIn company tagline**
> Websites, data and marketing for one fixed price, agreed before we start. Toronto.

**LinkedIn company About**
> Hours climb. Our price does not.
>
> Marrelay is a small Toronto studio. We design, build and grow websites and digital products for startups and small
> businesses across Canada and the US, for a price agreed before the work starts.
>
> What you can count on: you talk to the people doing the work, you see a working demo every Friday, and everything is
> yours at the end. If we are the wrong fit, we say so on the first call.
>
> Web development. Data and analytics. SEO and ads. Social. Engineering and CAD.
>
> Book a free 30-minute call: marrelay.com/contact

**LinkedIn personal headline**
> Co-founder at Marrelay | Fixed-price websites, analytics and SEO for small businesses | Toronto

(Change the title if it is not right.)

**Instagram** (name field: `Marrelay | Web Studio Toronto`, because Instagram search reads the name)
> Websites, data and marketing
> One fixed price, agreed first
> A working demo every Friday
> Book a free call ↓

**Facebook intro**
> Fixed-price websites, data and marketing for small businesses. Toronto.

**Profile links**, so visits are counted:
- Instagram: `https://www.marrelay.com/?utm_source=instagram&utm_medium=social&utm_campaign=bio`
- Facebook: `https://www.marrelay.com/?utm_source=facebook&utm_medium=social&utm_campaign=bio`
- LinkedIn: `https://www.marrelay.com/?utm_source=linkedin&utm_medium=social&utm_campaign=bio`

**Artwork** is in `social-kit/`: profile picture, LinkedIn company and personal covers, Facebook cover, and Instagram
highlight covers (Prices, Work, Tips, Studio, Ask).

## Going back

- **A post's wording:** open it > Undo last edit (keeps the last ten).
- **Everything waiting:** Pause all turns approved posts back into drafts.
- **A published post** has to be deleted on the network itself.
- **The feature:** it is its own commit, so `git revert` removes it. Its data is one table, `social_posts`, that nothing else uses.

## Code

`lib/social-types.ts` (shared), `lib/social-starter.ts` (starter posts), `lib/social-posts.ts` (queue),
`lib/social-card.tsx` (graphics), `lib/social-publish.ts` (the networks), `app/api/cron/social` (daily run, `vercel.json`).
Post ids become `utm_campaign`, which is how visits and leads are matched. Only the live site can post; QA, dev and previews cannot.
