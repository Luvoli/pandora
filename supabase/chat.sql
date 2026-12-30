-- La page du chat (lists « chat »). À passer après rappels.sql et vus.sql. Aucun contenu ici : nom, dates et textes sont dans la base.
-- 1. L'accès d'une conversation Claude (fonction edge « chat ») : une seule clé, qui n'ouvre que cette ligne. Seule son empreinte est gardée ; la refaire coupe l'ancienne.
create table if not exists private.chat_cle (
  seule boolean primary key default true check (seule), hash text not null, at timestamptz not null default now(), vu timestamptz);
-- 2. Ce que Claude a changé (la page avant et après), pour pouvoir l'annuler sans toucher à ce que les membres ont fait depuis
create table if not exists private.chat_histo (
  n bigint generated always as identity primary key, at timestamptz not null default now(), quoi text not null, avant jsonb not null, apres jsonb not null);
alter table private.chat_cle enable row level security;
alter table private.chat_histo enable row level security;
revoke all on private.chat_cle, private.chat_histo from public, anon, authenticated;

/* ---------- côté page (membres) ---------- */
create or replace function public.chat_acces() returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if private.widget_who() is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  return (select jsonb_build_object('on', c.hash is not null, 'at', (extract(epoch from c.at) * 1000)::bigint, 'vu', (extract(epoch from c.vu) * 1000)::bigint,
    'l', (select coalesce(jsonb_agg(jsonb_build_object('q', h.quoi, 'at', (extract(epoch from h.at) * 1000)::bigint) order by h.n desc), '[]') from (select * from private.chat_histo order by n desc limit 6) h))
    from (select 1) u left join private.chat_cle c on true);
end $$;
create or replace function public.chat_cle_neuve() returns text language plpgsql volatile security definer set search_path to '' as $$
declare k text;
begin
  -- ouvert à un seul compte, comme les widgets
  if private.widget_who() is distinct from 'w' then raise exception 'non autorisé' using errcode = '42501'; end if;
  k := encode(extensions.gen_random_bytes(32), 'hex');
  insert into private.chat_cle(hash) values (encode(sha256(convert_to(k, 'UTF8')), 'hex')) on conflict (seule) do update set hash = excluded.hash, at = now(), vu = null;
  return k;
end $$;
create or replace function public.chat_cle_off() returns void language plpgsql volatile security definer set search_path to '' as $$
begin
  if private.widget_who() is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  delete from private.chat_cle where seule;
end $$;
-- rend le dernier changement (avant, après) et le retire de l'historique : c'est la page qui le défait, élément par élément (CHAT.defaire)
create or replace function public.chat_annuler() returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare r private.chat_histo;
begin
  if private.widget_who() is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  delete from private.chat_histo where n = (select max(n) from private.chat_histo) returning * into r;
  return case when r.n is not null then jsonb_build_object('q', r.quoi, 'avant', r.avant, 'apres', r.apres) end;
end $$;

/* ---------- côté Claude (réservé au serveur : la fonction edge « chat » passe la clé reçue) ---------- */
create or replace function private.chat_ok(k text) returns boolean language sql stable security definer set search_path to '' as $$
  select k ~ '^[0-9a-f]{64}$' and exists (select 1 from private.chat_cle c where c.hash = encode(sha256(convert_to(k, 'UTF8')), 'hex')) $$;
create or replace function public.chat_outil_lire(k text) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
begin
  if private.chat_ok(k) is not true then return null; end if;
  update private.chat_cle set vu = now() where seule;
  return (select jsonb_build_object('etat', state, 'v', updated_at) from public.lists where id = 'chat');
end $$;
-- n'écrit que si rien n'a bougé depuis la lecture (v) ; sinon false, et la fonction recommence sur la version fraîche
create or replace function public.chat_outil_ecrire(k text, s jsonb, resume jsonb, v timestamptz, q text) returns boolean language plpgsql volatile security definer set search_path to '' as $$
declare a jsonb;
begin
  if private.chat_ok(k) is not true then raise exception 'non autorisé' using errcode = '42501'; end if;
  if jsonb_typeof(s) is distinct from 'object' or jsonb_typeof(s->'taches') is distinct from 'array' or jsonb_typeof(s->'rubriques') is distinct from 'array' or length(s::text) > 400000 or jsonb_typeof(resume) is distinct from 'object' or length(resume::text) > 1000 then
    raise exception 'refusé' using errcode = '22023'; end if;
  select state into a from public.lists where id = 'chat' and updated_at = v for update;
  if not found then return false; end if;
  update public.lists set state = s, summary = resume, updated_by = 'claude' where id = 'chat';
  insert into private.chat_histo(quoi, avant, apres) values (left(coalesce(nullif(q, ''), 'Changement'), 300), a, s);
  delete from private.chat_histo where n not in (select n from private.chat_histo order by n desc limit 30);
  return true;
end $$;
create or replace function public.chat_outil_dernier(k text) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
begin
  if private.chat_ok(k) is not true then raise exception 'non autorisé' using errcode = '42501'; end if;
  return (select jsonb_build_object('n', n, 'q', quoi, 'avant', avant, 'apres', apres) from private.chat_histo order by n desc limit 1);
end $$;
-- après un changement défait par Claude : on retire l'original et la ligne « annulé » que chat_outil_ecrire vient d'ajouter
create or replace function public.chat_outil_defait(k text, p bigint) returns void language plpgsql volatile security definer set search_path to '' as $$
begin
  if private.chat_ok(k) is not true then raise exception 'non autorisé' using errcode = '42501'; end if;
  delete from private.chat_histo where n >= p;
end $$;

/* ---------- rappels sur le téléphone ---------- */
-- le matin (à partir de 9 h) : ce qu'il y a à faire dans la journée, ce qui était prévu hier et n'est pas coché, et l'entretien à jour fixe ;
-- la veille au soir (18 h) : seulement les grands moments. Un message par moment et par jour, rien pour les petits gestes ni pour ce qui est coché.
create or replace function private.chat_mot(t text) returns text language sql immutable set search_path to '' as $$
  select left(regexp_replace(regexp_replace(coalesce(t, ''), '\*\*', '', 'g'), '\[([^\]]+)\]\([^)]*\)', '\1', 'g'), 120) $$;
create or replace function private.push_chat(t0 timestamptz default now()) returns void language plpgsql security definer set search_path to '' as $$
declare loc timestamp := t0 at time zone 'Europe/Paris'; h int := extract(hour from loc); g text; d text; hier text; s jsonb; x jsonb; nom text; ti text; p text;
begin
  g := case when h between 9 and 11 then 'j' when h between 18 and 21 then 'v' end; if g is null then return; end if;
  if exists (select 1 from private.push_days where k = 'chat-'||g||':'||loc::date) then return; end if;
  select state into s from public.lists where id = 'chat'; if s is null or jsonb_typeof(s->'taches') is distinct from 'array' then return; end if;
  nom := coalesce(nullif(left(s->>'nom', 40), ''), 'le chat'); d := to_char(loc::date + case g when 'v' then 1 else 0 end, 'YYYY-MM-DD'); hier := to_char(loc::date - 1, 'YYYY-MM-DD');
  with t as (select e, o from jsonb_array_elements(s->'taches') with ordinality z(e, o) where coalesce(e->>'ok', '0') in ('0', 'false') and coalesce(e->>'n', '') <> 'petit' and coalesce(e->>'t', '') <> ''),
  l as (
    select 1 r, o, private.chat_mot(e->>'t')||case when e->>'f' = d then ' (dernier jour)' else '' end t, 't:'||(e->>'id') m, coalesce(e->>'n', '') = 'cle' c from t where (g = 'j' and (e->>'d' = d or e->>'f' = d)) or (g = 'v' and e->>'n' = 'cle' and e->>'d' = d)
    union all select 2, o, private.chat_mot(e->>'t')||' (prévu hier)', 't:'||(e->>'id'), false from t where g = 'j' and coalesce(e->>'f', e->>'d') = hier
    union all select 3, o, private.chat_mot(e->>'x'), null, false from jsonb_array_elements(case when jsonb_typeof(s->'routine') = 'array' then s->'routine' else '[]' end) with ordinality z(e, o)
      where g = 'j' and e->>'rap' = '1' and coalesce(e->>'x', '') <> '' and coalesce(e->>'du', d) <= d and coalesce(e->>'au', d) >= d and coalesce(s->>'arrive', d) <= d
        and (jsonb_typeof(e->'dm') is distinct from 'array' or e->'dm' @> to_jsonb(extract(day from loc)::int)) and (jsonb_typeof(e->'j') is distinct from 'array' or e->'j' @> to_jsonb(extract(dow from loc)::int)))
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('t', t, 'm', m)) order by r, c desc, o) into x from (select * from l order by r, c desc, o limit 20) q;
  insert into private.push_days(k, d) values ('chat-'||g||':'||loc::date, loc::date) on conflict do nothing; if not found then return; end if;
  delete from private.push_days where k like 'chat-%' and push_days.d < loc::date - 30;
  if x is null then return; end if;
  ti := case when s->>'arrive' = d then nom||case g when 'v' then ' arrive demain !' else ' arrive aujourd’hui !' end else case g when 'v' then 'Demain pour ' else 'Aujourd’hui pour ' end||nom end;
  foreach p in array array['w','s'] loop
    insert into private.push_queue(who, kind, title, body, url, tag, at, news)
    values (p, 'chat', ti, left(private.push_list(private.push_noms(x)), 300), './chat.html', 'chat-'||g||'-'||to_char(loc, 'YYYYMMDD'), private.push_due(t0), private.news_put(p, 'chat', ti, x));
  end loop;
end $$;

create or replace function private.push_tick() returns void language plpgsql security definer set search_path to '' as $$
begin
  perform private.push_prepare();
  begin perform private.push_resa(); exception when others then null; end; -- un rappel raté ne bloque pas les autres notifications
  begin perform private.push_chat(); exception when others then null; end;
  if exists (select 1 from private.push_queue where at <= now()) then
    perform net.http_post(url := 'https://tyzbletpcxdcrzseffyn.supabase.co/functions/v1/push', body := '{}'::jsonb, timeout_milliseconds := 20000);
  end if;
end $$;

create or replace function public.push_save(e text, p text, a text, k text[]) returns void language plpgsql security definer set search_path to '' as $$
declare me text := private.widget_who();
begin
  if me is null then raise exception 'non autorisé' using errcode = '42501'; end if;
  if e is null or length(e) > 1000 or e !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'
     or p !~ '^[A-Za-z0-9_-]{87}$' or a !~ '^[A-Za-z0-9_-]{22}$' or k is null or not k <@ array['cine','demain','ajout','suite','soiree','resa','chat'] then
    raise exception 'refusé' using errcode = '22023'; end if;
  insert into private.push_subs(endpoint, p256dh, auth, who, kinds) values (e, p, a, me, k)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, who = excluded.who, kinds = excluded.kinds, at = now();
  delete from private.push_subs where who = me and endpoint not in (select endpoint from private.push_subs where who = me order by at desc limit 6);
end $$;

revoke all on function private.chat_ok(text), private.chat_mot(text), private.push_chat(timestamptz), private.push_tick() from public, anon, authenticated;
revoke all on function public.chat_acces(), public.chat_cle_neuve(), public.chat_cle_off(), public.chat_annuler(), public.push_save(text,text,text,text[]),
  public.chat_outil_lire(text), public.chat_outil_ecrire(text,jsonb,jsonb,timestamptz,text), public.chat_outil_dernier(text), public.chat_outil_defait(text,bigint) from public, anon, authenticated;
grant execute on function public.chat_acces(), public.chat_cle_neuve(), public.chat_cle_off(), public.chat_annuler(), public.push_save(text,text,text,text[]) to authenticated;
grant execute on function public.chat_outil_lire(text), public.chat_outil_ecrire(text,jsonb,jsonb,timestamptz,text), public.chat_outil_dernier(text), public.chat_outil_defait(text,bigint) to service_role;
select 'ok' r;
