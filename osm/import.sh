#!/usr/bin/env bash
# Loads Belgrade's addresses, streets and municipality boundaries from
# OpenStreetMap into the "osm" schema of the Supabase database.
#
# Needs: osm2pgsql (1.9 or newer), osmium-tool, psql, curl.
#   macOS:  brew install osm2pgsql osmium-tool libpq
#   Ubuntu: sudo apt install osm2pgsql osmium-tool postgresql-client curl
#
# Usage:
#   export DATABASE_URL='postgresql://postgres:<password>@db.<project>.supabase.co:5432/postgres'
#   ./osm/import.sh
#
# Run it once after the first deploy, then every few months to pick up map changes.
set -euo pipefail

: "${DATABASE_URL:?Set DATABASE_URL to the Supabase direct connection string}"

HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${HERE}/.work"
mkdir -p "$WORK"

echo "1/4 Downloading the Serbia extract…"
# IPv4 only (GitHub's runners have no IPv6), with retries and a second mirror.
download() { curl -4 -L --fail --retry 5 --retry-delay 10 --retry-all-errors --connect-timeout 30 -o "$WORK/serbia.osm.pbf" "$1"; }
download https://download.geofabrik.de/europe/serbia-latest.osm.pbf \
  || download https://download.openstreetmap.fr/extracts/europe/serbia-latest.osm.pbf

echo "2/4 Cutting out the City of Belgrade…"
osmium extract --overwrite --strategy smart \
  --bbox 19.95,44.2,20.9,45.1 \
  -o "$WORK/belgrade.osm.pbf" "$WORK/serbia.osm.pbf"

echo "3/4 Loading into the staging schema…"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -c 'create schema if not exists osm_import;'
osm2pgsql --create --slim --drop --output=flex \
  --style "$HERE/belgrade.lua" \
  -d "$DATABASE_URL" \
  "$WORK/belgrade.osm.pbf"

echo "4/4 Copying into the osm schema…"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
begin;
truncate osm.addresses, osm.streets, osm.boundaries;
insert into osm.addresses (street, street_latin, housenumber, geom)
  select street, street_latin, housenumber, geom from osm_import.addresses;
insert into osm.streets (osm_id, name, name_latin, highway, geom)
  select way_id, name, name_latin, highway, geom from osm_import.streets;
insert into osm.boundaries (osm_id, name, name_latin, admin_level, geom)
  select relation_id, name, name_latin, admin_level, geom from osm_import.boundaries;
drop schema osm_import cascade;
commit;
analyze osm.addresses; analyze osm.streets; analyze osm.boundaries;
SQL

echo
echo "Municipalities found (expect all 17):"
psql "$DATABASE_URL" -At -c "
  select m.latin || ' — ' || coalesce(string_agg(distinct b.admin_level::text, ','), 'NOT FOUND')
  from public.municipality_names m
  left join osm.boundaries b on b.name in (m.latin, m.cyrillic) or b.name_latin = m.latin
  group by m.latin order by m.latin;"
psql "$DATABASE_URL" -At -c "select 'addresses: ' || count(*) from osm.addresses;"
psql "$DATABASE_URL" -At -c "select 'streets: ' || count(*) from osm.streets;"
echo "Done."
