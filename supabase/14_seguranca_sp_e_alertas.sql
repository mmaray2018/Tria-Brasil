-- =============================================================================
-- ABA 14 — ALERTA REGIONAL + TRAVA DE AVALIAÇÃO POR MATCH E CHAT (TRÍA Brasil)
-- 1) Adiciona coluna notify_regional_new em public.profiles para salvar o aviso
--    de novos perfis verificados da região/estado do usuário.
-- 2) Reforça a segurança RLS em public.safety_reviews para impedir avaliação
--    sem match mútuo e conversa real no chat.
-- =============================================================================

alter table public.profiles
  add column if not exists notify_regional_new boolean not null default false;

drop policy if exists "Usuários autenticados podem publicar avaliações" on public.safety_reviews;
create policy "Usuários autenticados podem publicar avaliações"
  on public.safety_reviews for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = safety_reviews.author_profile_id
        and p.auth_user_id = auth.uid()
    )
    and exists (
      select 1 from public.matches m
      where (
        (m.user_a = safety_reviews.author_profile_id and m.user_b = safety_reviews.target_profile_id)
        or (m.user_b = safety_reviews.author_profile_id and m.user_a = safety_reviews.target_profile_id)
      )
      and exists (
        select 1 from public.messages msg
        where msg.match_id = m.id
          and msg.sender_id = safety_reviews.author_profile_id
      )
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = safety_reviews.author_profile_id and b.blocked_id = safety_reviews.target_profile_id)
           or (b.blocker_id = safety_reviews.target_profile_id and b.blocked_id = safety_reviews.author_profile_id)
      )
    )
  );

notify pgrst, 'reload schema';

select 'OK - Alerta regional e trava de avaliação por match ativados' as status;
