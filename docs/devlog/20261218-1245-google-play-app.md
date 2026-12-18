- 20261218 @1245 — **Google Play app, built and on dev** (Harry: "prepare
  the android version for google play publication", following Merino's
  Trusted Web Activity, md-claude `knowledge/web/play-store-twa.md`).
  Ported Merino's `android/` manifests (`com.amhazinggames.jumbuck` and
  `.dev`, the paddock green `#2f5d27`), `tools/play/build.mjs`,
  `shared/play.ts`, the `/.well-known/assetlinks.json` route and test, and
  the menu's Google Play badge (`playStore.ts`, `playApp.ts`, hidden until a
  store URL exists). Jumbuck already ran every request through the Worker and
  kept `/.well-known/` out of the service worker's fallback (for the address
  move), so neither needed changing. Generated Jumbuck's own upload key (RSA
  4096, SHA-256 `54:A6:…:B2:18`) and handed it to Harry; built v0.2.0 (code
  20000) for both: target SDK 36, the site settings activity present,
  signed by the upload key, each app's asset statement naming its own host.
  Production's asset links arrive with the next ff. Runbook and Harry's steps:
  `docs/play-store.md`; the target audience (Families policy) is still his
  call. No guide applied: the badge is an image link with alt text.
