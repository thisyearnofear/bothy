#!/usr/bin/env bash
# Keep configured VPS tunnels alive during recording sessions. SSH forwards
# die silently; this loop checks ports every 15s and respawns via the
# existing scripts. Only lanes whose host is configured are kept alive:
# the snapflip-vultr host was decommissioned (Dec 2026), so set
# BOTHY_FED_HOST and/or BOTHY_MODEL_HOST for any replacement host.
# Run in a terminal that can stay open: bash scripts/tunnel-keepalive.sh
set -u
cd "$(dirname "$0")/.."

if [ -z "${BOTHY_FED_HOST:-}" ] && [ -z "${BOTHY_MODEL_HOST:-}" ]; then
  echo "no tunnel hosts configured: set BOTHY_FED_HOST and/or BOTHY_MODEL_HOST" >&2
  exit 2
fi

while true; do
  if [ -n "${BOTHY_FED_HOST:-}" ]; then
    nc -z 127.0.0.1 3000 2>/dev/null || bash scripts/federation.sh up >/dev/null 2>&1
  fi
  if [ -n "${BOTHY_MODEL_HOST:-}" ]; then
    nc -z 127.0.0.1 11434 2>/dev/null || bash scripts/model.sh up >/dev/null 2>&1
  fi
  sleep 15
done
