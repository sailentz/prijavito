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

echo "1/4 Getting Belgrade's OpenStreetMap data…"
# Geofabrik first (whole Serbia, then cut to Belgrade). Geofabrik refuses
# connections from some cloud servers, GitHub's included, so the fallback asks
# the Overpass API for exactly the data we use, inside the same box.
BBOX_S=44.2; BBOX_W=19.95; BBOX_N=45.1; BBOX_E=20.9
from_geofabrik() {
  curl -4 -L --fail --retry 2 --retry-delay 5 --connect-timeout 20 \
    -o "$WORK/serbia.osm.pbf" https://download.geofabrik.de/europe/serbia-latest.osm.pbf || return 1
  echo "2/4 Cutting out the City of Belgrade…"
  osmium extract --overwrite --strategy smart \
    --bbox "$BBOX_W,$BBOX_S,$BBOX_E,$BBOX_N" \
    -o "$WORK/belgrade.osm.pbf" "$WORK/serbia.osm.pbf"
}
from_overpass() {
  local query="[out:xml][timeout:900][maxsize:1073741824][bbox:$BBOX_S,$BBOX_W,$BBOX_N,$BBOX_E];
(
  nwr[\"addr:housenumber\"][\"addr:street\"];
  way[\"highway\"~\"^(primary|secondary|tertiary|residential|unclassified|living_street|service|pedestrian|primary_link|secondary_link|tertiary_link|trunk)$\"][\"name\"];
  relation[\"boundary\"=\"administrative\"][\"admin_level\"~\"^[6-9]$\"];
);
(._;>;);
out body;"
  local server
  for server in https://overpass-api.de/api/interpreter https://overpass.kumi.systems/api/interpreter; do
    echo "   asking $server (can take several minutes)…"
    if curl -4 -L --fail --retry 2 --retry-delay 30 --connect-timeout 30 --max-time 1800 \
         --data-urlencode "data=$query" -o "$WORK/belgrade.osm" "$server" \
       && grep -q "<osm" "$WORK/belgrade.osm" && ! grep -q "<remark> runtime error" "$WORK/belgrade.osm"; then
      echo "2/4 Sorting…"
      osmium sort --overwrite -o "$WORK/belgrade.osm.pbf" "$WORK/belgrade.osm"
      return 0
    fi
    echo "   $server failed"
  done
  return 1
}
from_geofabrik || { echo "   Geofabrik not reachable; using the Overpass API."; from_overpass; }
osmium fileinfo -e "$WORK/belgrade.osm.pbf" | grep -E "Number of (nodes|ways|relations)" || true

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
  left join osm.boundaries b on b.admin_level = 8
    and (b.name in ('Градска општина ' || m.cyrillic, m.cyrillic) or b.name_latin in ('Gradska opština ' || m.latin, m.latin))
  group by m.latin order by m.latin;"
psql "$DATABASE_URL" -At -c "select 'addresses: ' || count(*) from osm.addresses;"
psql "$DATABASE_URL" -At -c "select 'streets: ' || count(*) from osm.streets;"
echo "Done."
