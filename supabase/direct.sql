-- présence et petites actions en direct : seuls les deux membres peuvent lire et écrire sur le canal privé « pandora »
drop policy if exists pandora_lire on realtime.messages; drop policy if exists pandora_dire on realtime.messages;
create policy pandora_lire on realtime.messages for select to authenticated using ((select realtime.topic())='pandora' and extension in ('broadcast','presence') and (select private.is_member()));
create policy pandora_dire on realtime.messages for insert to authenticated with check ((select realtime.topic())='pandora' and extension in ('broadcast','presence') and (select private.is_member()));
