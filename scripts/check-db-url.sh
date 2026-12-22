#!/usr/bin/env bash
# Checks the SUPABASE_DB_URL secret's format without printing the password,
# trims stray spaces and line breaks, and (on GitHub) exports the clean value.
# Usage: DATABASE_URL=... SUPABASE_PROJECT_REF=... scripts/check-db-url.sh
set -euo pipefail
url=$(printf '%s' "${DATABASE_URL:-}" | tr -d '\r\n' | sed 's/^[[:space:]]*//; s/[[:space:]]*$//')
[ -n "${GITHUB_ACTIONS:-}" ] && echo "::add-mask::$url"

re='^postgres(ql)?://([^:@/]+):([^@]+)@([^:/]+):([0-9]+)/([^?]+)'
if [[ ! $url =~ $re ]]; then
  echo "SUPABASE_DB_URL doesn't look like postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
  exit 1
fi
user=${BASH_REMATCH[2]}; pass=${BASH_REMATCH[3]}; host=${BASH_REMATCH[4]}; port=${BASH_REMATCH[5]}; db=${BASH_REMATCH[6]}
echo "user:     $user"
echo "host:     $host"
echo "port:     $port"
echo "database: $db"
echo "password: ${#pass} characters"

ok=1
expected_user="postgres.${SUPABASE_PROJECT_REF:-<project-ref>}"
[ "$user" = "$expected_user" ] || { echo "PROBLEM: user should be $expected_user"; ok=0; }
[[ $host == *.pooler.supabase.com ]] || { echo "PROBLEM: host should end in .pooler.supabase.com (Session pooler string)"; ok=0; }
[ "$port" = 5432 ] || { echo "PROBLEM: port should be 5432 (session pooler), not $port"; ok=0; }
[ "$db" = postgres ] || { echo "PROBLEM: database should be 'postgres'"; ok=0; }
[[ $pass == *"["* || $pass == *"]"* ]] && { echo "PROBLEM: password still contains [ or ] from the template"; ok=0; }
[[ $pass == *"YOUR-PASSWORD"* || $pass == *"NEWPASSWORD"* ]] && { echo "PROBLEM: the placeholder text is still there instead of the password"; ok=0; }
[ "$ok" = 1 ] || exit 1
echo "Format looks right."
[ -n "${GITHUB_ENV:-}" ] && echo "DATABASE_URL=$url" >> "$GITHUB_ENV"
exit 0
