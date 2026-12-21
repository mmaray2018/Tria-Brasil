-- =============================================================================
-- ABA 15 — AGENTE TRÍA SP: FILA DE BANNERS DO FUNDADOR (TRÍA Brasil)
-- Guarda a fila diária, histórico de aprovação/rejeição/edição, aviso do Canal SP
-- e contagem real de novos perfis com Selo Azul por estado.
-- Acesso ESTRITO ao fundador (public.is_founder()). Usuário comum nunca vê.
-- =============================================================================

create table if not exists public.founder_banners (
  id text primary key,
  date_key text not null,
  theme_key text not null,
  theme_label text not null,
  art_key text not null,
  headline text not null,
  options jsonb not null default '[]'::jsonb,
  prompt_cta text not null,
  include_blue_badge boolean not null default false,
  caption text not null,
  original_caption text not null,
  edited boolean not null default false,
  canal_sp_notice text not null default '',
  status text not null default 'aguardando'
    check (status in ('aguardando', 'aprovado', 'rejeitado', 'postado')),
  new_blue_by_state jsonb not null default '{}'::jsonb,
  approved_at timestamptz,
  rejected_at timestamptz,
  posted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.founder_banners enable row level security;

revoke all on public.founder_banners from anon;
grant select, insert, update, delete on public.founder_banners to authenticated;

drop policy if exists "Somente fundador gerencia fila de banners" on public.founder_banners;
create policy "Somente fundador gerencia fila de banners"
  on public.founder_banners for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

notify pgrst, 'reload schema';

select 'OK - Fila de banners exclusiva do fundador ativada' as status;
