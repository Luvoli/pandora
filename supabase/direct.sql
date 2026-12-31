-- le direct (présence, petites actions, changements des listes) passe par des canaux privés : seuls les deux membres peuvent les écouter,
-- et on ne peut écrire que sur « pandora ». Les canaux publics sont coupés dans les réglages Realtime du projet (private_only).
drop policy if exists pandora_lire on realtime.messages; drop policy if exists pandora_dire on realtime.messages;
create policy pandora_lire on realtime.messages for select to authenticated using ((select realtime.topic()) in ('pandora','accueil-live','items-live','match-live','list-paris','list-monde','list-table','list-chat','list-univers') and extension in ('broadcast','presence') and (select private.is_member()));
create policy pandora_dire on realtime.messages for insert to authenticated with check ((select realtime.topic())='pandora' and extension in ('broadcast','presence') and (select private.is_member()));
