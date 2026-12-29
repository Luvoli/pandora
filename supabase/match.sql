-- « Match à deux » : prévient l'autre quand un match est lancé. À passer après push.sql, rapide.sql et rappels.sql.
-- Même autorisation que « Soirée proposée » (sorte « soiree » des abonnements) : rien à réactiver sur les téléphones.

-- même règle que mFin (watchlist.js) : un match disparaît à 4 h du matin, et jamais moins de 2 h après son lancement
create or replace function private.match_fin(t timestamptz) returns timestamptz language sql stable set search_path to '' as $$
  select greatest((case when l::time < time '04:00' then date_trunc('day', l) else date_trunc('day', l) + interval '1 day' end + interval '4 hours') at time zone 'Europe/Paris', t + interval '2 hours')
  from (select t at time zone 'Europe/Paris' l) x $$;

create or replace function private.push_on_match() returns trigger language plpgsql security definer set search_path to '' as $$
declare me text; o text; nom text; n int; v bigint; quoi text; a numeric; b numeric;
begin
  begin
    me := private.widget_who();
    if me is null then return null; end if;
    if new.id = 'match' then
      a := (new.state->>'at')::numeric; n := jsonb_array_length(new.state->'deck');
      if n = 0 then -- match effacé (« Tout recommencer ») : son annonce ne sert plus
        for o in delete from private.news where kind = 'match' returning who loop perform private.news_dire(o); end loop;
        delete from private.push_queue where tag = 'match'; return null;
      end if;
      if new.state->>'by' is distinct from me or n not between 1 and 12 or abs(a - extract(epoch from now()) * 1000) > 600000 then return null; end if;
      if tg_op = 'UPDATE' then
        b := case when jsonb_typeof(old.state->'at') = 'number' then (old.state->>'at')::numeric end;
        if b = a then return null; end if; -- un simple tirage dans le même match
        if old.state->>'by' = me and a - b between 0 and 120000 then return null; end if; -- relancé dans la foulée : l'autre vient d'être prévenu
      end if;
      o := case me when 'w' then 's' else 'w' end;
      select coalesce(nullif(state->>me, ''), 'L’autre') into nom from public.lists where id = 'config';
      quoi := case when n = 1 then 'Un titre à départager : oui ou non ?' else n||' titres à départager : oui ou non ?' end;
      delete from private.news where kind = 'match' and who = me; if found then perform private.news_dire(me); end if;
      delete from private.news where kind = 'match' and who = o; -- un nouveau match remplace le précédent
      v := private.news_put(o, 'match', nom||' lance un match à deux', jsonb_build_array(jsonb_build_object('t', quoi)));
      insert into private.push_queue(who, kind, title, body, url, tag, news) values (o, 'soiree', nom||' lance un match à deux', quoi, './watchlist.html', 'match', v);
      perform net.http_post(url := 'https://tyzbletpcxdcrzseffyn.supabase.co/functions/v1/push', body := '{}'::jsonb, timeout_milliseconds := 20000);
    elsif new.id = 'match_'||me and coalesce(new.state->'votes', '{}') <> '{}' then
      delete from private.news where kind = 'match' and who = me; -- il joue : l'annonce ne sert plus, le nombre sur l'icône redescend
      if found then perform private.news_dire(me); end if;
    end if;
  exception when others then null; end; -- une notification ratée ne doit jamais empêcher d'enregistrer
  return null;
end $$;
revoke all on function private.match_fin(timestamptz), private.push_on_match() from public, anon, authenticated;
drop trigger if exists push_match on public.lists; drop trigger if exists push_match_neuf on public.lists;
create trigger push_match after update on public.lists for each row when (new.id in ('match','match_w','match_s') and new.state is distinct from old.state) execute function private.push_on_match();
create trigger push_match_neuf after insert on public.lists for each row when (new.id in ('match','match_w','match_s')) execute function private.push_on_match();

-- la cloche ne montre plus un match périmé
do $$ declare f text := pg_get_functiondef('private.news_de(text)'::regprocedure); a text := 'n.at > now() - interval ''30 days''';
begin
  if f not like '%match_fin%' then
    if position(a in f) = 0 then raise exception 'news_de a changé : à reprendre à la main'; end if;
    execute replace(f, a, a||' and (n.kind <> ''match'' or now() < private.match_fin(n.at))');
  end if;
end $$;
select 'ok' r;
