// The pure half of the Google Play link (src/lib/playStore.ts): no DOM, so
// tests run it under node.
import { PLAY_APPS } from '../../shared/play'

const PLAY_PACKAGES = Object.values(PLAY_APPS).map((a) => a.packageId)

export interface PlayContext {
  /** The store listing for this site's app, or null while there is none. */
  storeUrl: string | null
  /** The page runs on Android. */
  android: boolean
  /** The page is inside the Play app: opened with app=play, or by the app's referrer, in this window. */
  inPlayApp: boolean
  /** The page runs as an installed app of any kind (display-mode standalone), the Play app included. */
  installed: boolean
}

/** Whether to offer the Play app. Pure, for tests. */
export function offerPlayApp(c: PlayContext): boolean {
  return c.storeUrl !== null && c.android && !c.inPlayApp && !c.installed
}

/** Whether to ask the browser to keep saves under storage pressure: where an installed app makes the phone the only copy. */
export function keepSavesHere(c: PlayContext): boolean {
  return c.inPlayApp || c.installed
}

/** True when this page was opened by the Play app: the start URL's mark, or Android's app referrer. */
export function openedByPlayApp(search: string, referrer: string): boolean {
  if (new URLSearchParams(search).get('app') === 'play') return true
  return PLAY_PACKAGES.some((id) => referrer === `android-app://${id}` || referrer.startsWith(`android-app://${id}/`))
}
