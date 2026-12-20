// npm run play:build -- <dev|production> [build number]
//
// Builds the Android app (a Trusted Web Activity, made by Bubblewrap) for one
// environment: a signed APK to install on a phone, and the AAB to upload to
// Google Play. The project is generated fresh into android/build/<env>/ from
// android/twa-manifest.<env>.json each time, so only that manifest is kept in
// git.
//
// Needs (none of it in git):
//   BUBBLEWRAP      path to the bubblewrap CLI (default: bubblewrap on PATH)
//   JUMBUCK_KEYSTORE path to the upload keystore (jumbuck-upload.jks)
//   BUBBLEWRAP_KEYSTORE_PASSWORD, BUBBLEWRAP_KEY_PASSWORD  its passwords
// and ~/.bubblewrap/config.json naming a JDK 17 and an Android SDK.
//
// Between Bubblewrap's update and build it patches the generated
// LauncherActivity so every launch address carries app=play (launcher.mjs),
// and it refuses an APK where that or the site settings activity is missing.
//
// The version name is the app's own (shared/version.ts); the version code,
// which Play needs to rise with every upload, is major·1,000,000 +
// minor·10,000 + patch·100 + the build number (default 0).
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MARK_KEY, MARK_VALUE, launchesMarked, markLaunches } from './launcher.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const env = process.argv[2]
const buildNumber = Number(process.argv[3] ?? 0)
if (env !== 'dev' && env !== 'production') throw new Error('usage: play:build <dev|production> [build number]')
if (!Number.isInteger(buildNumber) || buildNumber < 0 || buildNumber > 99) throw new Error('build number is 0 to 99')

const keystore = process.env.JUMBUCK_KEYSTORE
if (!keystore || !existsSync(keystore)) throw new Error('JUMBUCK_KEYSTORE must name the upload keystore')
for (const v of ['BUBBLEWRAP_KEYSTORE_PASSWORD', 'BUBBLEWRAP_KEY_PASSWORD'])
  if (!process.env[v]) throw new Error(`${v} is not set`)

const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const [major, minor, patch] = version.split('.').map(Number)
if (!/^\d+\.\d+\.\d+$/.test(version) || [major, minor, patch].some((n) => n > 99)) {
  throw new Error(`version ${version} must be x.y.z with each part 0 to 99 for the version code`)
}
const code = major * 1_000_000 + minor * 10_000 + patch * 100 + buildNumber

const out = join(root, 'android/build', env)
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const manifest = JSON.parse(readFileSync(join(root, `android/twa-manifest.${env}.json`), 'utf8'))
manifest.signingKey.path = resolve(keystore)
manifest.appVersionName = version
manifest.appVersion = version
manifest.appVersionCode = code
writeFileSync(join(out, 'twa-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')

// The page knows the Play app by app=play on its address (launcher.mjs).
if (new URL(manifest.startUrl, `https://${manifest.host}`).searchParams.get(MARK_KEY) !== MARK_VALUE) {
  throw new Error(`startUrl ${manifest.startUrl} must carry ${MARK_KEY}=${MARK_VALUE}`)
}

const bw = process.env.BUBBLEWRAP ?? 'bubblewrap'
const run = (args) => execFileSync(bw, args, { cwd: out, stdio: 'inherit' })
run(['update', '--skipVersionUpgrade'])
// Every launch address carries the mark, a shared link opened in the app too.
const launcher = join(out, 'app/src/main/java', ...manifest.packageId.split('.'), 'LauncherActivity.java')
writeFileSync(launcher, markLaunches(readFileSync(launcher, 'utf8')))
run(['build', '--skipPwaValidation'])

// The helper library switches the site settings activity on or off at every
// launch, so an app built without it (enableSiteSettingsShortcut false) dies
// before it opens: Merino on Harry's phone, 20261218: "keeps stopping". Refuse
// to hand out such a build.
const sdk = process.env.ANDROID_HOME ?? JSON.parse(readFileSync(join(process.env.HOME ?? '', '.bubblewrap/config.json'), 'utf8')).androidSdkPath
const tools = readdirSync(join(sdk, 'build-tools')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1)
const xml = execFileSync(join(sdk, 'build-tools', tools, 'aapt2'), ['dump', 'xmltree', '--file', 'AndroidManifest.xml', join(out, 'app-release-signed.apk')], { encoding: 'utf8' })
if (!xml.includes('ManageDataLauncherActivity')) throw new Error('the APK declares no ManageDataLauncherActivity: it would crash on launch (set enableSiteSettingsShortcut true)')
// And the launch mark must be in the compiled app, not only in the source.
const dex = execFileSync(join(sdk, 'build-tools', tools, 'dexdump'), ['-d', join(out, 'app-release-signed.apk')], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 })
if (!launchesMarked(dex, manifest.packageId)) throw new Error(`the APK's LauncherActivity does not add ${MARK_KEY}=${MARK_VALUE} to its launch address (tools/play/launcher.mjs)`)

const name = `jumbuck-${env}-${version}-${code}`
copyFileSync(join(out, 'app-release-signed.apk'), join(root, 'android/build', `${name}.apk`))
copyFileSync(join(out, 'app-release-bundle.aab'), join(root, 'android/build', `${name}.aab`))
console.log(`android/build/${name}.apk and .aab (version ${version}, code ${code})`)
