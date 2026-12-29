-- Rappels de réservation. À passer après rapide.sql.
-- La page Monde calcule les dates d'après les voyages prévus et les range dans lists « monde », summary.resa :
--   [{k clé, t nom, o ouverture (ms), f dernier jour (ms ou null), h 1 si l'heure est connue, s 1 = simple conseil}] ; ce qui est coché « réservé » n'y est plus.
create or replace function private.push_heure(t timestamptz) returns text language sql stable set search_path to '' as $$
  select case when extract(hour from l) < 8 then 'cette nuit à ' else 'à ' end||extract(hour from l)::int||' h'||case when extract(minute from l) > 0 then to_char(l, ' MI') else '' end
  from (select t at time zone 'Europe/Paris' l) x $$;

create or replace function private.push_resa(t0 timestamptz default now()) returns void language plpgsql security definer set search_path to '' as $$
declare loc timestamp := t0 at time zone 'Europe/Paris'; soir boolean := extract(hour from t0 at time zone 'Europe/Paris') between 18 and 22; a jsonb; b jsonb; r record; p text; ti text;
begin
  select summary->'resa' into a from public.lists where id = 'monde';
  if jsonb_typeof(a) is distinct from 'array' then return; end if;
  -- chaque rappel ne part qu'une fois : sa clé (avec la date d'ouverture) reste dans push_days
  with e as (select left(x->>'k', 200) k, left(x->>'t', 80) t, to_timestamp((x->>'o')::numeric / 1000) o, to_timestamp((x->>'f')::numeric / 1000) f, x->>'h' = '1' h, x->>'s' = '1' s from jsonb_array_elements(a) x limit 200),
  n as (
    select 1 g, k, t||case when h then ' ('||private.push_heure(o)||')' else '' end t, o from e where not s and soir and (o at time zone 'Europe/Paris')::date = loc::date + 1
    union all select 2, k, t, o from e where not s and o <= t0 and o > t0 - interval '12 hours'
    union all select 3, k, t, f from e where not s and soir and o <= t0 and (f at time zone 'Europe/Paris')::date = loc::date + 1
    union all select 4, k, t, o from e where s and o <= t0 and o > t0 - interval '12 hours'),
  neuf as (insert into private.push_days(k, d) select 'resa'||n.g||':'||n.k||':'||extract(epoch from n.o)::bigint, loc::date from n on conflict do nothing returning k)
  select jsonb_agg(jsonb_build_object('g', n.g, 't', n.t, 'm', nullif(substring(n.k from '^[^:]*:(.*)$'), '')) order by n.o, n.t) into b from n join neuf on neuf.k = 'resa'||n.g||':'||n.k||':'||extract(epoch from n.o)::bigint;
  if b is null then return; end if;
  for r in select (x->>'g')::int g, jsonb_agg(jsonb_strip_nulls(x - 'g') order by i) t from jsonb_array_elements(b) with ordinality e(x, i) group by 1 loop
    ti := case r.g when 1 then 'À réserver demain' when 2 then 'Réservations ouvertes' when 3 then 'Dernier jour demain pour réserver' else 'Pense à réserver' end;
    foreach p in array array['w','s'] loop
      insert into private.push_queue(who, kind, title, body, url, tag, at, news)
      values (p, 'resa', ti, left(private.push_list(private.push_noms(r.t)), 300), './monde.html', 'resa'||r.g||'-'||to_char(t0, 'YYYYMMDD'), private.push_due(t0), private.news_put(p, 'resa', ti, r.t));
    end loop;
  end loop;
  delete from private.push_days where k like 'resa%' and d < loc::date - 400;
end $$;

create or replace function private.push_tick() returns void language plpgsql security definer set search_path to '' as $$
begin
  perform private.push_prepare();
  begin perform private.push_resa(); exception when others then null; end; -- un rappel raté ne bloque pas les autres notifications
  if exists (select 1 from private.push_queue where at <= now()) then
    perform net.http_post(url := 'https://tyzbletpcxdcrzseffyn.supabase.co/functions/v1/push', body := '{}'::jsonb, timeout_milliseconds := 20000);
  end if;
end $$;

create or replace function public.push_save(e text, p text, a text, k text[]) returns void language plpgsql security definer set search_path to '' as $$
declare me text := private.widget_who();
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  if e is null or length(e) > 1000 or e !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'
     or p !~ '^[A-Za-z0-9_-]{87}$' or a !~ '^[A-Za-z0-9_-]{22}$' or k is null or not k <@ array['cine','demain','ajout','suite','soiree','resa'] then
    raise exception 'refusé' using errcode = '22023'; end if;
  insert into private.push_subs(endpoint, p256dh, auth, who, kinds) values (e, p, a, me, k)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, who = excluded.who, kinds = excluded.kinds, at = now();
  delete from private.push_subs where who = me and endpoint not in (select endpoint from private.push_subs where who = me order by at desc limit 6);
end $$;
revoke all on function private.push_heure(timestamptz), private.push_resa(timestamptz), private.push_tick() from public, anon, authenticated;
revoke all on function public.push_save(text,text,text,text[]) from public, anon, authenticated;
grant execute on function public.push_save(text,text,text,text[]) to authenticated;
select 'ok' r;
