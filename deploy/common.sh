# Shared by the deploy scripts. Not run on its own.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="${SYNCTRIP_BUILD_DIR:-$HOME/Library/Caches/synctrip-web}"
SRC="$WORK/src"          # clean copy the build runs in, so `npm run dev` can stay open
OUT="$WORK/release"      # the finished package

say()  { printf '\n\033[1m%s\033[0m\n' "$*"; }
ok()   { printf '  ok  %s\n' "$*"; }
die()  { printf '\n\033[31mStopped: %s\033[0m\n' "$*" >&2; exit 1; }

# Reads KEY=value lines without running them.
load_env() {
  local line key value
  while IFS= read -r line || [ -n "$line" ]; do
    [[ "$line" =~ ^[[:space:]]*([A-Z0-9_]+)=(.*)$ ]] || continue
    key="${BASH_REMATCH[1]}"; value="${BASH_REMATCH[2]%$'\r'}"
    value="${value%\"}"; value="${value#\"}"; value="${value%\'}"; value="${value#\'}"
    export "$key=$value"
  done < "$1"
}

load_server() {
  [ -f "$ROOT/.env.deploy" ] || die "no .env.deploy. Copy deploy/server.env.example to .env.deploy and fill it in."
  load_env "$ROOT/.env.deploy"
  : "${DEPLOY_SSH:?missing in .env.deploy}" "${DEPLOY_KEY:?missing in .env.deploy}" "${DEPLOY_APP_DIR:?missing in .env.deploy}" "${DEPLOY_PM2_NAME:?missing in .env.deploy}"
  DEPLOY_KEY="${DEPLOY_KEY/#\~/$HOME}"
  [ -f "$DEPLOY_KEY" ] || die "SSH key not found: $DEPLOY_KEY"
  DEPLOY_BASE="$(dirname "$DEPLOY_APP_DIR")/synctrip-web"
}
