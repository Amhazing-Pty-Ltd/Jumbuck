- 20261218 @1500 — **Play's app signing key in the asset links.** Harry
  uploaded the first bundle to internal testing and sent Play's app signing
  SHA-256 (65:92:F7…:DC:FC). It sits beside the upload key in production's
  `fingerprints` (`shared/play.ts`), so the Play-installed app opens full
  screen once production serves it, which takes an ff. One app signing key
  covers every track, internal testing included. Dev keeps the upload key
  alone: the dev app is only ever sideloaded.
