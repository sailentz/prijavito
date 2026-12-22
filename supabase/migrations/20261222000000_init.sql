-- Prijavi To — database schema
-- What is stored, what is published and when: see the product spec,
-- section "Data model and public data".

create extension if not exists postgis with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- ---------------------------------------------------------------------------
-- OpenStreetMap data for Belgrade. Empty here; filled by osm/import.sh.
-- ---------------------------------------------------------------------------
create schema if not exists osm;

create table osm.addresses (
  id           bigserial primary key,
  street       text not null,
  street_latin text,
  housenumber  text not null,
  geom         geometry(Point, 4326) not null
);
create index osm_addresses_geom_idx on osm.addresses using gist (geom);

create table osm.streets (
  osm_id     bigint primary key,
  name       text,
  name_latin text,
  highway    text,
  geom       geometry(LineString, 4326) not null
);
create index osm_streets_geom_idx on osm.streets using gist (geom);

create table osm.boundaries (
  osm_id      bigint primary key,
  name        text,
  name_latin  text,
  admin_level smallint,
  geom        geometry(MultiPolygon, 4326) not null
);
create index osm_boundaries_geom_idx on osm.boundaries using gist (geom);

revoke all on schema osm from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Reports: one anonymous record per report. No photos, plates, notes or
-- reporter identity are ever stored.
-- ---------------------------------------------------------------------------
create table public.reports (
  id               text primary key check (id ~ '^BG-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$'),
  registered_at    timestamptz not null default now(),
  device_time      timestamptz not null,
  lat              double precision,            -- nulled after 12 months
  lon              double precision,            -- nulled after 12 months
  accuracy_m       real not null,
  heading          real,
  street_osm_id    bigint,
  street_name      text,
  housenumber      text,
  municipality     text,
  violation_type   text not null,
  serious          boolean not null,
  photo_count      smallint not null check (photo_count between 1 and 4),
  photo_hashes     text[] not null,
  platform         text not null check (platform in ('ios', 'android')),
  send_status      text not null default 'registered' check (send_status in ('registered', 'sent', 'cancelled')),
  sent_at          timestamptz,
  followup         text not null default 'unanswered' check (followup in ('unanswered', 'replied', 'officer_came', 'no_reply')),
  followup_at      timestamptz,
  device_key       text,                        -- hash of a random install ID; nulled after 90 days
  edit_token_hash  text not null,               -- lets only the reporting phone change status/follow-up
  integrity        text not null check (integrity in ('pass', 'fail', 'unverified')),
  integrity_detail text
);

create index reports_registered_at_idx on public.reports (registered_at);
create index reports_device_key_idx on public.reports (device_key, registered_at);
create index reports_street_idx on public.reports (street_osm_id);
create index reports_public_idx on public.reports (send_status, integrity, registered_at);

-- iOS App Attest keys, one per app install.
create table public.devices (
  device_key       text primary key,
  platform         text not null,
  ios_key_id       text,
  ios_public_key   text,
  ios_sign_count   bigint not null default 0,
  created_at       timestamptz not null default now()
);

-- One-time challenges for App Attest.
create table public.challenges (
  challenge  text primary key,
  created_at timestamptz not null default now()
);

-- Remote configuration read by the app at start-up.
create table public.app_config (
  key   text primary key,
  value jsonb not null
);

insert into public.app_config (key, value) values
  ('settings', '{
    "to": ["servisnicentar@beograd.gov.rs"],
    "cc": ["inspekcija@beograd.gov.rs"],
    "policePhone": "192",
    "maxPhotos": 4,
    "staleMinutes": 15,
    "maxAccuracyMeters": 30,
    "photoWindowMinutes": 10,
    "photoMaxSpreadMeters": 100,
    "followupHours": 72,
    "publishDelayHours": 48,
    "photoLongSide": 1600,
    "photoQuality": 80,
    "websiteUrl": "https://prijavi.to"
  }'::jsonb);

-- The 17 city municipalities, matched against OpenStreetMap boundary names.
create table public.municipality_names (
  latin    text primary key,
  cyrillic text not null
);
insert into public.municipality_names (latin, cyrillic) values
  ('Barajevo', 'Барајево'), ('Voždovac', 'Вождовац'), ('Vračar', 'Врачар'),
  ('Grocka', 'Гроцка'), ('Zvezdara', 'Звездара'), ('Zemun', 'Земун'),
  ('Lazarevac', 'Лазаревац'), ('Mladenovac', 'Младеновац'), ('Novi Beograd', 'Нови Београд'),
  ('Obrenovac', 'Обреновац'), ('Palilula', 'Палилула'), ('Rakovica', 'Раковица'),
  ('Savski venac', 'Савски венац'), ('Sopot', 'Сопот'), ('Stari grad', 'Стари град'),
  ('Surčin', 'Сурчин'), ('Čukarica', 'Чукарица');

-- ---------------------------------------------------------------------------
-- Access: the tables are closed to the public. Edge functions use the
-- service role. The public reads only the views and app_config.
-- ---------------------------------------------------------------------------
alter table public.reports enable row level security;
alter table public.devices enable row level security;
alter table public.challenges enable row level security;
alter table public.app_config enable row level security;
alter table public.municipality_names enable row level security;

create policy app_config_read on public.app_config for select to anon, authenticated using (true);
grant select on public.app_config to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Serbian Cyrillic → Latin (OSM street names are mostly Cyrillic).
-- ---------------------------------------------------------------------------
create or replace function public.sr_latin(t text) returns text
language plpgsql immutable as $$
declare
  result text := t;
  pairs text[][] := array[
    ['Љ','Lj'],['Њ','Nj'],['Џ','Dž'],['љ','lj'],['њ','nj'],['џ','dž'],
    ['А','A'],['Б','B'],['В','V'],['Г','G'],['Д','D'],['Ђ','Đ'],['Е','E'],['Ж','Ž'],['З','Z'],['И','I'],
    ['Ј','J'],['К','K'],['Л','L'],['М','M'],['Н','N'],['О','O'],['П','P'],['Р','R'],['С','S'],['Т','T'],
    ['Ћ','Ć'],['У','U'],['Ф','F'],['Х','H'],['Ц','C'],['Ч','Č'],['Ш','Š'],
    ['а','a'],['б','b'],['в','v'],['г','g'],['д','d'],['ђ','đ'],['е','e'],['ж','ž'],['з','z'],['и','i'],
    ['ј','j'],['к','k'],['л','l'],['м','m'],['н','n'],['о','o'],['п','p'],['р','r'],['с','s'],['т','t'],
    ['ћ','ć'],['у','u'],['ф','f'],['х','h'],['ц','c'],['ч','č'],['ш','š']
  ];
  i int;
begin
  if t is null then return null; end if;
  for i in 1 .. array_length(pairs, 1) loop
    result := replace(result, pairs[i][1], pairs[i][2]);
  end loop;
  return result;
end $$;

-- ---------------------------------------------------------------------------
-- Address lookup from the OpenStreetMap extract (schema "osm", loaded by
-- osm/import.sh). plpgsql so the migration runs before the import.
-- ---------------------------------------------------------------------------
create or replace function public.geocode_point(p_lat double precision, p_lon double precision)
returns table (street text, housenumber text, municipality text, street_osm_id bigint, street_name text)
language plpgsql stable security definer set search_path = public, osm, extensions as $$
declare
  pt geometry := st_setsrid(st_makepoint(p_lon, p_lat), 4326);
begin
  return query
  with addr as (
    select coalesce(a.street_latin, public.sr_latin(a.street)) as street, a.housenumber
    from osm.addresses a
    where st_dwithin(a.geom::geography, pt::geography, 60)
    order by a.geom <-> pt
    limit 1
  ),
  seg as (
    select s.osm_id, coalesce(s.name_latin, public.sr_latin(s.name)) as name
    from osm.streets s
    where s.name is not null and st_dwithin(s.geom::geography, pt::geography, 50)
    order by s.geom <-> pt
    limit 1
  ),
  muni as (
    select m.latin
    from osm.boundaries b
    join public.municipality_names m
      on b.name in (m.latin, m.cyrillic) or b.name_latin = m.latin
    where st_contains(b.geom, pt)
    order by st_area(b.geom)
    limit 1
  )
  select
    coalesce((select addr.street from addr), (select seg.name from seg)),
    (select addr.housenumber from addr),
    (select muni.latin from muni),
    (select seg.osm_id from seg),
    (select seg.name from seg);
end $$;

-- True when the point is inside one of the 17 municipalities.
create or replace function public.inside_belgrade(p_lat double precision, p_lon double precision)
returns boolean
language plpgsql stable security definer set search_path = public, osm, extensions as $$
begin
  return exists (
    select 1 from osm.boundaries b
    join public.municipality_names m
      on b.name in (m.latin, m.cyrillic) or b.name_latin = m.latin
    where st_contains(b.geom, st_setsrid(st_makepoint(p_lon, p_lat), 4326))
  );
end $$;

revoke all on function public.geocode_point(double precision, double precision) from public, anon, authenticated;
revoke all on function public.inside_belgrade(double precision, double precision) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- PUBLIC VIEWS. Only sent reports that passed the integrity check, only
-- 48 hours after registration, street-level position, time to the hour.
-- These views deliberately run with the owner's rights (not security_invoker)
-- so the public can read this projection without reading the table.
-- ---------------------------------------------------------------------------
create view public.public_reports as
select
  r.street_osm_id,
  r.street_name,
  r.municipality,
  r.violation_type,
  r.serious,
  -- Belgrade local time, to the hour
  date_trunc('hour', r.registered_at at time zone 'Europe/Belgrade') as hour,
  r.followup
from public.reports r
where r.send_status = 'sent'
  and r.integrity = 'pass'
  and r.registered_at <= now() - interval '48 hours';

-- Reports per street segment in the last 90 days, with the street geometry.
create view public.public_segments as
select
  p.street_osm_id,
  p.street_name,
  p.municipality,
  count(*)::int as reports,
  count(*) filter (where p.serious)::int as serious_reports,
  st_asgeojson(s.geom, 6)::jsonb as geometry
from public.public_reports p
left join osm.streets s on s.osm_id = p.street_osm_id
where p.hour >= (now() at time zone 'Europe/Belgrade') - interval '90 days' and p.street_osm_id is not null
group by p.street_osm_id, p.street_name, p.municipality, s.geom;

-- Monthly numbers per municipality. Shares are over reports whose reporter
-- answered the 72-hour question.
create view public.public_municipality_stats as
select
  date_trunc('month', p.hour)::date as month,
  p.municipality,
  count(*)::int as reports,
  count(*) filter (where p.followup <> 'unanswered')::int as with_followup,
  count(*) filter (where p.followup in ('replied', 'officer_came'))::int as answered,
  count(*) filter (where p.followup = 'officer_came')::int as officer_came,
  count(*) filter (where p.followup = 'no_reply')::int as no_reply
from public.public_reports p
group by 1, 2;

-- Top segments by repeat reports, last 30 days (structural-fix candidates).
create view public.public_hotspots as
select street_osm_id, street_name, municipality, count(*)::int as reports
from public.public_reports
where hour >= (now() at time zone 'Europe/Belgrade') - interval '30 days' and street_osm_id is not null
group by 1, 2, 3
order by reports desc
limit 20;

grant select on public.public_reports, public.public_segments,
  public.public_municipality_stats, public.public_hotspots to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Retention (pg_cron, daily at 03:17).
-- ---------------------------------------------------------------------------
select cron.schedule('prijavi-retention', '17 3 * * *', $$
  update public.reports set device_key = null
    where device_key is not null and registered_at < now() - interval '90 days';
  update public.reports set lat = null, lon = null
    where lat is not null and registered_at < now() - interval '12 months';
  delete from public.reports
    where send_status = 'registered' and registered_at < now() - interval '7 days';
  delete from public.challenges where created_at < now() - interval '1 day';
$$);
