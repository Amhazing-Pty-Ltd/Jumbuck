#!/usr/bin/env bash
# The house deploy command, the same file in every game and app.
#
#   bash tools/deploy/deploy.sh dev           after landing on dev
#   bash tools/deploy/deploy.sh production    only after Harry says ff
#
# Master copy: md-claude/kit/deploy/deploy.sh. Never edit it in a project: change the
# master, run its test, and copy it out again. What differs per project is in deploy.conf
# beside this file (md-claude/kit/deploy/deploy.conf.example explains each line).
#
# It refuses unless HEAD is exactly what is on GitHub and the tree is clean, because a
# deploy ships the working tree as it stands. Then it stops on unapplied D1 migrations,
# runs the tests, deploys, and waits until the live site reports this commit.
set -euo pipefail

say() { echo "deploy: $*"; }
die() { echo "deploy: STOPPED. $*" >&2; exit 1; }

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$HERE/../.."

case "${1:-}" in
  dev) TARGET=dev; BRANCH=dev; WHERE=(--env="") ;;
  production) TARGET=production; BRANCH=main; WHERE=(--env production) ;;
  *) echo "usage: deploy.sh dev|production" >&2; exit 2 ;;
esac
[ "$#" -eq 1 ] || { echo "usage: deploy.sh dev|production" >&2; exit 2; }

WORKER_DIR=.; HEALTH=/api/health; TEST=; BUILD=
HOST_DEV=; HOST_PRODUCTION=; D1_DEV=; D1_PRODUCTION=
[ -f "$HERE/deploy.conf" ] || die "tools/deploy/deploy.conf is missing."
# shellcheck source=/dev/null
. "$HERE/deploy.conf"
if [ "$TARGET" = dev ]; then HOST="$HOST_DEV"; DATABASES="$D1_DEV"; else HOST="$HOST_PRODUCTION"; DATABASES="$D1_PRODUCTION"; fi
[ -n "$HOST" ] || die "deploy.conf names no host for $TARGET."
[ -n "$TEST" ] || die "deploy.conf names no tests."

# Run before the tests and again before the deploy: they take minutes, and another
# session can land in that time.
gate() {
  git fetch -q origin "refs/heads/$BRANCH" || die "Could not fetch origin/$BRANCH."
  local want head dirty
  want="$(git rev-parse FETCH_HEAD)"
  head="$(git rev-parse HEAD)"
  [ "$head" = "$want" ] || die "HEAD ${head:0:7} is not origin/$BRANCH ${want:0:7}. Land it, or check out origin/$BRANCH."
  dirty="$(git status --porcelain)"
  [ -z "$dirty" ] || die "The tree has uncommitted changes:"$'\n'"$dirty"
  SHA="${head:0:7}"
}

gate
say "$TARGET from origin/$BRANCH at $SHA"
(cd "$WORKER_DIR" && npm ci --no-audit --no-fund --silent) || die "npm ci failed."

for db in $DATABASES; do
  # Anything but a plain "none" stops the deploy, a failed look included.
  list="$(cd "$WORKER_DIR" && npx wrangler d1 migrations list "$db" --remote "${WHERE[@]}" 2>&1)" || die "Could not read the migrations of $db:"$'\n'"$list"
  grep -q "No migrations to apply" <<<"$list" || die "$db has migrations to apply first:"$'\n'"$list"
  say "$db has no migrations waiting"
done

say "tests: $TEST"
bash -euo pipefail -c "$TEST" || die "The tests failed. Nothing was deployed."
if [ -n "$BUILD" ]; then
  say "build: $BUILD $TARGET"
  bash -euo pipefail -c "$BUILD \"\$1\"" build "$TARGET" || die "The build failed. Nothing was deployed."
fi

gate
(cd "$WORKER_DIR" && npx wrangler deploy "${WHERE[@]}" --var "BUILD:$SHA") || die "wrangler deploy failed. Check what is live at https://$HOST$HEALTH."

for ((n = 0; n < ${DEPLOY_TRIES:-40}; n++)); do
  if curl -fsS -m 10 "https://$HOST$HEALTH" 2>/dev/null | grep -Eq "\"build\": *\"$SHA\""; then
    say "LIVE. https://$HOST is running $SHA"
    exit 0
  fi
  sleep "${DEPLOY_WAIT:-5}"
done
die "Deployed, but https://$HOST$HEALTH does not report $SHA."
