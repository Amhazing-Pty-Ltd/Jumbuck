import { describe, expect, it } from 'vitest'
import { keepSavesHere, offerPlayApp, openedByPlayApp, type PlayContext } from './playApp'

describe('the Google Play link', () => {
  const url = 'https://play.google.com/store/apps/details?id=com.amhazinggames.jumbuck'
  const browser: PlayContext = { storeUrl: url, android: true, inPlayApp: false, installed: false }
  it('shows only on Android, outside the Play app, once there is a listing', () => {
    expect(offerPlayApp(browser)).toBe(true)
    expect(offerPlayApp({ ...browser, inPlayApp: true, installed: true })).toBe(false)
    expect(offerPlayApp({ ...browser, inPlayApp: true })).toBe(false)
    expect(offerPlayApp({ ...browser, installed: true })).toBe(false)
    expect(offerPlayApp({ ...browser, android: false })).toBe(false)
    expect(offerPlayApp({ ...browser, storeUrl: null })).toBe(false)
  })
  it('asks to keep saves only where an installed app holds the only copy', () => {
    expect(keepSavesHere({ ...browser, inPlayApp: true })).toBe(true)
    expect(keepSavesHere({ ...browser, installed: true })).toBe(true)
    expect(keepSavesHere(browser)).toBe(false)
  })
  it('knows the Play app by its start URL or its referrer', () => {
    expect(openedByPlayApp('?app=play', '')).toBe(true)
    expect(openedByPlayApp('', 'android-app://com.amhazinggames.jumbuck/')).toBe(true)
    expect(openedByPlayApp('', 'android-app://com.amhazinggames.jumbuck.dev/')).toBe(true)
    expect(openedByPlayApp('', 'https://www.google.com/')).toBe(false)
    expect(openedByPlayApp('?app=other', '')).toBe(false)
    expect(openedByPlayApp('', 'android-app://com.amhazinggames.jumbuckfake/')).toBe(false)
  })
})
