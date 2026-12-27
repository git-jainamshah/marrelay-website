/**
 * The ordered steps of each tracked form. Shared by the client tracker and the
 * admin funnel so both agree on what "step 3" means.
 */
export type FormDef = { id: string; label: string; steps: { field: string; label: string; optional?: boolean }[] }

const lead = (id: string, label: string, knowsService = false): FormDef => ({
  id, label,
  steps: [
    { field: 'name', label: 'Name' },
    { field: 'email', label: 'Email' },
    { field: 'phone', label: 'Phone' },
    // some pages already know the service and do not ask
    { field: 'services', label: 'Services wanted', optional: knowsService },
    { field: 'message', label: 'Message', optional: true },
    { field: 'consent', label: 'Consent ticked' },
  ],
})

export const FORM_DEFS: FormDef[] = [
  lead('home-lead-form', 'Homepage form'),
  {
    id: 'contact-lead-form',
    label: 'Contact page form',
    steps: [
      { field: 'name', label: 'Name' },
      { field: 'email', label: 'Email' },
      { field: 'phone', label: 'Phone' },
      { field: 'services', label: 'Services wanted' },
      { field: 'message', label: 'Message' },
      { field: 'consent', label: 'Consent ticked' },
    ],
  },
  lead('service-lead-form', 'Service pages form', true),
  lead('pricing-lead-form', 'Pricing page form', true),
  lead('launch-offer-form', 'Launch offer form'),
  {
    id: 'promo-signup',
    label: 'Promo pop-up sign-up',
    steps: [
      { field: 'name', label: 'Name' },
      { field: 'email', label: 'Email' },
      { field: 'phone', label: 'Phone' },
      { field: 'company', label: 'Company', optional: true },
      { field: 'consent', label: 'Consent ticked' },
    ],
  },
]

export const formDef = (id: string) => FORM_DEFS.find((f) => f.id === id)
