// The pure half of the Google Play link (src/lib/playStore.ts): no DOM, so
// tests run it under node.
import { PLAY_APPS } from '../../shared/play'

const PLAY_PACKAGES = Object.values(PLAY_APPS).map((a) => a.packageId)

export interface PlayContext {
  /** The store listing for this site's app, or null while there is none. */
  storeUrl: string | null
  /** The page runs on Android. */
  android: boolean
  /** The page is inside the Play app. */
  inPlayApp: boolean
}

/** Whether to offer the Play app. Pure, for tests. */
export function offerPlayApp(c: PlayContext): boolean {
  return c.storeUrl !== null && c.android && !c.inPlayApp
}

/** True when this page was opened by the Play app: the start URL's mark, or Android's app referrer. */
export function openedByPlayApp(search: string, referrer: string): boolean {
  if (new URLSearchParams(search).get('app') === 'play') return true
  return PLAY_PACKAGES.some((id) => referrer === `android-app://${id}` || referrer.startsWith(`android-app://${id}/`))
}
