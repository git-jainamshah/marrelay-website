/**
 * Open roles. Add one here and it appears on /careers; an empty list shows the
 * "no open roles" line instead.
 */
export type Role = { title: string; type: string; place: string; about: string }

export const ROLES: Role[] = []

export const FIELDS = ['Web development', 'Data & analytics', 'SEO & paid ads', 'Social', 'Engineering & CAD']
