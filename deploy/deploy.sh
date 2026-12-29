#!/usr/bin/env bash
# npm run deploy:live   - sends the last build to the server and switches to it.
# npm run rollback:live - goes back to the version before.
set -euo pipefail
. "$(dirname "$0")/common.sh"
load_server
load_env "$ROOT/deploy/live.env"
SITE="$NEXT_PUBLIC_DOMAIN_BASE_URL"
SSH=(-i "$DEPLOY_KEY" -o ConnectTimeout=15)
run() { ssh -t "${SSH[@]}" "$DEPLOY_SSH" "sudo bash '$DEPLOY_BASE/server.sh' $1 '$DEPLOY_APP_DIR' '$DEPLOY_BASE' '$DEPLOY_PM2_NAME' '$SITE'"; }

if [ "${1:-}" = "--rollback" ]; then
  say "Going back to the version before"
  run rollback || die "could not go back. See the message above."
  exit 0
fi

[ -f "$OUT/ID" ] && [ -f "$OUT/web.tgz" ] || die "nothing is built yet. Run: npm run build:live"
ID="$(cat "$OUT/ID")"
[[ "$ID" == *-uncommitted ]] && die "the last build has uncommitted changes. Commit, then run npm run build:live again."
[ "${ID##*-}" = "$(git -C "$ROOT" rev-parse --short HEAD)" ] || die "the last build ($ID) is not your latest commit. Run: npm run build:live"
[ -z "$(find "$OUT/web.tgz" -mmin +720)" ] || die "the last build is more than 12 hours old, so its pages are out of date. Run: npm run build:live"

say "Uploading $ID"
ssh "${SSH[@]}" "$DEPLOY_SSH" "mkdir -p '$DEPLOY_BASE'"
scp "${SSH[@]}" "$OUT/web.tgz" "$OUT/server.sh" "$DEPLOY_SSH:$DEPLOY_BASE/"
say "Switching the live site (the server may ask for your password)"
run activate || die "the new version is not live. See the message above."
say "Live: $SITE"
