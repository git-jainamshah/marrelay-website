/**
 * Draws the graphic for a post: 1080 x 1350, the largest shape all three
 * networks show uncropped in the feed. JPEG, because Instagram takes nothing else.
 */
import path from 'path'
import { readFile } from 'fs/promises'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { PHOTOS, type Draft } from '@/lib/social-types'

export const CARD = { width: 1080, height: 1350 }
const file = (p: string) => readFile(path.join(process.cwd(), p))

/** Typed quotes and apostrophes, as they should look in large type. */
const curly = (s: string) => s.replace(/(^|[\s(])"/g, '$1\u201C').replace(/"/g, '\u201D').replace(/'/g, '\u2019')

const LOOK = {
  ink: { bg: '#0E0E0D', fg: '#FFFFFF', mut: '#B8B8B8', line: '#3A3A3A', accent: '#FF6B6F' },
  red: { bg: '#D7262C', fg: '#FFFFFF', mut: '#FFFFFF', line: '#EB7B7F', accent: '#FFFFFF' },
  paper: { bg: '#FFFFFF', fg: '#0E0E0D', mut: '#696969', line: '#DEDEDE', accent: '#D7262C' },
  photo: { bg: '#0E0E0D', fg: '#FFFFFF', mut: '#FFFFFF', line: 'rgba(255,255,255,.45)', accent: '#FFFFFF' },
}

export async function renderCard(d: Pick<Draft, 'kicker' | 'headline' | 'points' | 'tone' | 'photo'>): Promise<Buffer> {
  const c = LOOK[d.tone] || LOOK.ink
  const photo = d.tone === 'photo' ? (PHOTOS.includes(d.photo || '') ? d.photo : PHOTOS[0]) : ''
  const [regular, medium, mark, scene] = await Promise.all([
    file('lib/admin/fonts/Geist-Regular.ttf'), file('lib/admin/fonts/Geist-Medium.ttf'),
    // the mark in the colour the background needs
    file('public/assets/marrelay-mark.png').then((b) => d.tone === 'paper' ? b : sharp(b).ensureAlpha().extractChannel('alpha').png().toBuffer({ resolveWithObject: true })
      .then(({ data, info }) => sharp({ create: { width: info.width, height: info.height, channels: 3, background: '#fff' } }).joinChannel(data).png().toBuffer())),
    photo ? file(`public/assets/scenes/${photo}.jpg`).then((b) => sharp(b).resize(CARD.width, CARD.height, { fit: 'cover' }).jpeg({ quality: 88 }).toBuffer()) : null,
  ])
  const n = d.headline.length
  const size = d.points.length ? (n > 80 ? 72 : n > 50 ? 88 : 104) : (n > 80 ? 96 : n > 50 ? 116 : n > 34 ? 136 : 156)
  const png = new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: c.bg, color: c.fg, fontFamily: 'Geist' }}>
        {scene && <img src={`data:image/jpeg;base64,${scene.toString('base64')}`} width={CARD.width} height={CARD.height} style={{ position: 'absolute', top: 0, left: 0 }} />}
        {scene && <div style={{ position: 'absolute', top: 0, left: 0, width: CARD.width, height: CARD.height, background: 'linear-gradient(180deg, rgba(14,14,13,.74) 0%, rgba(14,14,13,.5) 45%, rgba(14,14,13,.72) 100%)' }} />}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '84px 80px 76px' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 36, color: c.accent, fontWeight: 500, letterSpacing: -0.6 }}>{d.kicker}</div>
            <div style={{ display: 'flex', marginTop: 40, fontSize: size, lineHeight: 1.02, letterSpacing: size * -0.048, fontWeight: 500, textWrap: 'balance' }}>{curly(d.headline)}</div>
          </div>
          {d.points.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', borderBottom: `2px solid ${c.line}` }}>
              {d.points.map((p) => <div key={p} style={{ display: 'flex', borderTop: `2px solid ${c.line}`, padding: '26px 0', fontSize: 42, lineHeight: 1.2, letterSpacing: -1 }}>{curly(p)}</div>)}
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <img src={`data:image/png;base64,${mark.toString('base64')}`} width={64} height={64} />
              <div style={{ display: 'flex', marginLeft: 20, fontSize: 36, fontWeight: 500, letterSpacing: -1 }}>Marrelay</div>
            </div>
            <div style={{ display: 'flex', fontSize: 32, color: c.mut, letterSpacing: -0.6 }}>marrelay.com</div>
          </div>
        </div>
      </div>
    ),
    { ...CARD, fonts: [{ name: 'Geist', data: regular, weight: 400 }, { name: 'Geist', data: medium, weight: 500 }] },
  )
  return sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer()
}
