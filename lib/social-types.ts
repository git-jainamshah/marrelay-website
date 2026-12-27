/** Shared by the social post screens and the server. No server code in here. */
export const CHANNELS = ['linkedin', 'facebook', 'instagram'] as const
export type Channel = (typeof CHANNELS)[number]
export const CHANNEL_NAMES: Record<Channel, string> = { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram' }

export const TONES = ['ink', 'red', 'paper', 'photo'] as const
export type Tone = (typeof TONES)[number]
/** Photos from the site (public/assets/scenes) that leave room for a headline. */
export const PHOTOS = ['hills-hd', 'stairs-white', 'white-forms-blue', 'sea-horizon', 'desk-window', 'drafting-hands', 'keys-door', 'road-fields']

export type Draft = {
  /** On the graphic: a small label, the headline, and up to five short points. */
  kicker: string; headline: string; points: string[]; tone: Tone; photo?: string
  /** Next to it. */
  caption: string; tags: string
  /** A page on the site, such as /pricing. Tracking is added when it is posted. */
  link: string
  channels: Channel[]
}
export type Result = { ok: boolean; url?: string; error?: string; at: string }
export type Results = Partial<Record<Channel, Result>>
export type PostStatus = 'draft' | 'approved' | 'posting' | 'posted' | 'failed'
export type SocialPost = {
  id: string; status: PostStatus; publish_on: string; posted_at: string | null; updated_at: string; updated_by: string | null
  draft: Draft; results: Results; canUndo: boolean; visits: number; leads: number
}
export type SocialComment = { id: string; channel: 'facebook' | 'instagram'; who: string; text: string; at: string; post: string; href: string }

/** The words as they appear on one network. Instagram captions cannot hold a link, so they point to the profile. */
export function captionFor(channel: Channel, d: Draft, id: string, site: string) {
  const link = !d.link ? '' : channel === 'instagram' ? 'Link in our profile.' : `${site}${d.link}?utm_source=${channel}&utm_medium=social&utm_campaign=${id}`
  return [d.caption, link, d.tags].filter(Boolean).join('\n\n')
}
