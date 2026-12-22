#!/usr/bin/env bash
# Live test of the deployed server functions.
#
#   SUPABASE_PROJECT_REF=<ref> supabase/tests/smoke.sh          basic: every function answers
#   SUPABASE_PROJECT_REF=<ref> FULL=1 supabase/tests/smoke.sh   also registers a test report
#                                                               (needs map data; cleans up with DATABASE_URL)
set -euo pipefail
: "${SUPABASE_PROJECT_REF:?set SUPABASE_PROJECT_REF}"
BASE="https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1"
FAILED=0

check() { # name expected_status actual_status body
  if [ "$2" = "$3" ]; then echo "ok   $1 ($3)"; else echo "FAIL $1: expected $2, got $3 — $4"; FAILED=1; fi
}
call() { # method path [json]
  local out
  if [ "$1" = GET ]; then out=$(curl -s -w '\n%{http_code}' "$BASE/$2")
  else out=$(curl -s -w '\n%{http_code}' -X POST -H 'Content-Type: application/json' -d "$3" "$BASE/$2"); fi
  STATUS=$(tail -n1 <<<"$out"); BODY=$(sed '$d' <<<"$out")
}

call GET 'verify?id=nonsense';                      check 'verify rejects a malformed ID' 400 "$STATUS" "$BODY"
call GET 'verify?id=BG-ZZZZZZ';                     check 'verify: unknown report' 404 "$STATUS" "$BODY"
call POST geocode '{"lat":45.2551,"lon":19.8452}';   check 'geocode answers (Novi Sad)' 200 "$STATUS" "$BODY"
grep -Eq '"inside": ?false' <<<"$BODY" || { echo "FAIL Novi Sad must be outside Belgrade — $BODY"; FAILED=1; }
call POST report-status '{"id":"BG-ZZZZZZ","editToken":"x","status":"sent"}'
check 'report-status: unknown report' 404 "$STATUS" "$BODY"
call POST challenge '';                             check 'challenge issues a value' 200 "$STATUS" "$BODY"

if [ "${FULL:-}" = 1 ]; then
  # Trg Republike, Stari grad
  call POST geocode '{"lat":44.81630,"lon":20.46020}'
  check 'geocode answers (Trg Republike)' 200 "$STATUS" "$BODY"
  grep -Eq '"inside": ?true' <<<"$BODY" || { echo "FAIL Trg Republike must be inside Belgrade — $BODY"; FAILED=1; }
  grep -Eq '"municipality": ?"Stari grad"' <<<"$BODY" || { echo "FAIL expected municipality Stari grad — $BODY"; FAILED=1; }
  echo "     address: $BODY"

  ID="BG-$(python3 -c "import secrets; print(''.join(secrets.choice('23456789ABCDEFGHJKMNPQRSTUVWXYZ') for _ in range(6)))")"
  KEY=$(head -c 32 /dev/urandom | sha256sum | cut -d' ' -f1)
  HASH=$(head -c 32 /dev/urandom | sha256sum | cut -d' ' -f1)
  NOW=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
  call POST reports "{\"id\":\"$ID\",\"deviceKey\":\"$KEY\",\"deviceTime\":\"$NOW\",\"lat\":44.8163,\"lon\":20.4602,\"accuracy\":5,\"heading\":null,\"mocked\":false,\"violation\":\"trotoar\",\"photoHashes\":[\"$HASH\"],\"platform\":\"android\",\"integrity\":{}}"
  check 'register a test report' 200 "$STATUS" "$BODY"
  TOKEN=$(sed -n 's/.*"editToken": *"\([0-9a-f]*\)".*/\1/p' <<<"$BODY")
  call GET "verify?id=$ID";                         check 'verify finds the new report' 200 "$STATUS" "$BODY"
  call POST report-status "{\"id\":\"$ID\",\"editToken\":\"wrong-token-wrong-token-wrong-token\",\"status\":\"sent\"}"
  check 'a wrong edit token is refused' 404 "$STATUS" "$BODY"
  call POST report-status "{\"id\":\"$ID\",\"editToken\":\"$TOKEN\",\"status\":\"cancelled\"}"
  check 'cancel with the right token' 200 "$STATUS" "$BODY"
  call GET "verify?id=$ID";                         check 'cancelled report is hidden' 404 "$STATUS" "$BODY"
  if [ -n "${DATABASE_URL:-}" ]; then
    psql "$DATABASE_URL" -q -c "delete from public.reports where id = '$ID';" && echo "ok   test report removed"
  fi
fi

[ "$FAILED" = 0 ] && echo "All smoke checks passed." || { echo "Smoke checks failed."; exit 1; }
