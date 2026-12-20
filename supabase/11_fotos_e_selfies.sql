-- =============================================================================
-- ABA 11 — UPLOAD REAL DE FOTOS E SELFIE DE VERIFICAÇÃO (TRÍA Brasil)
-- Cria bucket público para fotos de perfil e bucket PRIVADO para selfies
-- (somente o próprio usuário envia e apenas o fundador pode revisar).
-- =============================================================================

-- 1. Colunas privadas de status de selfie em public.profiles
-- Nota: essas colunas NÃO são expostas para usuários anônimos (anon).
alter table public.profiles
  add column if not exists selfie_path text;

alter table public.profiles
  add column if not exists selfie_status text not null default 'none'
    check (selfie_status in ('none', 'pending', 'approved', 'rejected'));

-- 2. Buckets no Supabase Storage (com limite de 5 MB e apenas imagens válidas)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-photos',
  'profile-photos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-selfies',
  'verification-selfies',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- 3. Políticas de acesso para profile-photos (leitura pública, escrita só na própria pasta)
drop policy if exists "Fotos de perfil públicas para leitura" on storage.objects;
create policy "Fotos de perfil públicas para leitura"
  on storage.objects for select
  using (bucket_id = 'profile-photos');

drop policy if exists "Usuário envia sua própria foto de perfil" on storage.objects;
create policy "Usuário envia sua própria foto de perfil"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuário atualiza sua própria foto de perfil" on storage.objects;
create policy "Usuário atualiza sua própria foto de perfil"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_founder()
    )
  );

drop policy if exists "Usuário ou fundador apaga foto de perfil" on storage.objects;
create policy "Usuário ou fundador apaga foto de perfil"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'profile-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_founder()
    )
  );

-- 4. Políticas de acesso para verification-selfies (PRIVADO: apenas dono e fundador)
drop policy if exists "Selfie privada: dono ou fundador lê" on storage.objects;
create policy "Selfie privada: dono ou fundador lê"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-selfies'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_founder()
    )
  );

drop policy if exists "Selfie privada: usuário envia apenas na própria pasta" on storage.objects;
create policy "Selfie privada: usuário envia apenas na própria pasta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-selfies'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Selfie privada: usuário atualiza apenas a própria" on storage.objects;
create policy "Selfie privada: usuário atualiza apenas a própria"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'verification-selfies'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Selfie privada: dono ou fundador apaga" on storage.objects;
create policy "Selfie privada: dono ou fundador apaga"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'verification-selfies'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_founder()
    )
  );

-- 5. Impede usuário comum de aprovar a própria selfie manualmente
create or replace function public.guard_selfie_approval()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if public.is_founder() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.verified_selfie := false;
    if new.selfie_status not in ('none', 'pending') then
      new.selfie_status := 'none';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.selfie_status = 'approved' and old.selfie_status is distinct from 'approved' then
      new.selfie_status := 'pending';
    end if;
    if new.verified_selfie = true and old.verified_selfie is distinct from true then
      new.verified_selfie := false;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_selfie on public.profiles;
create trigger trg_profiles_guard_selfie
  before insert or update on public.profiles
  for each row execute function public.guard_selfie_approval();

notify pgrst, 'reload schema';

select 'OK - Upload de fotos e selfies privadas ativado' as status;
