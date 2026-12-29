#!/usr/bin/env bash
# npm run build:live - builds and tests the live website on this Mac. Sends nothing.
#   -- --with-uncommitted   also build changes that are not committed yet (for testing)
set -euo pipefail
. "$(dirname "$0")/common.sh"
cd "$ROOT"
DIRTY=""
if [ -n "$(git status --porcelain)" ]; then
  [ "${1:-}" = "--with-uncommitted" ] || die "you have changes that are not committed. Commit them first, so what is live is always in git."
  DIRTY="-uncommitted"
fi
ID="$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)$DIRTY"
[ -f .env.local ] || die ".env.local is missing (it holds the maps, login and payment public keys)."

say "1/4 Copying the code"
mkdir -p "$SRC"
rsync -a --delete --exclude /node_modules --exclude /.next --exclude /.git --exclude /.env.deploy ./ "$SRC/"
if ! cmp -s package-lock.json "$WORK/installed-lock" 2>/dev/null || [ ! -d "$SRC/node_modules/next" ]; then
  rm -rf "$SRC/node_modules"
  cp -Rc node_modules "$SRC/node_modules" 2>/dev/null || cp -R node_modules "$SRC/node_modules"
fi
cp package-lock.json "$WORK/installed-lock"
find "$SRC/.next" -mindepth 1 -maxdepth 1 ! -name cache -exec rm -rf {} + 2>/dev/null || true
# Page data must come from the live backend again; keep only the compile cache.
rm -rf "$SRC/.next/cache/fetch-cache"
ok "$ID"

load_env "$ROOT/deploy/live.env"          # wins over .env.local
API="$NEXT_PUBLIC_BACKEND_BASE_URL"
say "2/4 Building with $API"
curl -fsS -m 20 -o /dev/null "$API/health" || die "the live backend is not answering at $API/health. Try again in a minute."
cd "$SRC"
unset NODE_ENV
NEXT_TELEMETRY_DISABLED=1 BUILD_CPUS="${BUILD_CPUS:-3}" npx next build > "$WORK/build.log" 2>&1 || { tail -40 "$WORK/build.log"; die "the build failed. Full log: $WORK/build.log"; }
ok "$(grep -oE 'Generating static pages \([0-9]+/[0-9]+\)' "$WORK/build.log" | tail -1)"

say "3/4 Checking it"
BAD="$(grep -rl '"status": 404' .next/server/app --include='*.meta' | grep -v '/_not-found.meta' || true)"
[ -z "$BAD" ] || { echo "$BAD" | head; die "some pages were saved as not found, because the backend failed during the build. Run it again."; }
ok "no page saved as not found"
grep -rqE 'https?://(localhost|127\.0\.0\.1):[0-9]+/api' .next/static && die "the build points at a local backend."
grep -rqF "$API" .next/static || die "the build does not use $API."
ok "uses $API"
grep -rq 'rzp_test_' .next/static && die "the build has a Razorpay TEST key."
grep -rq 'rzp_live_' .next/static || die "the build has no Razorpay live key. Check .env.local."
ok "live payment key"
PORT=3199
npx next start -p $PORT > "$WORK/start.log" 2>&1 & SERVER=$!
trap 'kill $SERVER 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -fs -o /dev/null "localhost:$PORT/about" && break; sleep 1; done
for p in / /events /explore /explore/plans /blogs /city/chandigarh /hangouts /about /for-clubs; do
  html="$(curl -fsS -m 40 "localhost:$PORT$p")" || die "$p does not open. Log: $WORK/start.log"
  for f in $(grep -oE '/_next/static/[^"\\ ]+\.(js|css)' <<< "$html" | sort -u); do
    curl -fs -o /dev/null "localhost:$PORT$f" || die "$p needs a missing file: $f"
  done
done
kill $SERVER 2>/dev/null || true; trap - EXIT
ok "main pages open with all their files"

say "4/4 Packing"
rm -rf "$OUT"; mkdir -p "$OUT"
echo "$ID" > RELEASE
COPYFILE_DISABLE=1 tar --no-xattrs --exclude=.next/cache --exclude=.next/trace --exclude=.next/types -czf "$OUT/web.tgz" RELEASE .next public next.config.ts package.json package-lock.json
cp "$ROOT/deploy/server.sh" "$OUT/server.sh"
echo "$ID" > "$OUT/ID"
ok "$(du -h "$OUT/web.tgz" | cut -f1 | tr -d ' ') ready"
say "Built. Nothing is live yet. To put it live: npm run deploy:live"
