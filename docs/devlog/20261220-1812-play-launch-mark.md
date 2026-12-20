- 20261220 @1812 — The Play app marks every launch, and keeps its saves.
  Bubblewrap's app claims verified links to `jumbuck.amhazinggames.com`, so
  a shared link opens straight into the app with no `app=play` and no
  reliable referrer. `npm run play:build` now patches the generated
  `LauncherActivity.getLaunchingUrl()` to add `app=play` to every launch
  (`tools/play/launcher.mjs`, the same patch as Merino's) and reads the
  built APK with `dexdump` to prove it: R8 renames the method to `j`, so the
  check finds it by its type, `()Landroid/net/Uri;`. Fixtures are real
  Bubblewrap 1.28.1 output from a throwaway-key dev build, which passed the
  check (never hand that APK out). `display-mode: standalone` is now its
  own `installed` flag rather than folded into `inPlayApp`, and inside
  either the page calls `navigator.storage.persist()` (`keepSavesHere`);
  an ordinary tab doesn't, because Firefox prompts. Drive: `play-app` /
  `play-browser` checks pass locally (92 checks), and turning
  `keepSavesHere` into `c.installed` fails them. Same day: Harry's ff of
  2c26789 put Play's signing key in production's asset links (Google's
  check: linked for both keys, production version 9869534f), and he set
  the audience as including children, so the Families policy applies
  (`docs/play-store.md`). Next: ff, then upload build 20001 with the upload
  key; set the audience in Play Console.
