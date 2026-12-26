/** Social profiles as quiet round buttons. Admin-managed links; only the marks we can draw are shown. */
const MARK: Record<string, string> = {
  instagram: 'M7.5 2.75h9a4.75 4.75 0 0 1 4.75 4.75v9a4.75 4.75 0 0 1-4.75 4.75h-9a4.75 4.75 0 0 1-4.75-4.75v-9A4.75 4.75 0 0 1 7.5 2.75ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM17.2 6.8h.01',
  linkedin: 'M4.98 3.5a2.02 2.02 0 1 1 0 4.04 2.02 2.02 0 0 1 0-4.04ZM3.25 9h3.45v11.5H3.25V9Zm5.6 0h3.3v1.57h.05c.46-.87 1.58-1.79 3.26-1.79 3.48 0 4.13 2.3 4.13 5.28v6.44h-3.44v-5.71c0-1.36-.03-3.11-1.9-3.11-1.9 0-2.19 1.48-2.19 3.01v5.81H8.85V9Z',
  x: 'M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.19L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z',
  facebook: 'M13.6 21.5v-8.63h2.9l.43-3.36H13.6V7.36c0-.97.27-1.64 1.67-1.64h1.78V2.71a23.8 23.8 0 0 0-2.6-.13c-2.57 0-4.33 1.57-4.33 4.45v2.48H7.21v3.36h2.91v8.63h3.48Z',
}
export const socialKey = (platform: string) => platform.toLowerCase().replace(/[^a-z]/g, '')
export const hasMark = (platform: string) => socialKey(platform) in MARK

export default function SocialIcons({ items }: { items: { platform: string; href: string }[] }) {
  return (
    <ul className="v-marks">
      {items.filter((s) => hasMark(s.platform)).map((s) => {
        const k = socialKey(s.platform)
        return (
          <li key={k}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`Marrelay on ${s.platform}`} title={s.platform} data-social={k} data-dl-event="social_click" data-dl-platform={k}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...(k === 'instagram' ? { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const } : { fill: 'currentColor' })}><path d={MARK[k]} /></svg>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
