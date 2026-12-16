#!/bin/bash
# Dijalankan cron tiap 10 menit: mencocokkan order yang belum lunas dengan status Midtrans (/api/cron/reconcile-payments).
# Hanya hasil yang berarti (ada yang dilunasi, dibatalkan, perlu ditinjau, atau gagal) yang dicatat di logs/cron-reconcile.log.

cd "$(dirname "$0")/.." || exit 1

BASE_URL="${APP_URL:-http://localhost:3001}"
LOG="logs/cron-reconcile.log"
ts() { date '+%Y-%m-%d %H:%M:%S %z'; }
mkdir -p logs

resp=$(curl -sS -m 300 -X POST -H @data/.cron-auth "$BASE_URL/api/cron/reconcile-payments" 2>&1)

if ! printf '%s' "$resp" | grep -q '"success":true'; then
  echo "$(ts) rekonsiliasi GAGAL: ${resp:0:300}" >> "$LOG"
  exit 1
fi
if ! printf '%s' "$resp" | grep -q '"settled":\[\],"expired":\[\],"needsReview":\[\]'; then
  echo "$(ts) rekonsiliasi: $(printf '%s' "$resp" | sed -n 's/.*"message":"\([^"]*\)".*/\1/p')" >> "$LOG"
fi
