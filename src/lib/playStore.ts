// The "Get it on Google Play" link: shown to Android players in a browser,
// once the store listing exists, and never inside the Play app itself.
//
// The Play app (a Trusted Web Activity, android/) opens /?app=play. Its pages
// share Chrome's storage for this site, so the mark that we are inside it goes
// in sessionStorage, which belongs to the app's own window: a localStorage
// mark would hide the link in the browser too.
import { playAppFor } from '../../shared/play'
import { openedByPlayApp, type PlayContext } from './playApp'

export { keepSavesHere, offerPlayApp } from './playApp'

const KEY = 'jumbuck-play-app'

function isAndroid(): boolean {
  const uad = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
  if (uad?.platform) return uad.platform === 'Android'
  return /Android/i.test(navigator.userAgent)
}

/**
 * Reads (and remembers for this window) whether we run inside the Play app.
 * Call once at start-up. Every launch of the Play app carries app=play, a
 * shared link opened in the app included (tools/play/launcher.mjs).
 */
export function playContext(): PlayContext {
  let inPlayApp = false
  let installed = false
  try {
    // An installed copy of the web app is already an app: no store link there either.
    installed = matchMedia('(display-mode: standalone)').matches
  } catch {
    // No media queries: not installed.
  }
  try {
    if (openedByPlayApp(location.search, document.referrer)) sessionStorage.setItem(KEY, '1')
    inPlayApp = sessionStorage.getItem(KEY) === '1'
  } catch {
    // Storage refused: still honour this load's own mark.
    inPlayApp = openedByPlayApp(location.search, document.referrer)
  }
  if (new URLSearchParams(location.search).has('app')) {
    // Tidy the address: the mark has done its job.
    const url = new URL(location.href)
    url.searchParams.delete('app')
    history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  }
  const env = location.hostname === 'jumbuck.amhazinggames.com' ? 'production' : 'dev'
  return { storeUrl: playAppFor(env).storeUrl, android: isAndroid(), inPlayApp, installed }
}

