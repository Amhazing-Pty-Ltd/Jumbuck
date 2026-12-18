// The Android app on Google Play: a Trusted Web Activity (Bubblewrap) that
// opens this site full screen. Android shows it without a browser bar only
// when the site vouches for the app at /.well-known/assetlinks.json, which
// names the app's package and the SHA-256 of every certificate that signs it.
//
// The fingerprints are public (anyone can read them off an installed app);
// the keys that make them never go in git. Each environment has its own
// package, so a test build of the dev site and the Play app can sit side by
// side on one phone.

export interface PlayApp {
  /** The Android package id: never changes once on Play. */
  packageId: string
  /** SHA-256 certificate fingerprints, colon-separated upper-case hex. */
  fingerprints: string[]
  /** The store listing, once it is live; until then nothing links to Play. */
  storeUrl: string | null
}

/**
 * The upload key: it signs every build we make (sideloaded test builds, and
 * the bundles uploaded to Play). Generated 20261218; the keystore is kept by
 * Harry, outside the repo.
 */
const UPLOAD_KEY = '54:A6:B9:1A:B1:74:24:9E:C6:5B:3B:E9:4F:21:0F:BA:B6:27:1F:C0:3D:0A:D1:35:46:EB:B6:95:26:34:B2:18'

export const PLAY_APPS: Record<'dev' | 'production', PlayApp> = {
  dev: {
    packageId: 'com.amhazinggames.jumbuck.dev',
    fingerprints: [UPLOAD_KEY],
    storeUrl: null,
  },
  production: {
    packageId: 'com.amhazinggames.jumbuck',
    // Add Play's app signing key here (Play Console → Test and release →
    // App integrity → App signing) once the first bundle is uploaded: Play
    // re-signs what players install, so without it the app shows a browser bar.
    fingerprints: [UPLOAD_KEY],
    storeUrl: null,
  },
}

/** The app for an environment name, as APP_ENV gives it. Anything but production is dev. */
export function playAppFor(appEnv: string): PlayApp {
  return appEnv === 'production' ? PLAY_APPS.production : PLAY_APPS.dev
}

/** The Digital Asset Links statement that lets the app open this site full screen. */
export function assetLinks(app: PlayApp): unknown[] {
  return [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: app.packageId, sha256_cert_fingerprints: app.fingerprints },
    },
  ]
}
