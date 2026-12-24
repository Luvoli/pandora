-- Widget iPhone (Scriptable) : une clé par personne, qui ne donne accès qu'aux sorties (titre, date, type, affiche).
-- Seule l'empreinte de la clé est gardée ; refaire une clé coupe l'ancienne.
create table if not exists private.widget_keys (
  who text primary key check (who in ('w','s')),
  hash text not null unique,
  created_at timestamptz not null default now()
);
alter table private.widget_keys enable row level security;
revoke all on private.widget_keys from public, anon, authenticated;

create or replace function private.widget_who() returns text language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then (select l.state->'uid'->>(auth.uid()::text) from public.lists l where l.id = 'config') end $$;
revoke all on function private.widget_who() from public, anon, authenticated;

create or replace function public.widget_new_key() returns text language plpgsql volatile security definer set search_path to '' as $$
declare me text := private.widget_who(); k text;
begin
  -- ouvert à un seul compte pour l'instant
  if me is distinct from 'w' then raise exception 'non autorisé' using errcode = '42501'; end if;
  k := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.widget_keys(who, hash) values (me, encode(sha256(convert_to(k, 'UTF8')), 'hex'))
    on conflict (who) do update set hash = excluded.hash, created_at = now();
  return k;
end $$;

create or replace function public.widget_off() returns void language plpgsql volatile security definer set search_path to '' as $$
declare me text := private.widget_who();
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  delete from private.widget_keys where who = me;
end $$;

create or replace function public.widget_feed(k text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare me text; auj text := to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD');
begin
  if k is null or length(k) <> 64 then return null; end if;
  select x.who into me from private.widget_keys x where x.hash = encode(sha256(convert_to(k, 'UTF8')), 'hex');
  if me is null then return null; end if;
  return (with f as (
      select i.data->>'t' t, i.data->>'d' d, i.data->>'c' c, i.data->>'p' p from public.items i
      where i.data->>'c' in ('cine','stream') and coalesce(i.data->>'v','') <> 'true' and i.data->>me = 'true'
        and i.data->>'d' ~ '^\d{4}-\d\d-\d\d$' and coalesce(i.data->>'de','0') in ('0','false'))
    select jsonb_build_object(
      'bientot', (select coalesce(jsonb_agg(to_jsonb(a) order by a.d), '[]') from (select * from f where f.d > auj order by f.d limit 8) a),
      'sortis', (select coalesce(jsonb_agg(to_jsonb(b) order by b.d desc), '[]') from (select * from f where f.d <= auj order by f.d desc limit 8) b)));
end $$;

revoke all on function public.widget_new_key(), public.widget_off(), public.widget_feed(text) from public, anon, authenticated;
grant execute on function public.widget_new_key(), public.widget_off() to authenticated;
grant execute on function public.widget_feed(text) to anon;
