/**
 * =====================================================================
 * MARRELAY ANALYTICS - EVENT HELPERS
 * =====================================================================
 * Named helpers for every tracked event. All go through dlPush (base params
 * are added automatically, and the previous ecommerce object is cleared).
 * Conversions carry hashed contact details in user_data, only with consent.
 * =====================================================================
 */

import { dlPush, marketingAllowed } from './datalayer.js'
import { setUserId } from './identity.js'
import { buildUserData, splitName } from './hash.js'
import {
  CURRENCY, leadValue, buildItems, itemForService, allServiceItems, serviceId,
} from './service-catalog.js'

/* ---------------- engagement & navigation ---------------- */

export function trackPageView(extra = {}) {
  dlPush('page_view', { funnel_step: 'page_view', ...extra })
}

export function trackScrollDepth(percent) {
  dlPush('scroll_depth', { percent_scrolled: percent })
}

export function trackEngagedVisit(reason, engagementMs) {
  dlPush('engaged_visit', { trigger_reason: reason, engagement_time_msec: engagementMs })
}

export function trackNav({ label, url, group, location }) {
  dlPush('navigation_click', { nav_label: label, nav_url: url, nav_group: group || '', nav_location: location || 'header' })
}

export function trackMenuOpen(name) {
  dlPush('menu_open', { menu_name: name })
}

export function trackCta({ text, destination, location, type }) {
  dlPush('cta_click', { cta_text: text, cta_destination: destination || '', cta_location: location || '', cta_type: type || 'button' })
}

export function trackLinkClick({ url, text, domain, outbound }) {
  dlPush(outbound ? 'outbound_click' : 'link_click', { link_url: url, link_text: text || '', link_domain: domain || '', outbound: !!outbound })
}

/** An email or phone link was tapped. */
export function trackContact(method, location) {
  dlPush('contact_click', { contact_method: method, contact_location: location || '' })
}

/** "Apply now" on a job. */
export function trackJobApply({ id, title, method }) {
  dlPush('job_apply', { job_id: id, job_title: title || '', apply_method: method })
}

export function trackSocial(platform) {
  dlPush('social_click', { platform })
}

/** Fired when a visitor performs a site search (debounced on the query). */
export function trackSiteSearch(term, resultsCount) {
  dlPush('site_search', { search_term: term, results_count: resultsCount })
}
/** Fired when a visitor opens one of the search results. */
export function trackSiteSearchSelect(term, url, position, resultsCount) {
  dlPush('site_search_select', { search_term: term, selected_url: url, result_position: position, results_count: resultsCount })
}

export function trackCaseStudyInteraction({ widget, action, value }) {
  dlPush('case_study_interaction', { widget, action, interaction_value: value != null ? value : '' })
}

/* ---------------- lead funnel (steps) ---------------- */

export function trackFormView({ formId, formType, location }) {
  dlPush('form_view', { funnel_step: 'form_view', form_id: formId, form_type: formType, form_location: location || '' })
}

export function trackFormStart({ formId, formType }) {
  dlPush('form_start', { funnel_step: 'form_start', form_id: formId, form_type: formType })
}

export function trackFormError({ formId, formType, errorFields }) {
  const list = errorFields || []
  // array for GTM/BigQuery + comma-string so it works as a GA4 custom dimension
  dlPush('form_error', { form_id: formId, form_type: formType, error_fields: list, error_field_list: list.join(',') })
}

/** The form was fine but we could not save it. */
export function trackFormFailed({ formId, formType, status }) {
  dlPush('form_failed', { form_id: formId, form_type: formType, http_status: status || 0 })
}

/** A form that is not a sales lead went through (job interest, data deletion). Never carries personal details. */
export function trackFormSent({ formId, formType }) {
  dlPush('form_sent', { form_id: formId, form_type: formType })
}

/* ---------------- GA4 ecommerce ---------------- */

export function trackViewItemList(listName, without) {
  const items = allServiceItems().filter((i) => i.item_id !== serviceId(without))
  dlPush('view_item_list', { ecommerce: { item_list_name: listName || 'Services', items } })
}

export function trackSelectItem(serviceKey, listName) {
  const item = itemForService(serviceKey)
  if (!item) return
  dlPush('select_item', { ecommerce: { item_list_name: listName || 'Services', items: [item] } })
}

export function trackViewItem(serviceKey) {
  const item = itemForService(serviceKey)
  if (!item) return
  dlPush('view_item', { ecommerce: { currency: CURRENCY, value: item.price, items: [item] } })
}

/** One service was ticked. Only that service is sent, not everything ticked so far. */
export function trackAddToCart(service) {
  const value = leadValue('')
  const items = buildItems([service], value)
  dlPush('add_to_cart', { ecommerce: { currency: CURRENCY, value, items } })
}

export function trackBeginCheckout(services, budget, formType) {
  const value = leadValue(budget)
  const items = buildItems(services, value)
  dlPush('begin_checkout', { funnel_step: 'begin_checkout', form_type: formType || '', ecommerce: { currency: CURRENCY, value, items } })
}

/* ---------------- conversion (generate_lead + purchase) ---------------- */

/**
 * Fire the lead conversion. Pushes BOTH generate_lead (clean conversion) and
 * purchase (revenue lens). PII is hashed client-side into user_data.
 *
 * @param {Object} [opts]
 * @param {string} [opts.name]
 * @param {string} [opts.email]
 * @param {string} [opts.phone]
 * @param {string[]} [opts.services]
 * @param {string} [opts.budget]
 * @param {string} [opts.timeline]
 * @param {string} [opts.formType]
 * @param {string} [opts.firstName] given name, as the form collected it
 * @param {string} [opts.lastName] family name, as the form collected it
 * @param {string} [opts.company]
 * @param {string} [opts.companyCountry]
 * @param {string} [opts.companyProvince]
 * @param {string} [opts.companyRemote]
 * @param {string} [opts.leadCountry] country when the form has no company block (name or ISO2)
 * @param {string} [opts.leadRegion] province/state when the form has no company block
 * @param {string} [opts.publicId]
 * @param {boolean} [opts.consent]
 * @returns {Promise<object>} the hashed user_data (also useful for the caller)
 */
export async function trackLead(opts = {}) {
  const {
    name, email, phone,
    services = [], budget, timeline,
    formType = 'contact', company,
    companyCountry, companyProvince, companyRemote,
    leadCountry, leadRegion,
    publicId, consent,
  } = opts
  // The forms now collect given and family name separately. Use what they sent
  // and only fall back to splitting a full name, which is a guess.
  const givenName = (opts.firstName || '').trim()
  const familyName = (opts.lastName || '').trim()
  const value = leadValue(budget)
  const items = buildItems(services, value)
  const transaction_id = publicId || `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

  const guessed = (givenName || familyName) ? { firstName: '', lastName: '' } : splitName(name)
  const firstName = givenName || guessed.firstName
  const lastName = familyName || guessed.lastName

  // The contact form collects a company location. The homepage, LP and promo
  // forms do not, but they do know the country from the phone picker, so fall
  // back to that rather than sending no geo at all.
  const countrySrc = companyCountry || leadCountry || ''
  const regionSrc = companyProvince || leadRegion || ''

  const user_data = await buildUserData({
    email, phone, firstName, lastName,
    region: regionSrc, country: countrySrc,
  })
  if (user_data.sha256_email) setUserId(user_data.sha256_email)
  const ads = marketingAllowed()

  const shared = {
    lead_type: formType,
    services,
    services_list: services.join(','), // comma-string for GA4 custom dimension use
    service_count: services.length,
    budget: budget || '',
    timeline: timeline || '',
    company: company || '',
    company_country: companyCountry || '',
    company_region: companyProvince || '',
    company_remote: companyRemote || '',
    // Plain ISO codes, resolved from whichever field the form had. Handy as
    // GA4 dimensions and as the unhashed geo Google Ads wants.
    geo_country: (user_data.address && user_data.address.country) || '',
    geo_region: (user_data.address && user_data.address.region) || '',
    lead_id: publicId || '',
    value,
    currency: CURRENCY,
    consent: !!consent,
    user_id: user_data.sha256_email || '',
    user_data: ads ? user_data : undefined,
  }

  // 1) GA4 recommended conversion
  dlPush('generate_lead', { funnel_step: 'lead', transaction_id, ...shared })

  // 2) Revenue lens - ecommerce purchase mirror
  dlPush('purchase', {
    ...shared,
    ecommerce: { transaction_id, currency: CURRENCY, value, items },
  })

  return user_data
}
