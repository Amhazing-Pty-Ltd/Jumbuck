# Jumbuck on Google Play

Jumbuck's Android app is a **Trusted Web Activity** (TWA) made with
[Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap): a small
Android app that opens the live site full screen in the phone's Chrome. The
game is the same code as the website, so every ff reaches Play players at
once, with no store update. A new store build is needed only when the
wrapper itself changes (name, icon, colours, the start address) or Play asks
for a newer Android target.

This follows Merino, the first of our games on this path (its
`docs/play-store.md`, and md-claude `knowledge/web/play-store-twa.md`).
Harry's ruling of 20261217 holds here too: one **organisation** Play
account for Amhazing Pty Ltd.

## What is in the repo

| Path | What |
|---|---|
| `android/twa-manifest.dev.json` | the test app: `com.amhazinggames.jumbuck.dev`, "Jumbuck dev", opens `jumbuck-dev.amhazinggames.com` |
| `android/twa-manifest.production.json` | the store app: `com.amhazinggames.jumbuck`, "Jumbuck", opens `jumbuck.amhazinggames.com` |
| `tools/play/build.mjs` | `npm run play:build -- <dev\|production> [build number]`: generates the Android project into `android/build/<env>/` and builds a signed APK and an AAB |
| `tools/play/launcher.mjs` | the patch that marks every launch with `app=play`, and the check that reads it back out of the built APK |
| `shared/play.ts` | each app's package id, signing fingerprints and store address |
| `worker/routes.ts` | `/.well-known/assetlinks.json`, from `shared/play.ts`: the site vouches for its app, which is what lets Android drop the browser bar |
| `src/lib/playStore.ts`, `playApp.ts` | where the page is running: the menu's Google Play badge (Android in a browser only, never inside the app, and only once `storeUrl` is set) and whether to ask the browser to keep the saves |

Both apps open `/?app=play`. The page notes that in `sessionStorage` (the
app shares Chrome's storage for the site, so a `localStorage` mark would
hide the badge in the browser too) and tidies the address.

## Every launch is marked

The app claims verified links to its host (Bubblewrap's `autoVerify`
intent filter), so Android opens a shared `jumbuck.amhazinggames.com` link
straight into the app at that address, with no `app=play` and no reliable
referrer. `npm run play:build` patches the generated
`LauncherActivity.getLaunchingUrl()` to add `app=play` to every launch
address (`tools/play/launcher.mjs`, the same patch as Merino's), then reads
the built APK with `dexdump` to prove the patch reached the compiled app.
R8 renames the method, so the check finds it by its type. The fixtures in
`tools/play/fixtures/` are real Bubblewrap 1.28.1 output from a throwaway
dev build (20261220). If Bubblewrap moves the hook, the build stops rather
than shipping an unmarked app.

Jumbuck has no sign-in to turn off, so the mark matters less here than in
Merino: it keeps the badge out of the app and tells the page to keep the
saves.

## Saves stay on the phone

Best scores and settings live in the browser's storage for the site, which
the app shares with Chrome on the same phone: clearing Chrome's data for
the site clears them. Inside the Play app, and in an installed copy of the
website, the page asks the browser to keep that storage under pressure
(`navigator.storage.persist()`, `keepSavesHere` in `src/lib/playApp.ts`).
An ordinary tab doesn't ask, because Firefox answers with a prompt. The
drive checks both sides (`play-app`, `play-browser`), and breaking
`keepSavesHere` fails it (20261220). Export and import of saves is in the
backlog (Harry, 20261220: not now).

The old addresses (`jball.`, `jball-dev.`) redirect everything, so they
serve no asset links. The apps never open them.

## Keep `enableSiteSettingsShortcut` true

The helper library inside the app (androidbrowserhelper 2.8.0) switches its
site settings activity on or off at every launch. With the setting false,
Bubblewrap leaves that activity out of the app, the switch throws, and the
app dies before it opens (Merino, 20261218: "keeps stopping"). The build
script refuses an APK without the activity.

## Version numbers

The version name is the game's (`shared/version.ts`). Play needs the version
code to rise with every upload: `major·1,000,000 + minor·10,000 + patch·100 +
build number`, so 0.2.0 is 20000, and a second upload of the same version is
`npm run play:build -- production 1` (20001). 0.2.0 went to Play as 20000
(20261218), so the launch-mark build of 0.2.0 is build number 1 (20001).

## Building

Runs on Linux or macOS (a cloud session is Linux). Nothing below goes in
git: `/android/build/`, `*.jks` and `*.keystore` are ignored.

- **The toolchain**: md-claude's `templates/env/cloud-setup-android.sh`
  installs JDK 17, the Android SDK (platform 36, build-tools 36.1.0, which
  Bubblewrap 1.28.1 compiles against and looks for), the Bubblewrap CLI,
  `~/.bubblewrap/config.json` and a Gradle init script that puts Google's
  mirror of Maven Central first. It is meant for the cloud environment's
  setup script, and is safe to run by hand in a session: about 35 s cold,
  1 s when everything is there (20261220). `BUBBLEWRAP` can point at another
  CLI. By default the build uses the one on `PATH`.
- **The upload key**: `JUMBUCK_KEYSTORE` (the `jumbuck-upload.jks` file,
  alias `jumbuck-upload`), `BUBBLEWRAP_KEYSTORE_PASSWORD` and
  `BUBBLEWRAP_KEY_PASSWORD` (the same password). Harry keeps the keystore
  and its password. Jumbuck has its own key, not Merino's.
- **Maven Central rate-limits a session's shared address** (HTTP 429),
  which is what the setup script's Gradle mirror is for. With it, a build
  takes under a minute per app.
- **A test build without the key**: a throwaway keystore (`keytool
  -genkeypair`, alias `jumbuck-upload`) proves the build and its checks.
  Never hand out such an APK: the sites' asset links don't name its key, so
  it opens with a browser bar.

## Installing the test app

The dev APK installs beside the store app. On an Android phone: open the
APK, allow the install, open "Jumbuck dev". It should open full screen with
no address bar. A bar at the top means the dev site is not vouching for the
key: check `https://jumbuck-dev.amhazinggames.com/.well-known/assetlinks.json`
against `apksigner verify --print-certs`.

The production APK can be sideloaded too. Production's asset links name
both the upload key and Play's app signing key (since the ff of
20261220, and Google's check says linked for each), so a sideloaded build and
the Play-installed app both open without a bar.

## Where it stands, and Harry's part

On Play in internal testing since 20261218 (the Amhazing organisation
account, version 20000). Play's app signing key reached production's asset
links with the ff of 20261220. Still to do, in order:

1. **Target audience**: set (or confirm) it in Play Console (App content
   → Target audience and content) to include children, as decided 20261220. The
   Families policy then applies, as set out below.
2. **ff** the launch-mark change, so the live site keeps saves in the app.
3. **Upload build 20001** (`npm run play:build -- production 1`, with the
   upload key), which carries the launch mark.
4. Once the listing is public, its address goes into `shared/play.ts`
   (`storeUrl`), which turns on the menu's badge in Android browsers.

The rest of the listing (privacy policy
`https://amhazinggames.com/privacy-policy/`, no ads, the content rating
questionnaire, Data safety "No") is in `docs/play-listing.md`, with the
feature graphic and screenshots in `android/listing/` (made by
`node tools/play/listing-shots.mjs`).

## Families policy

Harry, 20261220: the audience includes children, like Merino's, so
Google's Families policy applies. Jumbuck has an easy case:

- **No sign-in**, so no sign-in details, no OAuth API and no age screen.
- **Analytics**: Cloudflare's Web Analytics is off for the zone
  (20261218), and the CSP no longer allows its hosts, so the beacon cannot
  come back unnoticed: the live drive would log the refusal.
- **Links out**: none in the app. The Play badge shows only in Android
  browsers, never in the app.
- **The webview clause**: Google's policy rules out an app that only wraps
  a website. Jumbuck is a whole game that plays offline, with no browser
  bar now that production vouches for Play's key. Keep it that way: a URL
  bar across the top is exactly what that clause describes.
- Nothing is for sale, there are no ads, and best scores stay on the phone.

## Play Console warnings you can leave

Play flags three "recommended actions" on every Bubblewrap release (seen on
Merino, 20261218). None blocks a rollout, and none is ours to fix:

- **Edge-to-edge may not display for all users** and **deprecated APIs or
  parameters for edge-to-edge**: the old status and navigation bar colour
  calls are inside androidbrowserhelper, the TWA library Bubblewrap builds
  on. 2.8.0 is the newest release, so the fix arrives when Google updates
  it; rebuild then.
- **Improve memory and performance with R8**: R8 already runs
  (`minifyEnabled true` in the generated `build.gradle`). The wrapper is
  about 1.2 MB and the game runs in Chrome, so there is next to nothing for
  R8 to shrink.
