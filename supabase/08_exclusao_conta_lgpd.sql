-- =============================================================================
-- ABA 8 — EXCLUSÃO REAL DE CONTA E DADOS (LGPD) — TRÍA Brasil
-- Permite que qualquer membro autenticado exclua definitivamente sua própria
-- conta, perfil, mensagens enviadas, avaliações, swipes, matches e pedidos.
-- =============================================================================

-- Permite que o usuário autenticado também apague apenas o próprio perfil via RLS
drop policy if exists "Usuário autenticado apaga apenas seu próprio perfil" on public.profiles;
create policy "Usuário autenticado apaga apenas seu próprio perfil"
  on public.profiles for delete
  to authenticated
  using (auth.uid() = auth_user_id and not public.is_founder());

-- Função segura para exclusão completa da própria conta (incluindo login em auth.users)
create or replace function public.delete_my_account()
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_uid uuid := auth.uid();
  linked_profile_id text;
begin
  if current_uid is null then
    raise exception 'Sessão inválida. Faça login novamente.';
  end if;

  if public.is_founder() then
    raise exception 'A conta do Criador e Fundador é protegida contra exclusão acidental.';
  end if;

  select p.id
  into linked_profile_id
  from public.profiles p
  where p.auth_user_id = current_uid
  limit 1;

  if linked_profile_id is not null then
    delete from public.safety_reviews where author_profile_id = linked_profile_id;
    delete from public.messages where sender_id = linked_profile_id;
    -- Perfis em cascata removem swipes, matches, bloqueios, assinaturas e pedidos
    delete from public.profiles where id = linked_profile_id;
  end if;

  delete from auth.users where id = current_uid;

  return true;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

notify pgrst, 'reload schema';

select 'OK - Exclusao LGPD ativada' as status;
