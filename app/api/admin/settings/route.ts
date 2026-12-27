import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getSetting, setSetting, audit, recordSettingVersion } from '@/lib/admin/db'
import { requireUser, requireEditor } from '@/lib/admin/auth'
import { isSettingKey } from '@/lib/admin/settings-keys'
import { SETTING_DEFAULTS } from '@/lib/admin/setting-defaults'
import { cleanConsentCfg } from '@/lib/consent-settings'
import { builtInLegal, cleanLegal, isLegalKey, LEGAL_EMAIL, readLegal } from '@/lib/legal'
import { COMPANY_DEFAULTS } from '@/lib/site-config'
import { EMAIL_RE } from '@/lib/form-validate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const auth = await requireUser()
  if ('error' in auth) return auth.error
  const key = req.nextUrl.searchParams.get('key') || ''
  if (!isSettingKey(key)) return NextResponse.json({ error: 'Unknown setting.' }, { status: 400 })
  // Keys added after the database was created have never been seeded, so fall
  // back to the shipped default rather than handing the admin a null.
  const saved = (await getSetting<any>(key)) ?? SETTING_DEFAULTS[key] ?? null
  const value = isLegalKey(key) ? readLegal(key, saved)
    : key === 'consent' ? cleanConsentCfg(saved)
      : key === 'company' ? { ...COMPANY_DEFAULTS, ...saved, legalEmail: saved?.legalEmail || LEGAL_EMAIL } : saved
  return NextResponse.json({ key, value })
}

export async function PUT(req: NextRequest) {
  const auth = await requireEditor()
  if ('error' in auth) return auth.error
  const { key, value } = await req.json().catch(() => ({}))
  if (!isSettingKey(key)) return NextResponse.json({ error: 'Unknown setting.' }, { status: 400 })

  // The storage ceiling is an administrator decision.
  if (key === 'storage') {
    if (auth.user.role !== 'admin') return NextResponse.json({ error: 'Only administrators can change the storage limit.' }, { status: 403 })
    const gb = Number(value?.limitBytes) / (1024 * 1024 * 1024)
    if (!isFinite(gb) || gb < 0.099 || gb > 100) return NextResponse.json({ error: 'Storage limit must be between 0.1 and 100 GB.' }, { status: 400 })
  }

  let toStore = value
  if (isLegalKey(key)) {
    // Any edit refreshes the "Updated" date
    toStore = { ...cleanLegal(value, builtInLegal(key)), updatedAt: new Date().toISOString() }
    if (!toStore.html) return NextResponse.json({ error: 'The page needs some text.' }, { status: 400 })
  }
  if (key === 'consent') toStore = cleanConsentCfg(value)
  if (key === 'company') {
    if (!value?.name?.trim()) return NextResponse.json({ error: 'The company needs a name.' }, { status: 400 })
    if (!EMAIL_RE.test(value?.email ?? '') || !EMAIL_RE.test(value?.legalEmail ?? '')) return NextResponse.json({ error: 'Both email addresses need to be complete.' }, { status: 400 })
  }

  // Version first (captures the pre-change baseline on the very first edit), then write.
  await recordSettingVersion(key, toStore, auth.user.email)
  await setSetting(key, toStore)
  await audit(auth.user.email, 'setting_update', key)
  revalidatePath('/', 'layout') // every page picks it up on its next visit
  return NextResponse.json({ ok: true, savedAt: new Date().toISOString() })
}
