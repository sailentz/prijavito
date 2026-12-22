#!/usr/bin/env bash
# Applies the database migration to a throwaway local PostgreSQL 16 with
# PostGIS and pg_cron, then checks the rules that matter most:
#   - address lookup from OpenStreetMap data (Cyrillic → Latin)
#   - only the 17 municipalities count as Belgrade
#   - public views show only sent, verified reports older than 48 hours
#   - the anonymous role can read the views but not the reports table
#
# Needs: postgresql-16, postgresql-16-postgis-3, postgresql-16-cron
#   Ubuntu: sudo apt-get install -y postgresql-16 postgresql-16-postgis-3 postgresql-16-cron
# Usage: scripts/test-db.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
PORT="${PGPORT_TEST:-5444}"
DATA="$(mktemp -d)"
SOCK="$(mktemp -d)"

as_pg() {
  if [ "$(id -u)" = "0" ]; then
    id postgres >/dev/null 2>&1 || useradd -m postgres
    chown -R postgres "$DATA" "$SOCK"
    su postgres -c "$*"
  else
    bash -c "$*"
  fi
}

cleanup() { as_pg "$PGBIN/pg_ctl -D $DATA -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$DATA" "$SOCK"; }
trap cleanup EXIT

as_pg "$PGBIN/initdb -D $DATA -U postgres -A trust" >/dev/null
cat >> "$DATA/postgresql.conf" <<CONF
shared_preload_libraries = 'pg_cron'
cron.database_name = 'postgres'
port = $PORT
unix_socket_directories = '$SOCK'
listen_addresses = ''
CONF
as_pg "$PGBIN/pg_ctl -D $DATA -l $DATA/log -w start" >/dev/null

PSQL=(psql -h "$SOCK" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)

# Roles and schema that Supabase provides.
"${PSQL[@]}" -c "create schema extensions; create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  alter database postgres set search_path = \"\$user\", public, extensions;"

echo "Applying migrations…"
for f in "$ROOT"/supabase/migrations/*.sql; do "${PSQL[@]}" -f "$f" >/dev/null; done

echo "Checking rules…"
"${PSQL[@]}" <<'SQL'
insert into osm.boundaries values
  (1, 'Градска општина Звездара', 'Gradska opština Zvezdara', 8, st_multi(st_geomfromtext('POLYGON((20.46 44.79, 20.53 44.79, 20.53 44.83, 20.46 44.83, 20.46 44.79))', 4326))),
  (3, 'Барајево', 'Barajevo', 9, st_multi(st_geomfromtext('POLYGON((20.38 44.55, 20.42 44.55, 20.42 44.58, 20.38 44.58, 20.38 44.55))', 4326))),
  (2, 'Град Београд', 'Grad Beograd', 6, st_multi(st_geomfromtext('POLYGON((20.0 44.5, 20.9 44.5, 20.9 45.0, 20.0 45.0, 20.0 44.5))', 4326)));
insert into osm.streets values
  (100, 'Булевар краља Александра', null, 'primary', st_geomfromtext('LINESTRING(20.4780 44.8050, 20.4800 44.8052)', 4326));
insert into osm.addresses (street, street_latin, housenumber, geom) values
  ('Булевар краља Александра', null, '73', st_geomfromtext('POINT(20.47915 44.80525)', 4326));

do $$
declare g record;
begin
  select * into g from geocode_point(44.80512, 20.47911);
  if g.street <> 'Bulevar kralja Aleksandra' or g.housenumber <> '73' or g.municipality <> 'Zvezdara' or g.street_osm_id <> 100 then
    raise exception 'geocode_point returned %', row_to_json(g);
  end if;
  if not inside_belgrade(44.80512, 20.47911) then raise exception 'Zvezdara should be inside Belgrade'; end if;
  if inside_belgrade(44.60, 20.30) then raise exception 'city-level boundary alone must not count'; end if;
  if inside_belgrade(45.25, 19.85) then raise exception 'Novi Sad must be outside'; end if;
  if inside_belgrade(44.565, 20.40) then raise exception 'a same-named village (admin_level 9) must not count as the municipality'; end if;
end $$;

insert into reports (id, registered_at, device_time, lat, lon, accuracy_m, street_osm_id, street_name, municipality,
  violation_type, serious, photo_count, photo_hashes, platform, send_status, followup, device_key, edit_token_hash, integrity)
values
  ('BG-AAAAAA', now() - interval '3 days', now(), 44.8, 20.47, 8, 100, 'Bulevar kralja Aleksandra', 'Zvezdara', 'trotoar', false, 1, array['x'], 'android', 'sent', 'no_reply', 'k', 'h', 'pass'),
  ('BG-BBBBBB', now() - interval '1 day',  now(), 44.8, 20.47, 8, 100, 'Bulevar kralja Aleksandra', 'Zvezdara', 'trotoar', false, 1, array['x'], 'ios', 'sent', 'unanswered', 'k', 'h', 'pass'),
  ('BG-CCCCCC', now() - interval '3 days', now(), 44.8, 20.47, 8, 100, 'Bulevar kralja Aleksandra', 'Zvezdara', 'trotoar', false, 1, array['x'], 'ios', 'sent', 'replied', 'k', 'h', 'fail'),
  ('BG-DDDDDD', now() - interval '3 days', now(), 44.8, 20.47, 8, 100, 'Bulevar kralja Aleksandra', 'Zvezdara', 'trotoar', false, 1, array['x'], 'ios', 'cancelled', 'unanswered', 'k', 'h', 'pass');

do $$
begin
  if (select count(*) from public_reports) <> 1 then
    raise exception 'public_reports should hold only the sent, verified report older than 48 h, got %', (select count(*) from public_reports);
  end if;
  if (select reports from public_segments where street_osm_id = 100) <> 1 then raise exception 'public_segments count wrong'; end if;
  if (select no_reply from public_municipality_stats where municipality = 'Zvezdara') <> 1 then raise exception 'stats wrong'; end if;
end $$;

set role anon;
do $$
begin
  perform count(*) from public_reports;
  perform value from app_config where key = 'settings';
  begin
    perform count(*) from reports;
    raise exception 'anon must not read the reports table';
  exception when insufficient_privilege then null;
  end;
  begin
    perform geocode_point(44.8, 20.47);
    raise exception 'anon must not call geocode_point';
  exception when insufficient_privilege then null;
  end;
end $$;
SQL

echo "Checking what the server functions may do (service_role)…"
"${PSQL[@]}" <<'SQL'
set role service_role;
do $$
declare g record;
begin
  insert into challenges (challenge) values ('test');
  delete from challenges where challenge = 'test';
  perform count(*) from reports;
  update reports set followup = 'replied' where id = 'BG-AAAAAA';
  perform count(*) from devices;
  perform value from app_config where key = 'settings';
  select * into g from geocode_point(44.80512, 20.47911);
  if g.municipality <> 'Zvezdara' then raise exception 'service_role geocode failed'; end if;
  if not inside_belgrade(44.80512, 20.47911) then raise exception 'service_role inside_belgrade failed'; end if;
end $$;
SQL

echo "Database checks passed."
