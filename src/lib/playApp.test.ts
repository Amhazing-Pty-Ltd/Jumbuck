import { describe, expect, it } from 'vitest'
import { offerPlayApp, openedByPlayApp } from './playApp'

describe('the Google Play link', () => {
  const url = 'https://play.google.com/store/apps/details?id=com.amhazinggames.jumbuck'
  it('shows only on Android, outside the Play app, once there is a listing', () => {
    expect(offerPlayApp({ storeUrl: url, android: true, inPlayApp: false })).toBe(true)
    expect(offerPlayApp({ storeUrl: url, android: true, inPlayApp: true })).toBe(false)
    expect(offerPlayApp({ storeUrl: url, android: false, inPlayApp: false })).toBe(false)
    expect(offerPlayApp({ storeUrl: null, android: true, inPlayApp: false })).toBe(false)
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
