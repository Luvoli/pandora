-- « Vu » coché par l'un pour un titre des deux : une ligne dans la cloche de l'autre, avec le lien de la fiche à noter (UI.suivi, ui.js). Rien ne part sur le téléphone.
-- Plusieurs titres cochés de suite = une seule ligne ; « Annuler » ou « Remettre à voir » les retire.
create or replace function private.vus_on_item() returns trigger language plpgsql security definer set search_path to '' as $$
declare me text; o text; r record; l jsonb; nom text;
begin
  begin
    if coalesce(new.data->>'v','') <> 'true' then
      for r in select n.id, n.who, (select jsonb_agg(e order by k) from jsonb_array_elements(n.x) with ordinality z(e, k) where e->>'i' <> new.id) x from private.news n where n.kind = 'vu' and n.x @> jsonb_build_array(jsonb_build_object('i', new.id)) loop
        if r.x is null then delete from private.news where id = r.id; else update private.news set x = r.x, title = private.vus_titre(r.who, jsonb_array_length(r.x)) where id = r.id; end if;
        perform private.news_dire(r.who);
      end loop;
      return null;
    end if;
    me := private.widget_who(); if me is null then return null; end if;
    o := case me when 'w' then 's' else 'w' end; if coalesce(new.data->>o,'') <> 'true' then return null; end if;
    l := jsonb_build_array(jsonb_build_object('i', new.id, 't', new.data->>'t', 'p', new.data->>'p'));
    select n.id, n.x into r from private.news n where n.who = o and n.kind = 'vu' and n.at > now() - interval '12 hours' and n.id > coalesce((select v.id from private.news_vu v where v.who = o), 0) order by n.id desc limit 1 for update;
    if found then
      if r.x @> jsonb_build_array(jsonb_build_object('i', new.id)) then return null; end if;
      update private.news set x = r.x||l, title = private.vus_titre(o, jsonb_array_length(r.x) + 1), at = now() where id = r.id; perform private.news_dire(o);
    else perform private.news_put(o, 'vu', private.vus_titre(o, 1), l); end if;
  exception when others then null; end; -- une annonce ratée ne doit jamais empêcher de cocher
  return null;
end $$;
create or replace function private.vus_titre(p_who text, n int) returns text language sql stable security definer set search_path to '' as $$
  select coalesce((select nullif(state->>(case p_who when 'w' then 's' else 'w' end), '') from public.lists where id = 'config'), 'L’autre')||case when n = 1 then ' a coché un titre comme vu' else ' a coché '||n||' titres comme vus' end $$;
revoke all on function private.vus_on_item(), private.vus_titre(text, int) from public, anon, authenticated;
drop trigger if exists vus_item on public.items;
create trigger vus_item after update on public.items for each row when ((coalesce(old.data->>'v','') = 'true') is distinct from (coalesce(new.data->>'v','') = 'true')) execute function private.vus_on_item();

-- la cloche donne aussi de quoi fabriquer le lien
do $$ declare f text := pg_get_functiondef('private.news_de(text)'::regprocedure); a text := '''m'', a->>''m''';
begin
  if f not like '%''vu''%' then
    if position(a in f) = 0 then raise exception 'news_de a changé : à reprendre à la main'; end if;
    execute replace(f, a, a||', ''v'', case when e.kind = ''vu'' then jsonb_build_object(''tm'', i.data->''tm'', ''lg'', i.data->''lg'', ''ge'', i.data->''ge'', ''al'', i.data->''al'') end');
  end if;
end $$;
select 'ok' r;
