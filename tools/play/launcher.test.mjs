// The Play app's launch mark (launcher.mjs), against Bubblewrap 1.28.1's real
// output: fixtures/LauncherActivity.java is the generated launcher and
// fixtures/launcher.dexdump.txt is `dexdump -d` of its class in a built APK
// (Jumbuck dev, 20261220, a throwaway signing key).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { launchesMarked, markLaunches } from './launcher.mjs'

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')
const original = fixture('LauncherActivity.java')
const patched = fixture('LauncherActivity.patched.java')
const dexdump = fixture('launcher.dexdump.txt')

describe('the Play app launch mark', () => {
  it('adds app=play to every launch address, before getLaunchingUrl returns', () => {
    expect(markLaunches(original)).toBe(patched)
    const body = patched.slice(patched.indexOf('getLaunchingUrl()'))
    expect(body.indexOf('appendQueryParameter("app", "play")')).toBeLessThan(body.indexOf('return uri;'))
  })
  it('patches once, however often the build runs', () => {
    expect(markLaunches(patched)).toBe(patched)
  })
  it('refuses a launcher whose hook has moved, rather than build without the mark', () => {
    expect(() => markLaunches(original.replace('protected Uri getLaunchingUrl() {', 'protected Uri launchUrl() {'))).toThrow()
  })
  it('finds the mark in the compiled app, under R8’s renamed method', () => {
    expect(launchesMarked(dexdump, 'com.amhazinggames.jumbuck.dev')).toBe(true)
    expect(launchesMarked(dexdump, 'com.amhazinggames.jumbuck')).toBe(false)
    const unmarked = dexdump.split('\n').filter((l) => !l.includes('appendQueryParameter')).join('\n')
    expect(launchesMarked(unmarked, 'com.amhazinggames.jumbuck.dev')).toBe(false)
  })
})
