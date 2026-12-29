#!/usr/bin/env bash
# Runs on the server, sent by deploy.sh. Swaps in a finished build; never builds.
#   server.sh activate|rollback <app dir> <base dir> <pm2 name> <site>
set -euo pipefail
ACTION="$1"; APP="$2"; BASE="$3"; PM2="$4"; SITE="$5"
NEW="$BASE/new"; PREV="$BASE/previous"
FILES="next.config.ts package.json package-lock.json RELEASE"
fail() { echo "Stopped: $*" >&2; exit 1; }
[ -d "$APP/.next" ] || fail "$APP has no .next folder"
command -v pm2 >/dev/null || fail "pm2 not found"
exec 9> "$BASE/lock"; flock -n 9 2>/dev/null || { command -v flock >/dev/null && fail "another deploy is running"; }

# Moves what is live to $2 and what is in $1 into its place.
swap() {
  local from="$1" to="$2" f
  rm -rf "$to"; mkdir -p "$to"
  for f in $FILES; do [ -f "$APP/$f" ] && cp -p "$APP/$f" "$to/$f"; done
  if [ -d "$from/node_modules" ]; then mv "$APP/node_modules" "$to/node_modules"; mv "$from/node_modules" "$APP/node_modules"; fi
  mv "$APP/.next" "$to/.next"; mv "$from/.next" "$APP/.next"
  for f in $FILES; do if [ -f "$from/$f" ]; then cp -p "$from/$f" "$APP/$f"; fi; done
}

restart() { pm2 restart "$PM2" >/dev/null; }

# The site must answer with THIS build, and every file its Home page needs must load.
healthy() {
  local id html f i
  id="$(cat "$APP/.next/BUILD_ID")"
  for i in $(seq 1 30); do
    html="$(curl -fsS -m 15 "$SITE/?check=$i" 2>/dev/null || true)"
    if grep -qF "$id" <<< "$html"; then
      for f in $(grep -oE '/_next/static/[^"\\ ]+\.(js|css)' <<< "$html" | sort -u); do
        curl -fs -m 15 -o /dev/null "$SITE$f" || { echo "missing file: $f"; return 1; }
      done
      return 0
    fi
    sleep 2
  done
  echo "the site did not answer with the new version in time"; return 1
}

if [ "$ACTION" = rollback ]; then
  [ -f "$PREV/.next/BUILD_ID" ] || fail "there is no earlier version saved"
  rm -rf "$BASE/undo"; mv "$PREV" "$BASE/undo"
  swap "$BASE/undo" "$PREV"; rm -rf "$BASE/undo"
  { restart && healthy; } || fail "went back, but the site is not answering well. Check: sudo pm2 logs $PM2"
  echo "Back on $(cat "$APP/RELEASE" 2>/dev/null || echo 'the earlier version')"
  exit 0
fi

echo "Unpacking"
rm -rf "$NEW"; mkdir -p "$NEW"
tar -xzf "$BASE/web.tgz" -C "$NEW"
[ -f "$NEW/.next/BUILD_ID" ] || fail "the package is incomplete"
if ! cmp -s "$NEW/package-lock.json" "$APP/package-lock.json"; then
  echo "Packages changed: installing them next to the live site (this can take several minutes)"
  (cd "$NEW" && npm ci --no-audit --no-fund) || fail "could not install packages. The live site was not touched."
fi
# Pictures first, so no new page ever asks for one that is not there. Old ones stay.
cp -R "$NEW/public/." "$APP/public/"
# People with a page already open still need the old script files for a while.
cp -Rnp "$APP/.next/static/." "$NEW/.next/static/" 2>/dev/null || true
find "$NEW/.next/static" -type f -mtime +14 -delete

echo "Switching"
swap "$NEW" "$PREV"
if restart && healthy; then
  rm -rf "$NEW" "$BASE/web.tgz"
  echo "Live now: $(cat "$APP/RELEASE")"
  exit 0
fi
echo "The new version has a problem. Putting the earlier one back."
rm -rf "$BASE/undo"; mv "$PREV" "$BASE/undo"; swap "$BASE/undo" "$BASE/failed"; rm -rf "$BASE/undo"
restart || fail "the earlier files are back, but the restart failed. Run: sudo pm2 restart $PM2"
fail "the earlier version is live again. The failed one is in $BASE/failed"
