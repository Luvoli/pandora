-- Notifications sur téléphone, et la cloche du site. Tout est dans le schéma private (jamais exposé) ; les pages passent par six fonctions réservées aux membres.
create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists private.push_subs (
  endpoint text primary key, p256dh text not null, auth text not null,
  who text not null check (who in ('w','s')), kinds text[] not null default '{}', at timestamptz not null default now());
create table if not exists private.push_queue (
  id bigint generated always as identity primary key, who text, kind text not null, endpoint text,
  title text not null, body text not null, url text not null default './', tag text not null, at timestamptz not null default now());
-- la cloche : tout ce qui a été annoncé à chacun (x = la liste complète, [{t titre, i id de la liste, s suite, p affiche, m fiche de Monde}]), et le dernier numéro vu
create table if not exists private.news (
  id bigint generated always as identity primary key, who text not null check (who in ('w','s')), kind text not null, title text not null, x jsonb not null, at timestamptz not null default now());
create index if not exists news_who on private.news (who, id desc);
create table if not exists private.news_vu (who text primary key check (who in ('w','s')), id bigint not null);
alter table private.push_queue add column if not exists news bigint;
create table if not exists private.push_adds (who text not null, item text not null, at timestamptz not null default now(), primary key (who, item));
create table if not exists private.push_days (k text primary key, d date not null);
alter table private.push_subs enable row level security;
alter table private.push_queue enable row level security;
alter table private.push_adds enable row level security;
alter table private.push_days enable row level security;
alter table private.news enable row level security;
alter table private.news_vu enable row level security;
revoke all on private.push_subs, private.push_queue, private.push_adds, private.push_days, private.news, private.news_vu from public, anon, authenticated;

/* ---------- appareils ---------- */
create or replace function public.push_save(e text, p text, a text, k text[]) returns void language plpgsql security definer set search_path to '' as $$
declare me text := private.widget_who();
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  if e is null or length(e) > 1000 or e !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'
     or p !~ '^[A-Za-z0-9_-]{87}$' or a !~ '^[A-Za-z0-9_-]{22}$' or k is null or not k <@ array['cine','demain','ajout','suite'] then
    raise exception 'refusé' using errcode = '22023'; end if;
  insert into private.push_subs(endpoint, p256dh, auth, who, kinds) values (e, p, a, me, k)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, who = excluded.who, kinds = excluded.kinds, at = now();
  delete from private.push_subs where who = me and endpoint not in (select endpoint from private.push_subs where who = me order by at desc limit 6);
end $$;
create or replace function public.push_mine(e text) returns text[] language sql stable security definer set search_path to '' as $$
  select kinds from private.push_subs where endpoint = e and who = private.widget_who() $$;
create or replace function public.push_off(e text) returns void language sql security definer set search_path to '' as $$
  delete from private.push_subs where endpoint = e and who = private.widget_who() $$;
create or replace function public.push_test(e text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from private.push_subs where endpoint = e and who = private.widget_who()) then raise exception 'non autorisé' using errcode = '42501'; end if;
  delete from private.push_queue where endpoint = e;
  insert into private.push_queue(kind, endpoint, title, body, tag) values ('essai', e, 'Ça marche !', 'Les notifications de Pandora arrivent bien ici.', 'essai');
end $$;

/* ---------- envoi (réservé au serveur) ---------- */
create or replace function public.push_gone(e text) returns void language sql security definer set search_path to '' as $$ delete from private.push_subs where endpoint = e $$;

/* ---------- textes ---------- */
create or replace function private.push_list(t text[]) returns text language sql immutable set search_path to '' as $$
  select case cardinality(t) when 1 then t[1] when 2 then t[1]||' et '||t[2] when 3 then t[1]||', '||t[2]||' et '||t[3]
    else t[1]||', '||t[2]||', '||t[3]||' et '||(cardinality(t)-3)||case when cardinality(t) = 4 then ' autre' else ' autres' end end $$;
-- « Titre (année) » ; pour une saison, l'année de la saison et pas celle du début de la série
create or replace function private.push_year(d jsonb) returns text language sql immutable set search_path to '' as $$
  select case when coalesce(d->>'se','0') <> '0' then coalesce(substring(d->>'d' from '^\d{4}'), substring(d->>'y' from '^\d{4}$'))
    else coalesce(substring(d->>'y' from '^\d{4}'), substring(d->>'d' from '^\d{4}')) end $$;
create or replace function private.push_name(d jsonb) returns text language sql immutable set search_path to '' as $$
  select (d->>'t')||coalesce(' ('||private.push_year(d)||')', '') $$;
-- ce qui est automatique ne part jamais la nuit : entre 23 h et 8 h, l'envoi attend 8 h ; un ajout de l'autre part tout de suite
create or replace function private.push_due(t timestamptz default now()) returns timestamptz language sql stable set search_path to '' as $$
  select case when h >= 23 then (date_trunc('day', l) + interval '32 hours') at time zone 'Europe/Paris'
              when h < 8 then (date_trunc('day', l) + interval '8 hours') at time zone 'Europe/Paris' else t end
  from (select t at time zone 'Europe/Paris' l, extract(hour from t at time zone 'Europe/Paris') h) x $$;
create or replace function private.push_noms(x jsonb) returns text[] language sql immutable set search_path to '' as $$
  select array_agg(e->>'t' order by n) from jsonb_array_elements(x) with ordinality z(e, n) $$;

/* ---------- la cloche ---------- */
-- prévient les pages ouvertes de cette personne (canal privé « pandora »)
create or replace function private.news_dire(p_who text) returns void language plpgsql security definer set search_path to '' as $$
begin perform realtime.send(jsonb_build_object('k', p_who), 'news', 'pandora', true); exception when others then null; end $$;
create or replace function private.news_put(p_who text, p_kind text, p_title text, p_x jsonb) returns bigint language plpgsql security definer set search_path to '' as $$
declare n bigint;
begin
  insert into private.news(who, kind, title, x) values (p_who, p_kind, p_title, p_x) returning id into n;
  delete from private.news where at < now() - interval '60 days';
  perform private.news_dire(p_who);
  return n;
end $$;
-- n = nombre de choses pas encore vues, h = numéro du plus récent, l = les annonces des 30 derniers jours ; ce qui a été supprimé de la liste depuis n'y est plus
create or replace function private.news_de(me text) returns jsonb language sql stable security definer set search_path to '' as $$
  with e as (select n.*, n.id > coalesce((select v.id from private.news_vu v where v.who = news_de.me), 0) neuf from private.news n where n.who = news_de.me and n.at > now() - interval '30 days' order by n.id desc limit 40),
    l as (select e.id, e.kind, e.title, e.at, e.neuf, (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('t', coalesce(i.data->>'t', a->>'t'), 'i', i.id, 'y', private.push_year(i.data), 'c', i.data->>'c', 'p', coalesce(i.data->>'p', a->>'p'), 's', a->>'s', 'm', a->>'m')) order by o)
        from jsonb_array_elements(e.x) with ordinality z(a, o) left join public.items i on i.id = a->>'i' where a->>'i' is null or i.id is not null) x from e)
    select jsonb_build_object('n', coalesce(sum(case when kind = 'soiree' then 1 else jsonb_array_length(x) end) filter (where neuf), 0), 'h', coalesce(max(id), 0),
      'l', coalesce(jsonb_agg(jsonb_build_object('id', id, 'k', kind, 't', title, 'at', (extract(epoch from at) * 1000)::bigint, 'neuf', neuf, 'x', x) order by id desc), '[]')) from l where x is not null $$;
create or replace function public.nouvelles() returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare me text := private.widget_who();
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  return private.news_de(me);
end $$;
-- ce qui part maintenant ; n = le nombre à mettre sur l'icône
create or replace function public.push_take() returns jsonb language sql security definer set search_path to '' as $$
  with q as (delete from private.push_queue where at <= now() returning *)
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'title', q.title, 'body', q.body, 'url', q.url, 'tag', q.tag, 'n', private.news_de(s.who)->'n')), '[]')
  from q join private.push_subs s on case when q.endpoint is null then s.who = q.who and q.kind = any(s.kinds) else s.endpoint = q.endpoint end
  where q.at > now() - interval '1 day' $$;
-- la cloche a été ouverte : tout est vu jusqu'à ce numéro ; un message pas encore envoyé pour une chose déjà vue ne part plus
create or replace function public.nouvelles_vues(h bigint) returns void language plpgsql security definer set search_path to '' as $$
declare me text := private.widget_who(); v bigint;
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  select max(id) into v from private.news where who = me and id <= h;
  if v is null or v <= coalesce((select id from private.news_vu where who = me), 0) then return; end if;
  insert into private.news_vu(who, id) values (me, v) on conflict (who) do update set id = excluded.id;
  delete from private.push_queue where who = me and news <= v and at > now();
  perform private.news_dire(me);
end $$;

drop function if exists private.push_put(text, text, text, text[]);
create or replace function private.push_put(p_who text, p_kind text, p_title text, p_x jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  if coalesce(jsonb_array_length(p_x), 0) = 0 then return; end if;
  insert into private.push_queue(who, kind, title, body, url, tag, at, news)
  values (p_who, p_kind, p_title, left(private.push_list(private.push_noms(p_x)), 300), './watchlist.html', p_kind||'-'||to_char(now(), 'YYYYMMDDHH24MI'), case when p_kind = 'ajout' then now() else private.push_due() end, private.news_put(p_who, p_kind, p_title, p_x));
end $$;

/* ---------- ce qui déclenche ---------- */
create or replace function private.push_on_item() returns trigger language plpgsql security definer set search_path to '' as $$
declare me text;
begin
  begin
    me := private.widget_who();
    -- « Annuler » après une suppression remet l'ancienne date d'ajout : ce n'est pas un ajout
    if me is not null and (new.data->>'a')::numeric > extract(epoch from now()) * 1000 - 600000 then
      insert into private.push_adds(who, item) values (me, new.id) on conflict (who, item) do update set at = now(); end if;
  exception when others then null; end; -- une notification ratée ne doit jamais empêcher d'enregistrer
  return null;
end $$;
drop trigger if exists push_item on public.items;
create trigger push_item after insert on public.items for each row execute function private.push_on_item();

-- même règle que la page Films (suHave) : une suite déjà couverte par une ligne de la liste (la saison, ou la série entière) n'est pas une nouvelle
create or replace function private.push_neuve(x jsonb) returns boolean language sql stable set search_path to '' as $$
  select coalesce(x->>'title', '') !~* '^untitled\y' and not exists (select 1 from public.items h where (coalesce(x->>'al','0') <> '0' and h.data->>'al' = x->>'al') or h.data->>'tm' = (x->>'kind')||(x->>'id') and (coalesce(x->>'se','0') = '0' or coalesce(h.data->>'se','0') = x->>'se'
    or (coalesce(h.data->>'se','0') = '0' and (coalesce(h.data->>'v','') <> 'true' or x->>'se' = '1' or (x->>'se')::int <= coalesce(substring(h.data->>'ns' from '^\d{1,3}')::int, 0))))) $$;
create or replace function private.push_on_list() returns trigger language plpgsql security definer set search_path to '' as $$
declare p text; t jsonb;
begin
  begin
    foreach p in array array['w','s'] loop
      if new.id = 'seances' and jsonb_typeof(old.state->'films') = 'array' then
        select jsonb_agg(jsonb_build_object('i', i.id, 't', private.push_name(i.data)) order by i.data->>'t') into t from jsonb_array_elements(new.state->'films') f join public.items i on i.id = f->>'id'
          where f->>'k' = '1' and i.data->>'c' not in ('cine','stream') and coalesce(i.data->>'v','') <> 'true' and i.data->>p = 'true'
            and not exists (select 1 from jsonb_array_elements(old.state->'films') g where g->>'id' = f->>'id' and g->>'k' = '1');
        if t is not null then perform private.push_put(p, 'cine', case when jsonb_array_length(t) = 1 then 'De retour au ciné avec la carte UGC' else jsonb_array_length(t)||' films de retour au ciné avec la carte UGC' end, t); end if;
      elsif new.id = 'suites' and coalesce((old.state->>'at')::numeric, 0) > 0 then
        select jsonb_agg(jsonb_build_object('t', (x->>'title')||coalesce(' ('||substring(x->>'date' from '^\d{4}')||')', ''), 'p', x->>'poster', 's', (x->>'kind')||(x->>'id')||coalesce(':'||nullif(x->>'se','0'), '')) order by x->>'date') into t from jsonb_array_elements(new.state->'L') x left join public.items i on i.id = x->>'b'
          left join public.lists j on x->>'b' like 'dv:%' and j.id = 'dejavu' and old.state->>'dv' = '1' -- titre d'origine dans « Vus » : pas au tout premier relevé
          where (i.data->>p = 'true' or j.state->'L'->substr(x->>'b', 4)->>p in ('1','true')) and not coalesce(new.state->'no', '[]') ? ((x->>'kind')||(x->>'id')||coalesce(':'||nullif(x->>'se','0'), ''))
            and not exists (select 1 from jsonb_array_elements(old.state->'L') y where y->>'kind' = x->>'kind' and y->>'id' = x->>'id' and coalesce(y->>'se','0') = coalesce(x->>'se','0'))
            and private.push_neuve(x);
        if t is not null then perform private.push_put(p, 'suite', case when jsonb_array_length(t) = 1 then 'Une suite est annoncée' else jsonb_array_length(t)||' suites annoncées' end, t); end if;
      end if;
    end loop;
  exception when others then null; end;
  return null;
end $$;
drop trigger if exists push_list on public.lists;
create trigger push_list after update on public.lists for each row when (new.id in ('seances','suites') and new.state is distinct from old.state) execute function private.push_on_list();

/* ---------- chaque minute ---------- */
create or replace function private.push_prepare(t0 timestamptz default now()) returns void language plpgsql security definer set search_path to '' as $$
declare r record; p text; o text; t jsonb; loc timestamp := t0 at time zone 'Europe/Paris';
begin
  -- ajouts : on attend 90 s sans nouvel ajout pour n'envoyer qu'un message
  for r in select who from private.push_adds group by who having max(at) < t0 - interval '90 seconds' or min(at) < t0 - interval '10 minutes' loop
    o := case r.who when 'w' then 's' else 'w' end;
    with d as (delete from private.push_adds where who = r.who returning item)
      select jsonb_agg(jsonb_build_object('i', i.id, 't', private.push_name(i.data)) order by (i.data->>'a')::numeric) into t from d join public.items i on i.id = d.item where i.data->>o = 'true';
    if t is not null then
      perform private.push_put(o, 'ajout', coalesce((select nullif(state->>r.who, '') from public.lists where id = 'config'), 'L’autre')||case when jsonb_array_length(t) = 1 then ' a ajouté un titre' else ' a ajouté '||jsonb_array_length(t)||' titres' end, t); end if;
  end loop;
  -- sorties du lendemain (l'année n'est écrite que pour un ancien film qui ressort), une fois par jour à partir de 18 h
  if extract(hour from loc) between 18 and 22 and not exists (select 1 from private.push_days where k = 'demain' and d >= loc::date) then
    insert into private.push_days values ('demain', loc::date) on conflict (k) do update set d = excluded.d;
    foreach p in array array['w','s'] loop
      select jsonb_agg(jsonb_build_object('i', i.id, 't', (i.data->>'t')||' ('||case when private.push_year(i.data) < left(i.data->>'d', 4) then private.push_year(i.data)||', ' else '' end||case i.data->>'c' when 'cine' then 'ciné' else 'streaming' end||')') order by i.data->>'t') into t from public.items i
        where i.data->>'c' in ('cine','stream') and i.data->>'d' = to_char(loc::date + 1, 'YYYY-MM-DD') and coalesce(i.data->>'de','0') in ('0','false') and coalesce(i.data->>'v','') <> 'true' and i.data->>p = 'true';
      if t is not null then perform private.push_put(p, 'demain', 'Ça sort demain', t); end if;
    end loop;
  end if;
end $$;
create or replace function private.push_tick() returns void language plpgsql security definer set search_path to '' as $$
begin
  perform private.push_prepare();
  if exists (select 1 from private.push_queue where at <= now()) then
    perform net.http_post(url := 'https://tyzbletpcxdcrzseffyn.supabase.co/functions/v1/push', body := '{}'::jsonb, timeout_milliseconds := 20000);
  end if;
end $$;

revoke all on function private.push_list(text[]), private.push_year(jsonb), private.push_name(jsonb), private.push_due(timestamptz), private.push_noms(jsonb), private.news_dire(text), private.news_de(text), private.news_put(text,text,text,jsonb), private.push_put(text,text,text,jsonb), private.push_on_item(), private.push_neuve(jsonb), private.push_on_list(), private.push_prepare(timestamptz), private.push_tick() from public, anon, authenticated;
revoke all on function public.push_save(text,text,text,text[]), public.push_mine(text), public.push_off(text), public.push_test(text), public.push_take(), public.push_gone(text), public.nouvelles(), public.nouvelles_vues(bigint) from public, anon, authenticated;
grant execute on function public.push_save(text,text,text,text[]), public.push_mine(text), public.push_off(text), public.push_test(text), public.nouvelles(), public.nouvelles_vues(bigint) to authenticated;
grant execute on function public.push_take(), public.push_gone(text) to service_role;

select cron.schedule('pandora-notifs', '* * * * *', 'select private.push_tick()');
select cron.schedule('pandora-menage', '17 4 * * *', $$delete from cron.job_run_details where end_time < now() - interval '2 days'$$);
