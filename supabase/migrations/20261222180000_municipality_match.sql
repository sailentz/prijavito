-- OpenStreetMap names Belgrade's municipalities "Градска општина Звездара"
-- (name:sr-Latn "Gradska opština Zvezdara") at admin_level 8. The first
-- version matched bare names, which hit same-named villages and settlements
-- (admin_level 9) instead. Match level-8 boundaries, with or without the prefix.

create or replace function public.municipality_at(pt geometry)
returns text
language plpgsql stable security definer set search_path = public, osm, extensions as $$
declare result text;
begin
  select m.latin into result
  from osm.boundaries b
  join public.municipality_names m
    on b.name in ('Градска општина ' || m.cyrillic, m.cyrillic)
    or b.name_latin in ('Gradska opština ' || m.latin, m.latin)
  where b.admin_level = 8 and st_contains(b.geom, pt)
  order by st_area(b.geom)
  limit 1;
  return result;
end $$;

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
  )
  select
    coalesce((select addr.street from addr), (select seg.name from seg)),
    (select addr.housenumber from addr),
    public.municipality_at(pt),
    (select seg.osm_id from seg),
    (select seg.name from seg);
end $$;

create or replace function public.inside_belgrade(p_lat double precision, p_lon double precision)
returns boolean
language plpgsql stable security definer set search_path = public, osm, extensions as $$
begin
  return public.municipality_at(st_setsrid(st_makepoint(p_lon, p_lat), 4326)) is not null;
end $$;

revoke all on function public.municipality_at(geometry) from public, anon, authenticated;
grant execute on function public.municipality_at(geometry) to service_role;
