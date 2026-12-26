# Environments: production, QA, dev

One Vercel project, three branches. **Production has its own database; QA and dev
share a second one.** Production data can never reach QA/dev or vice versa.

| | Production | QA | DEV |
|---|---|---|---|
| Branch | `main` | `qa` | `dev` |
| URL | www.marrelay.com | qa.marrelay.com | dev.marrelay.com |
| Database | `web-database` (`ep-hidden-dust-…`) | `marrelay-qa` (`ep-noisy-rain-…`) | same as QA |
| Reads env var | `DATABASE_URL` | `QA_DATABASE_URL` | `DEV_DATABASE_URL` |
| `NEXT_PUBLIC_APP_ENV` | *(unset)* | `qa` | `dev` |
| Indexed by Google | Yes | **No** | **No** |
| Admin banner | none | amber "QA" | blue "Development" |

Everything defaults to production: `NEXT_PUBLIC_APP_ENV` is unset there, so the
live site behaves exactly as it always has.

**QA and dev cannot silently fall back to production.** If `QA_DATABASE_URL` or
`DEV_DATABASE_URL` is ever missing, that environment throws an error instead of
connecting to the production database.

---

## Promotion flow

```
work/*  ──►  dev  ──►  qa  ──►  main
 build      try it    pre-prod   live
            fast      sign-off
```

```bash
# 1. Build on dev
git checkout dev && git pull
#    ...make changes...
git commit -am "what changed" && git push        # dev.marrelay.com updates

# 2. Promote to QA for final checks
git checkout qa && git pull && git merge dev && git push

# 3. Publish to production once QA looks right
git checkout main && git pull && git merge qa && git push
```

Each promotion is a fast-forward merge - same code, just moving forward. Nothing
is rebuilt or re-tested from scratch, so what you signed off on in QA is exactly
what goes live.

Since dev and QA share a database, data you create on dev shows up on QA. That
is intentional: it means QA is testing against realistic content rather than an
empty shell.

---

## Copying production data into QA

QA starts empty. To load a snapshot of real production data:

### One-time setup (macOS)

```bash
brew install libpq
echo 'export PATH="/opt/homebrew/opt/libpq/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
pg_dump --version        # should print 16.x or newer
```

(Intel Macs: the path is `/usr/local/opt/libpq/bin`.)

### Run the copy

```bash
cd "~/Documents/Jainam Personal Projects/Marrelay"

./scripts/clone-db.sh \
  "postgresql://…@ep-hidden-dust-auihsu8i-pooler.c-10.us-east-1.aws.neon.tech/neondb?sslmode=require" \
  "postgresql://…@ep-noisy-rain-aukihy4w-pooler.c-10.us-east-1.aws.neon.tech/neondb?sslmode=require"
```

First argument is the **source** (production), second is the **target** (QA).
Get both connection strings from Vercel → Storage → the database → `.env.local`
tab → Show secret.

The script refuses to run if the two are the same database, refuses targets that
look like production, and makes you type the target host to confirm. It prints
row counts at the end so you can see it worked.

Re-run it any time you want to refresh QA with current production data - it
replaces the target completely.

> The copy contains real customer leads. QA is publicly reachable, so either
> treat QA access as carefully as production, or delete the leads in the QA
> admin once you have finished testing.

### If you would rather not install anything

Log into qa.marrelay.com/admin and it creates an empty schema plus a fresh admin
user on first boot. You lose the real data but get a clean environment
immediately, which is fine for testing features that do not depend on existing
records.

---

## Admin logins are shared with QA/dev

One password, everywhere. When production changes the `users` table it applies
the same change to the QA/dev database, so anyone who can sign in to the
production admin can sign in to qa/dev with the identical email and password.
Nobody has to be set up twice.

Synced automatically on every one of these:

| On production | Effect on qa/dev |
|---|---|
| Add a user | Same account and temp password work there |
| Change a role | Role changes there |
| Revoke access | Revoked there, and their session is destroyed |
| Restore access | Restored there |
| Reset password | New temp password works there |
| Edit name or email | Renamed there, no duplicate left behind |
| User changes own password | New password works there |

Direction is one way, production → qa/dev, and only the `users` table. Leads,
invoices and settings stay isolated. QA/dev never write to production.

### Setup

In Vercel, add `SYNC_USERS_DATABASE_URL` to the **production** environment only,
set to the **QA** database connection string (`ep-noisy-rain-…`):

```
postgresql://…@ep-noisy-rain-aukihy4w-pooler.c-10.us-east-1.aws.neon.tech/neondb?sslmode=require
```

That is deliberately the reverse of what you might expect: production holds a
QA credential, not the other way round. If qa/dev were ever compromised it has
no route back into production.

On the next production deploy every existing user is pushed across
automatically, so there is nothing to run by hand.

### Notes

- **qa/dev can still have their own local accounts.** They are untouched by the
  sync; only emails that exist on production are overwritten.
- **Matched on email, never on id.** The two databases have separate id
  sequences and will never line up.
- **Best effort.** If qa/dev is unreachable the production change still succeeds
  and is logged. The next production cold start re-pushes the whole user list,
  so drift repairs itself.
- **Without `SYNC_USERS_DATABASE_URL`, syncing is simply off.**

> A production login is now also a qa/dev login, and qa/dev are publicly
> reachable by URL. Either enable Deployment Protection on those branches, or
> treat qa/dev access as production access.

---

## Analytics: QA and dev get their own

Container IDs come from the database, not from code. Because QA/dev use a
different database, they already read their own tracking configuration.

1. Create a new GTM container and GA4 property for non-production.
2. Enter it at **qa.marrelay.com/admin → Website → Tracking & SEO**.

Production's container is untouched. Every dataLayer event also carries
`environment` (`production` / `qa` / `dev`), so you can add a trigger exception
in production GTM on `environment != "production"` to drop stray hits.

---

## Schema changes

Tables are created idempotently on boot (`ensureDb()` in `lib/admin/db.ts`) and
migrations are `ADD COLUMN IF NOT EXISTS`. A new column appears in each
environment the first time that environment runs the new code. Add migrations to
the `alters` array in that file - never as a manual one-off `ALTER`, or the
environments will drift.

---

## Verifying isolation

1. Open `qa.marrelay.com/admin` - the amber ribbon should read
   `db: ep-noisy-rain-…`, not `ep-hidden-dust-…`. This is the single most
   important check.
2. Submit a test lead on qa.marrelay.com. It must appear in the QA admin and
   **not** in production's.
3. `curl -I https://qa.marrelay.com` → expect `x-robots-tag: noindex, …`
4. `curl https://qa.marrelay.com/robots.txt` → expect `Disallow: /`
5. `curl -I https://www.marrelay.com` → expect **no** `x-robots-tag`, confirming
   production is still fully indexable.

---

## Access

Vercel Authentication is off, so qa/dev are publicly reachable by URL - required
for teammates without Vercel accounts. They are hard-blocked from search engines,
and the admin panel still requires a login. To lock them down again: Settings →
Deployment Protection → Require Log In (note: password protection needs a Pro
plan).

---

## Rollback

Production is unaffected by all of this. To remove the environments: delete the
`qa`/`dev` domains, delete the branch-scoped variables, optionally delete the
branches. Production keeps running throughout.

## Instagram feed ("From the studio")

The homepage and the Social page show the three newest posts from the studio's
Instagram through Instagram's official API (`lib/instagram.ts`). Until this is
set up, or if Instagram is unavailable, the same frames show our own photographs
and link to the profile. Adding the token is the only step: no code change.

1. The Instagram account must be a Professional one (Business or Creator).
2. In https://developers.facebook.com open the app (owned by the business
   portfolio), use case "Manage messaging & content on Instagram" > Customize >
   "API setup with Unified login". Create a configuration, then under "Generate
   access tokens" add the account as an Instagram Tester, accept the invite in
   Instagram, and generate a token. The site only needs `instagram_basic`.
   App Review is not needed for our own account.
3. In Vercel > Settings > Environment Variables add it as
   `INSTAGRAM_ACCESS_TOKEN` (mark it Sensitive), then redeploy.

If Meta asks for a data deletion address: choose "Data deletion instructions URL"
and give `https://www.marrelay.com/data-deletion`.

Visitors never call Instagram: the server asks about twice an hour and shares the
answer. If Instagram fails, the last good posts (`instagram_last` in the settings
table) stay up until their file addresses expire.

Unified login tokens expire only if the configuration says so; if one stops
working, generate a new one. Older "Instagram login" tokens (starting `IG`) last
60 days: the site renews those weekly and keeps the newest in the settings table
(`instagram_token`). Setting a new value in Vercel replaces it.

## Cookie consent (replaces Cookiebot)

| Region | Who | Before a choice | Banner |
|---|---|---|---|
| `global` | US, Canada and the rest of the world | on | Accept / Reject / Settings |
| `california` | California | on | Accept / Do Not Sell or Share / Settings |
| `quebec` | Quebec | off | Accept / Reject / Choose (French if the browser is) |
| `gdpr` | EU, EEA, UK, Switzerland, or location unknown | off | Accept / Reject / Choose |

- Code: `lib/consent-region.ts` (countries), `middleware.ts` (sets `mr_region`),
  `lib/consent.ts` (rules, choice, cookie list), `components/consent/Consent.tsx`
  (banner), `analytics/storage.js` (our own analytics keys), `/cookies` (policy).
- **Preview a region** anywhere except production: add `?consent_region=quebec`
  (or `california`, `gdpr`, `global`) to any address; `&gpc=1` adds the privacy
  signal. `?consent_region=auto` goes back to your real location.
- Global Privacy Control turns marketing off in every region. Accept leaves
  marketing off too; only the Marketing switch in settings overrides the signal.
- Switching something off reloads the page, because a script that has already
  loaded cannot be unloaded. Switching on does not reload.
- Tag Manager loads at once where cookies are on by default, at the yes elsewhere.
- The text on `/cookies` is edited in Admin > Legal. The list of cookies is in
  `CONSENT_GROUPS`; update it whenever a new tag is added in Tag Manager.
- Every tag in GTM-TSWKGPH9 already has "Require additional consent" set (checked
  2026-12-26). Set it on every new tag too: `ad_storage` for ads,
  `analytics_storage` for analytics. It is what separates the two switches.

Data layer, for triggers and variables in Tag Manager:

| Event | When | Fields |
|---|---|---|
| `consent_loaded` | every page, before Tag Manager | `consent_region`, `consent_model` (`opt_in`/`opt_out`), `consent_gpc`, `consent_decided`, `consent_analytics`, `consent_marketing`, `consent_groups` |
| `consent_update` | each choice | the same choice fields plus `consent_source` (`accept`, `reject`, `settings`, `do_not_sell`) |

`consent_groups` uses OneTrust's codes, e.g. `,C0001,C0002,C0004,`: necessary,
analytics, marketing. Google Consent Mode v2 gets the same state through
`consent default` and `consent update`.

Tag Manager change for leaving Cookiebot (one container for all environments):

1. Create a Data Layer Variable named `consent_manager`.
2. Create a Consent Initialization trigger that fires on some events: when
   `consent_manager` equals `marrelay`.
3. Open the Cookiebot tag and add that trigger as an exception, next to the
   "admin" one it already has. Preview, then publish.

The old site keeps Cookiebot, the new one uses its own banner, and rolling back
needs no change in Tag Manager. Once this is live in production, delete the
Cookiebot tag and cancel the plan.

## Jobs, applicants and the site map

- Jobs are managed in Admin > Careers > Job postings, and people who fill in the careers form are in
  Applicants. Both live in their own tables (`jobs`, `job_applicants`), created on first use.
- The test jobs in `lib/careers.ts` fill the careers page until the first job is added. They never show on the
  live site.
- Every page is listed once, in `lib/site-pages.ts`. The search sitemap and Admin > Website > Site map both read
  it. Add new pages there.
- Branch previews on Vercel use the **live** database. The admin shows a red ribbon there: saving changes the real site.

## Version history

Admin > Settings > Version history (`/admin/versions`, admins only) replaces the old `/site-vc` dashboard and its
`VC_ADMIN_PASSWORD`, which can be deleted from Vercel once this version is live.

- **Website versions** come from GitHub, using the repository name Vercel supplies. Going back is done with Vercel's
  Instant Rollback; the screen gives the steps for each version. It never changes git.
- **Content changes** list every saved copy of the settings, and any copy can be restored.
- `GITHUB_TOKEN` (fine-grained, read-only "Contents" and "Deployments" on this repository) is optional while the
  repository is public and required once it is private.
