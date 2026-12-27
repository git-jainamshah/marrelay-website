# Analytics

Every event goes through `dlPush` in `datalayer.js`. Nothing else may push to `window.dataLayer`, except the consent
events (`lib/consent.ts`) and `admin_login`. Google Tag Manager reads these events; the site never calls GA4, Google Ads,
Meta or OpenAI itself.

Add `?dl_debug=1` to any page to print each event in the browser console.

## Files

| File | What it does |
|---|---|
| `datalayer.js` | The one way in. Adds the shared fields, keeps `page_view` first, clears old ecommerce data, removes private values from addresses. |
| `events.js` | One helper per event. |
| `AutoTrack.tsx` | Page views, scrolling, engaged visits and all clicks. |
| `ViewItem.tsx`, `ViewItemList.tsx`, `seen.ts` | Service page views, service lists and forms, counted when on screen. |
| `service-catalog.js` | The five services as GA4 items, and the value of a lead for each budget. |
| `traffic-identification.js` | Where a visit came from: ad click ids, UTMs, channel, landing page. Also saved with each lead. |
| `identity.js`, `storage.js` | Visitor and visit ids. Written only when the visitor's cookie choice allows it. |
| `hash.js` | SHA-256 of contact details for enhanced conversions. Plain details never reach the dataLayer. |

## Events

| Event | When | Own fields |
|---|---|---|
| `page_view` | Each page, first load and moves inside the site | `page_view_number` |
| `scroll_depth` | 25, 50, 75, 90%, once each per page | `percent_scrolled` |
| `engaged_visit` | Once a visit: 10 seconds in view, or a second page | `trigger_reason`, `engagement_time_msec` |
| `navigation_click` | Header and footer links | `nav_label`, `nav_url`, `nav_group`, `nav_location` |
| `menu_open` | A menu opens | `menu_name` |
| `cta_click` | Any button-style link or button, except a form's send button | `cta_text`, `cta_destination`, `cta_location`, `cta_type` |
| `link_click` / `outbound_click` | Text links on this site / to another site | `link_url`, `link_text`, `link_domain` |
| `contact_click` | Email or phone link | `contact_method`, `contact_location` |
| `social_click` | A social profile | `platform` |
| `site_search` / `site_search_select` | Search / a result opened | `search_term`, `results_count`, `selected_url`, `result_position` |
| `blog_view`, `blog_read_progress`, `blog_read_complete`, `blog_share` | Articles | see `components/blog/ArticleClient.tsx` |
| `case_study_interaction` | A demo on a case study | `widget`, `action`, `interaction_value` |
| `view_item_list` / `select_item` / `view_item` | Service list seen / service chosen / service page opened | `ecommerce` |
| `form_view` / `form_start` | Form on screen / first field used | `form_id`, `form_type` |
| `form_error` / `form_failed` | A field needs fixing / we could not save it | `error_field_list` / `http_status` |
| `add_to_cart` | A service is ticked | `ecommerce` |
| `begin_checkout` | A complete enquiry is sent, just before it is saved | `ecommerce`, `form_type` |
| `generate_lead` | The enquiry is saved. **The conversion.** | `lead_id`, `value`, `currency`, `services_list`, `budget`, `timeline`, `lead_type` |
| `purchase` | Straight after `generate_lead`: the same lead as revenue. Do not count both as conversions. | `ecommerce` |
| `form_sent` | Job interest or data deletion form saved. Not a lead. | `form_id`, `form_type` |
| `job_apply` | "Apply now" on a job | `job_id`, `job_title`, `apply_method` |
| `consent_loaded` / `consent_update` | Cookie choice known / changed | `consent_groups`, `consent_region`, `consent_gpc` |

Shared fields on every event: `event_id` (unique, use it as the Meta event id), `event_time`, `environment`, `page_*`,
`device_type`, `consent_*`, visitor and visit ids, `first_*` and `session_*` traffic source. Ad click ids and hashed
contact details appear only when the visitor allows marketing.

## Rules

- A conversion needs a saved lead: no lead id, no `generate_lead`.
- New event: add a helper in `events.js`, a row here, and a tag in Tag Manager.
- Nothing is sent from the admin's photo editor.
