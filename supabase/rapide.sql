-- Notifications plus rapides, et une notification quand l'autre propose une soirée (la boîte). À passer après push.sql.
-- 1. relevé toutes les 15 s au lieu d'une minute ; 40 s de calme au lieu de 90 pour regrouper les ajouts
do $$ declare f text := pg_get_functiondef('private.push_prepare(timestamptz)'::regprocedure);
begin if f like '%90 seconds%' then execute replace(f, '90 seconds', '40 seconds'); end if; end $$;
select cron.schedule('pandora-notifs', '15 seconds', 'select private.push_tick()');

-- 2. nouvelle sorte de notification
create or replace function public.push_save(e text, p text, a text, k text[]) returns void language plpgsql security definer set search_path to '' as $$
declare me text := private.widget_who();
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  if e is null or length(e) > 1000 or e !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'
     or p !~ '^[A-Za-z0-9_-]{87}$' or a !~ '^[A-Za-z0-9_-]{22}$' or k is null or not k <@ array['cine','demain','ajout','suite','soiree'] then
    raise exception 'refusé' using errcode = '22023'; end if;
  insert into private.push_subs(endpoint, p256dh, auth, who, kinds) values (e, p, a, me, k)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, who = excluded.who, kinds = excluded.kinds, at = now();
  delete from private.push_subs where who = me and endpoint not in (select endpoint from private.push_subs where who = me order by at desc limit 6);
end $$;

-- 3. soirée proposée ou acceptée : part tout de suite, à toute heure
create or replace function private.push_on_soiree() returns trigger language plpgsql security definer set search_path to '' as $$
declare me text; o text; nom text; t jsonb; v bigint := null; r text := coalesce(new.state->>'r', ''); neuf boolean := tg_op = 'INSERT';
begin
  begin
    me := private.widget_who();
    if me is null then return null; end if;
    if not neuf then neuf := old.state->>'at' is distinct from new.state->>'at'; end if;
    o := case me when 'w' then 's' else 'w' end;
    select coalesce(nullif(state->>me, ''), 'L’autre') into nom from public.lists where id = 'config';
    select jsonb_agg(jsonb_build_object('t', left(x->>'t', 80)) order by n) into t from jsonb_array_elements(new.state->'L') with ordinality z(x, n) where coalesce(x->>'t', '') <> '';
    if neuf and new.state->>'by' = me and r = '' and jsonb_array_length(t) between 1 and 5 then
      -- une nouvelle proposition remplace celle qu'il n'a pas encore vue
      delete from private.push_queue where kind = 'soiree' and who = o;
      delete from private.news where kind = 'soiree' and who = o and at > now() - interval '12 hours' and id > coalesce((select a.id from private.news_vu a where a.who = o), 0);
      v := private.news_put(o, 'soiree', nom||' propose une soirée', t);
      insert into private.push_queue(who, kind, title, body, url, tag, news) values (o, 'soiree', nom||' propose une soirée', left(private.push_list(private.push_noms(t)), 300), './', 'soiree', v);
    elsif not neuf and r = 'oui' and coalesce(old.state->>'r', '') <> 'oui' and new.state->>'by' = o then
      v := private.news_put(o, 'soiree', nom||' est d’accord pour ce soir', t);
      insert into private.push_queue(who, kind, title, body, url, tag, news) values (o, 'soiree', nom||' est d’accord pour ce soir', left(private.push_list(private.push_noms(t)), 300), './', 'soiree', v);
    else return null; end if;
    perform net.http_post(url := 'https://tyzbletpcxdcrzseffyn.supabase.co/functions/v1/push', body := '{}'::jsonb, timeout_milliseconds := 20000);
  exception when others then null; end; -- une notification ratée ne doit jamais empêcher d'enregistrer
  return null;
end $$;
revoke all on function private.push_on_soiree() from public, anon, authenticated;
revoke all on function public.push_save(text,text,text,text[]) from public, anon, authenticated;
grant execute on function public.push_save(text,text,text,text[]) to authenticated;
drop trigger if exists push_soiree on public.lists; drop trigger if exists push_soiree_neuf on public.lists;
create trigger push_soiree after update on public.lists for each row when (new.id = 'soiree' and new.state is distinct from old.state) execute function private.push_on_soiree();
create trigger push_soiree_neuf after insert on public.lists for each row when (new.id = 'soiree') execute function private.push_on_soiree();
