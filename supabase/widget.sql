-- Widgets iPhone (Scriptable) : une clé par personne et par widget (« sorties » ou « salle »).
-- Chaque clé ne lit que son widget : titre, date, type et affiche pour les sorties ; titre, affiche, jours et heure de la dernière séance pour les films en salle (jamais le nom des cinémas).
-- Seule l'empreinte de la clé est gardée ; refaire une clé coupe l'ancienne du même widget, pas l'autre.
create table if not exists private.widget_keys (
  who text primary key check (who in ('w','s')),
  hash text not null unique,
  created_at timestamptz not null default now()
);
alter table private.widget_keys add column if not exists sorte text not null default 'sorties' check (sorte in ('sorties','salle'));
alter table private.widget_keys drop constraint if exists widget_keys_pkey;
alter table private.widget_keys add primary key (who, sorte);
alter table private.widget_keys enable row level security;
revoke all on private.widget_keys from public, anon, authenticated;

create or replace function private.widget_who() returns text language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then (select l.state->'uid'->>(auth.uid()::text) from public.lists l where l.id = 'config') end $$;
revoke all on function private.widget_who() from public, anon, authenticated;

drop function if exists public.widget_new_key();
create or replace function public.widget_new_key(sorte text default 'sorties') returns text language plpgsql volatile security definer set search_path to '' as $$
declare me text := private.widget_who(); k text;
begin
  -- ouvert à un seul compte pour l'instant
  if me is distinct from 'w' then raise exception 'non autorisé' using errcode = '42501'; end if;
  if sorte is null or sorte not in ('sorties','salle') then raise exception 'widget inconnu' using errcode = '22023'; end if;
  k := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.widget_keys as w (who, sorte, hash) values (me, widget_new_key.sorte, encode(sha256(convert_to(k, 'UTF8')), 'hex'))
    on conflict on constraint widget_keys_pkey do update set hash = excluded.hash, created_at = now();
  return k;
end $$;

create or replace function public.widget_off() returns void language plpgsql volatile security definer set search_path to '' as $$
declare me text := private.widget_who();
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  delete from private.widget_keys where who = me;
end $$;

-- ce qu'ouvre un widget qu'on touche : le raccourci « Pandora » de l'iPhone (webapp://… n'ouvre rien sous iOS 27.2). Changer cette ligne suffit, sans recopier le widget
create or replace function private.widget_lien() returns text language sql immutable set search_path to '' as $$ select 'shortcuts://run-shortcut?name=Pandora' $$;
revoke all on function private.widget_lien() from public, anon, authenticated;

create or replace function public.widget_feed(k text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare me text; auj text := to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD');
begin
  if k is null or length(k) <> 64 then return null; end if;
  select x.who into me from private.widget_keys x where x.sorte = 'sorties' and x.hash = encode(sha256(convert_to(k, 'UTF8')), 'hex');
  if me is null then return null; end if;
  return (with f as (
      select i.data->>'t' t, i.data->>'d' d, i.data->>'c' c, i.data->>'p' p from public.items i
      where i.data->>'c' in ('cine','stream') and coalesce(i.data->>'v','') <> 'true' and i.data->>me = 'true'
        and i.data->>'d' ~ '^\d{4}-\d\d-\d\d$' and coalesce(i.data->>'de','0') in ('0','false'))
    select jsonb_build_object('u', private.widget_lien(),
      'bientot', (select coalesce(jsonb_agg(to_jsonb(a) order by a.d), '[]') from (select * from f where f.d > auj order by f.d limit 8) a),
      'sortis', (select coalesce(jsonb_agg(to_jsonb(b) order by b.d desc), '[]') from (select * from f where f.d <= auj order by f.d desc limit 8) b)));
end $$;

-- films de la liste qui passent en ce moment : pour chacun, les jours restants avec l'heure de la dernière séance
create or replace function public.widget_salle(k text) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare me text; auj text := to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD');
begin
  if k is null or length(k) <> 64 then return null; end if;
  select x.who into me from private.widget_keys x where x.sorte = 'salle' and x.hash = encode(sha256(convert_to(k, 'UTF8')), 'hex');
  if me is null then return null; end if;
  return (select jsonb_build_object('u', private.widget_lien(), 'films', coalesce(jsonb_agg(jsonb_build_object('t', a.t, 'p', a.p, 'c', a.c, 'k', a.k, 'j', a.j) order by a.k desc, a.j->(-1)->>0, jsonb_array_length(a.j), (a.c = 'cine'), a.j->0->>0, a.r, a.t), '[]')) -- même ordre que UI.salle (ui.js)
    from (select i.data->>'t' t, i.data->>'p' p, i.data->>'c' c, case when f->>'k' = '1' then 1 else 0 end k,
        case when i.data->>'r' ~ '^-?[0-9.]+$' then (i.data->>'r')::numeric else 1e12 end r,
        (select jsonb_agg(jsonb_build_array(d.key, (select max(lpad(h, 5, '0')) from jsonb_array_elements(d.value) s, jsonb_array_elements_text(s->'h') h)) order by d.key)
          from jsonb_each(f->'j') d where d.key ~ '^\d{4}-\d\d-\d\d$' and d.key >= auj) j
      from public.lists l cross join lateral jsonb_array_elements(l.state->'films') f join public.items i on i.id::text = f->>'id'
      where l.id = 'seances' and coalesce(i.data->>'v','') <> 'true' and i.data->>me = 'true' limit 60) a
    where a.j is not null);
end $$;

revoke all on function public.widget_new_key(text), public.widget_off(), public.widget_feed(text), public.widget_salle(text) from public, anon, authenticated;
grant execute on function public.widget_new_key(text), public.widget_off() to authenticated;
grant execute on function public.widget_feed(text), public.widget_salle(text) to anon;
