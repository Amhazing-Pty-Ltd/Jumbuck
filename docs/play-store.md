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
| `shared/play.ts` | each app's package id, signing fingerprints and store address |
| `worker/routes.ts` | `/.well-known/assetlinks.json`, from `shared/play.ts`: the site vouches for its app, which is what lets Android drop the browser bar |
| `src/lib/playStore.ts`, `playApp.ts` | the menu's Google Play badge: Android in a browser only, never inside the app, and only once `storeUrl` is set |

Both apps open `/?app=play`. The page notes that in `sessionStorage` (the
app shares Chrome's storage for the site, so a `localStorage` mark would
hide the badge in the browser too) and tidies the address.

The old addresses (`jball.`, `jball-dev.`) redirect everything, so they
serve no asset links; the apps never open them.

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
`npm run play:build -- production 1` (20001).

## Building

Runs on Linux or macOS (a cloud session is Linux). Nothing below goes in
git: `/android/build/`, `*.jks` and `*.keystore` are ignored.

- **JDK 17 and the Android SDK.** A cloud session has neither. Download JDK
  17 (Adoptium) and the command-line tools (dl.google.com), install
  `platform-tools`, `build-tools;35.0.0` and `platforms;android-35` with
  `sdkmanager`, and write `~/.bubblewrap/config.json` with `jdkPath` and
  `androidSdkPath`. Bubblewrap checks for `bin/` at the top of the SDK, so
  link `bin` and `lib` there from `cmdline-tools/latest`.
- **The Bubblewrap CLI** (`npm install @bubblewrap/cli`, 1.28.1 on
  20261218); point `BUBBLEWRAP` at it.
- **The upload key**: `JUMBUCK_KEYSTORE` (the `jumbuck-upload.jks` file,
  alias `jumbuck-upload`), `BUBBLEWRAP_KEYSTORE_PASSWORD` and
  `BUBBLEWRAP_KEY_PASSWORD` (the same password). Harry keeps the keystore
  and its password. Jumbuck has its own key, not Merino's.
- **Maven Central rate-limits a session's shared address.** A Gradle init
  script in `~/.gradle/init.d/` that puts Google's mirror,
  `https://maven-central.storage-download.googleapis.com/maven2/`, ahead of
  Central avoids it (the first Jumbuck build, 20261218, used it from the
  start and took under a minute per app).

## Installing the test app

The dev APK installs beside the store app. On an Android phone: open the
APK, allow the install, open "Jumbuck dev". It should open full screen with
no address bar. A bar at the top means the dev site is not vouching for the
key: check `https://jumbuck-dev.amhazinggames.com/.well-known/assetlinks.json`
against `apksigner verify --print-certs`.

The production APK can be sideloaded too, but it shows a browser bar until
production serves its asset links, which comes with the next ff.

## Harry's part, in order

1. **D-U-N-S number** for Amhazing Pty Ltd and the **organisation Play
   Console account** (US$25, once). Shared with Merino: do it once.
2. **Create the app** "Jumbuck" in the console: game, free.
3. **App content**: privacy policy
   (`https://amhazinggames.com/privacy-policy/`), ads (none), content rating
   questionnaire, target audience (see below), data safety.
4. **Upload the first production AAB** to an internal testing track, with
   Play App Signing on (the default). Play then re-signs what players
   install with its own key.
5. **Send the app signing key's SHA-256** (Test and release → App integrity
   → App signing) to a session. It goes into `shared/play.ts`, production
   `fingerprints`, beside the upload key; a deploy puts it in
   `assetlinks.json`. Until then the Play-installed app shows a browser bar.
6. **Store listing**: everything is in `docs/play-listing.md` (the copy,
   the Data safety answers) and `android/listing/` (feature graphic, phone
   and tablet screenshots, made by `node tools/play/listing-shots.mjs`).
7. Once the listing is live, its address goes into `shared/play.ts`
   (`storeUrl`), which turns on the menu's badge for Android browsers.

## Target audience: to settle before step 3

Not yet decided for Jumbuck. If the audience includes children (as
Merino's does), Google's Families policy applies. Jumbuck is simpler than
Merino here: no sign-in, no ads, nothing for sale, and best scores stay on
the device. The questions left are the same as Merino's:

- **Cloudflare Web Analytics**: the zone's automatic beacon reaches every
  page on a first load, the app's included. Whether it counts as an
  analytics SDK under the policy, and what the data safety form says about
  it.
- **Links out**: on Android browsers only, the Play badge leaves the game.
  Inside the app nothing links out.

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
