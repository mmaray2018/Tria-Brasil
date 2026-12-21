-- =============================================================================
-- ABA 16 — RADAR DE TENDÊNCIAS, MÉTRICAS DOS BANNERS E AUDITORIA DO 01
-- Estende public.founder_banners com número do tema (1–20) e métricas manuais
-- (comentários, salvamentos, cliques), e cria public.agent_audit_log.
-- Acesso ESTRITO ao fundador (public.is_founder()).
-- =============================================================================

alter table public.founder_banners
  add column if not exists template_number integer;

alter table public.founder_banners
  add column if not exists metrics jsonb;

create table if not exists public.agent_audit_log (
  id text primary key,
  kind text not null check (kind in ('count', 'banner', 'alert', 'welcome', 'radar')),
  action text not null,
  details text not null,
  created_at timestamptz not null default now()
);

alter table public.agent_audit_log enable row level security;

revoke all on public.agent_audit_log from anon;
grant select, insert, delete on public.agent_audit_log to authenticated;

drop policy if exists "Somente fundador acessa auditoria do 01" on public.agent_audit_log;
create policy "Somente fundador acessa auditoria do 01"
  on public.agent_audit_log for all
  to authenticated
  using (public.is_founder())
  with check (public.is_founder());

notify pgrst, 'reload schema';

select 'OK - Métricas do 01 e auditoria exclusiva do fundador ativadas' as status;
