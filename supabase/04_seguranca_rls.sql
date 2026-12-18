-- =============================================================================
-- ABA 4 — SEGURANÇA RLS (ROW LEVEL SECURITY) (TRÍA Brasil)
-- Protege perfis, swipes, matches, chat, avaliações e bloqueios.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.safety_reviews enable row level security;
alter table public.blocks enable row level security;

-- Perfis
drop policy if exists "Perfis públicos visíveis para leitura" on public.profiles;
create policy "Perfis públicos visíveis para leitura"
  on public.profiles for select
  using (true);

drop policy if exists "Usuário autenticado cria seu próprio perfil" on public.profiles;
create policy "Usuário autenticado cria seu próprio perfil"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = auth_user_id);

drop policy if exists "Usuário autenticado atualiza apenas seu próprio perfil" on public.profiles;
create policy "Usuário autenticado atualiza apenas seu próprio perfil"
  on public.profiles for update
  to authenticated
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

-- Swipes
drop policy if exists "Swipes do próprio usuário" on public.swipes;
create policy "Swipes do próprio usuário"
  on public.swipes for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = swipes.swiper_id and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = swipes.swiper_id and p.auth_user_id = auth.uid()
    )
  );

-- Matches
drop policy if exists "Matches visíveis aos participantes" on public.matches;
create policy "Matches visíveis aos participantes"
  on public.matches for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where (p.id = matches.user_a or p.id = matches.user_b)
        and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where (p.id = matches.user_a or p.id = matches.user_b)
        and p.auth_user_id = auth.uid()
    )
  );

-- Mensagens
drop policy if exists "Mensagens visíveis e enviáveis apenas pelos participantes do match" on public.messages;
create policy "Mensagens visíveis e enviáveis apenas pelos participantes do match"
  on public.messages for all
  to authenticated
  using (
    exists (
      select 1 from public.matches m
      join public.profiles p on (p.id = m.user_a or p.id = m.user_b)
      where m.id = messages.match_id and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.matches m
      join public.profiles p on (p.id = m.user_a or p.id = m.user_b)
      where m.id = messages.match_id and p.auth_user_id = auth.uid()
    )
  );

-- Avaliações de Segurança
drop policy if exists "Avaliações públicas para leitura" on public.safety_reviews;
create policy "Avaliações públicas para leitura"
  on public.safety_reviews for select
  using (true);

drop policy if exists "Usuários autenticados podem publicar avaliações" on public.safety_reviews;
create policy "Usuários autenticados podem publicar avaliações"
  on public.safety_reviews for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = safety_reviews.author_profile_id and p.auth_user_id = auth.uid()
    )
  );

-- Bloqueios
drop policy if exists "Bloqueios gerenciados pelo próprio usuário" on public.blocks;
create policy "Bloqueios gerenciados pelo próprio usuário"
  on public.blocks for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = blocks.blocker_id and p.auth_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = blocks.blocker_id and p.auth_user_id = auth.uid()
    )
  );
