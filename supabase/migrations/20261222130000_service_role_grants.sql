-- Newer Supabase projects don't grant table privileges to the built-in roles
-- by default. The edge functions run as service_role: give it exactly what
-- they use, and nothing to anon beyond the public views and app_config.

grant usage on schema public to service_role;

grant select, insert, update, delete on public.reports    to service_role;
grant select, insert, update, delete on public.devices    to service_role;
grant select, insert, delete         on public.challenges to service_role;
grant select                         on public.app_config to service_role;

grant execute on function public.geocode_point(double precision, double precision) to service_role;
grant execute on function public.inside_belgrade(double precision, double precision) to service_role;

grant select on public.public_reports, public.public_segments,
  public.public_municipality_stats, public.public_hotspots to service_role;
