#!/usr/bin/env bash
# Self-hosted model lane: tunnel a VPS Ollama fleet (Nemotron) to localhost.
# The snapflip-vultr host was decommissioned (Dec 2026); there is no default
# host. Provision a replacement Ollama host and point BOTHY_MODEL_HOST at its
# SSH config alias before using `up`, e.g.:
#   BOTHY_MODEL_HOST=<ssh-alias> bash scripts/model.sh up
# Usage: bash scripts/model.sh [up|down|status]
set -euo pipefail
HOST="${BOTHY_MODEL_HOST:-}"
PORT="${BOTHY_MODEL_PORT:-11434}"
CMD="${1:-status}"

require_host() {
  if [ -z "$HOST" ]; then
    echo "BOTHY_MODEL_HOST is not set (snapflip-vultr was decommissioned Dec 2026)." >&2
    echo "Provision a replacement Ollama host, then run: BOTHY_MODEL_HOST=<ssh-alias> bash scripts/model.sh $CMD" >&2
    exit 2
  fi
}

case "$CMD" in
  up)
    require_host
    ssh -fN -L "${PORT}:localhost:11434" "$HOST"
    echo "tunnel up: localhost:${PORT} -> ${HOST}:11434" ;;
  down)
    pkill -f "ssh -fN -L ${PORT}:localhost:11434 $HOST" && echo "tunnel down" || echo "no tunnel found" ;;
  status)
    if curl -s -m 3 "http://localhost:${PORT}/api/tags" >/dev/null; then
      echo "tunnel live on :${PORT}"; curl -s "http://localhost:${PORT}/api/tags" | python3 -c 'import json,sys; print("models:", ", ".join(m["name"] for m in json.load(sys.stdin)["models"]))'
    else echo "no tunnel on :${PORT} (run: bash scripts/model.sh up)"; fi ;;
  *) echo "usage: bash scripts/model.sh [up|down|status]" >&2; exit 2 ;;
esac
