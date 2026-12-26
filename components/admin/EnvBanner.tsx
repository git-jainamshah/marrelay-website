import { isProduction, envLabel, envColor, dbFingerprint } from '@/lib/env'

/**
 * Says which site you are editing. Nothing shows on the live admin. On QA and DEV it names the
 * database. A Vercel preview of a branch uses the LIVE database, so there it warns instead.
 */
export default function EnvBanner() {
  const preview = isProduction && process.env.VERCEL_ENV === 'preview'
  if (isProduction && !preview) return null
  return (
    <div role="status" className="ad-env" style={{ background: preview ? '#B01E23' : envColor }}>
      <b>{preview ? 'Preview, connected to the live site.' : `${envLabel} site.`}</b>
      <span>{preview ? 'Anything you save here changes the real site.' : 'Changes here do not affect the live site.'}</span>
      {!preview && <span className="db" title="Database this deployment is connected to">{dbFingerprint()}</span>}
    </div>
  )
}
