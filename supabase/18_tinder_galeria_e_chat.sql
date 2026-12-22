-- =========================================================================
-- ABA 18: GALERIA DE ATE 6 FOTOS, REACAO COM CORACAO, LIDA E DESFAZER MATCH
-- 100% gratis, seguro e idempotente (pode rodar mais de uma vez sem erro).
-- =========================================================================

-- 1) Galeria de ate 6 fotos no perfil (mantem image_url como capa principal)
alter table public.profiles
  add column if not exists photos text[] default '{}'::text[];

-- Popula automaticamente a primeira foto a partir de image_url para quem ja tem foto
update public.profiles
set photos = array[image_url]
where image_url is not null
  and trim(image_url) <> ''
  and (photos is null or array_length(photos, 1) is null);

-- 2) Curtida (coracao) e confirmacao de leitura nas mensagens do chat
alter table public.messages
  add column if not exists liked boolean not null default false,
  add column if not exists read_at timestamptz;

-- 3) Permite participantes de um match marcarem mensagens como curtidas ou lidas
drop policy if exists "messages_update_participant" on public.messages;
create policy "messages_update_participant"
  on public.messages
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.matches m
      join public.profiles p on p.auth_user_id = auth.uid()
      where m.id = messages.match_id
        and (m.user_a = p.id or m.user_b = p.id)
    )
  )
  with check (
    exists (
      select 1
      from public.matches m
      join public.profiles p on p.auth_user_id = auth.uid()
      where m.id = messages.match_id
        and (m.user_a = p.id or m.user_b = p.id)
    )
  );

-- 4) Permite desfazer match (unmatch) com seguranca apenas para os dois lados do match
drop policy if exists "matches_delete_participant" on public.matches;
create policy "matches_delete_participant"
  on public.matches
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.auth_user_id = auth.uid()
        and (matches.user_a = p.id or matches.user_b = p.id)
    )
  );
