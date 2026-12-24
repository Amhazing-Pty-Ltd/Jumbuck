- 20261224 @1253 — **Deploys use the house command.** `npm run deploy:dev` and
  `npm run deploy:production` now run `tools/deploy/deploy.sh`, copied unchanged
  from md-claude `kit/deploy/`. It checks HEAD against GitHub before the tests and
  again before deploying, stops on waiting D1 migrations where there is a database,
  and waits until `/api/health` reports the commit in its new `build` field.
  Approved by Harry 20261224 (md-claude `docs/plan-standard-builds.md`, P1).
