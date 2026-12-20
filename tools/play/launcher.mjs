// The Play app's launch mark (shared by tools/play/build.mjs and its test).
//
// The app opens /?app=play, and the page treats a window opened that way as
// the Play app (src/lib/playApp.ts): no store badge there, and anything that
// must differ in the app (Merino turns its sign-in off) can rely on it. But
// Android also opens the app straight
// from a shared link to the site (Bubblewrap's verified-link intent filter),
// at that link's address, with no mark and no reliable referrer. So the build
// patches the generated LauncherActivity: every launch address gets the mark.
//
// Pure string work, no file system: build.mjs reads and writes the files.

export const MARK_KEY = 'app'
export const MARK_VALUE = 'play'
const STAMP = '// Added by tools/play/build.mjs (launcher.mjs)'
const HOOK = 'protected Uri getLaunchingUrl() {'
const RETURN = 'return uri;'

/** LauncherActivity.java with every launch address carrying app=play. Throws if Bubblewrap's hook has moved. */
export function markLaunches(java) {
  if (java.includes(STAMP)) return java
  const at = java.indexOf(HOOK)
  if (at < 0 || java.indexOf(HOOK, at + 1) >= 0) throw new Error(`LauncherActivity: expected exactly one "${HOOK}"`)
  const ret = java.indexOf(RETURN, at)
  if (ret < 0) throw new Error(`LauncherActivity: no "${RETURN}" in getLaunchingUrl`)
  const indent = java.slice(java.lastIndexOf('\n', ret) + 1, ret)
  const code = [
    STAMP,
    '// Every launch carries the Play app mark, a shared link that Android opens',
    '// in the app included, so the page always knows it runs as the Play app.',
    `if (uri != null && uri.isHierarchical() && uri.getQueryParameter("${MARK_KEY}") == null) {`,
    `    uri = uri.buildUpon().appendQueryParameter("${MARK_KEY}", "${MARK_VALUE}").build();`,
    '}',
  ]
  return java.slice(0, ret) + code.map((l) => l + '\n' + indent).join('') + java.slice(ret)
}

/**
 * Whether a `dexdump -d` of the built APK shows the patched launcher: the
 * package's LauncherActivity appends the mark when it works out its launch
 * address. Proves the patch reached the compiled app, not only the source.
 * R8 renames getLaunchingUrl (the library's copy as well), so the method is
 * found by its type, ()Landroid/net/Uri;, not its name.
 */
export function launchesMarked(dexdump, packageId) {
  const cls = `Class descriptor  : 'L${packageId.replaceAll('.', '/')}/LauncherActivity;'`
  const start = dexdump.indexOf(cls)
  if (start < 0) return false
  const end = dexdump.indexOf('Class descriptor  :', start + cls.length)
  const methods = dexdump.slice(start, end < 0 ? undefined : end).split(/\n {4}#\d+ +: /).slice(1)
  return methods.some(
    (m) =>
      m.includes("type          : '()Landroid/net/Uri;'") &&
      m.includes('appendQueryParameter') &&
      m.includes(`"${MARK_KEY}"`) &&
      m.includes(`"${MARK_VALUE}"`),
  )
}
