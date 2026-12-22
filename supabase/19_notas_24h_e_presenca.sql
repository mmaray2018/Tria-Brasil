-- TRÍA Brasil — Aba 19 (OPCIONAL): Notas curtas de 24h e Status de Presença Recíproco
-- Pode ser executado no SQL Editor do Supabase quando quiser sincronizar notas e status entre contas.
-- Obs: o indicador "digitando..." usa Realtime Broadcast e NÃO precisa de SQL.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS presence_mode text NOT NULL DEFAULT 'active_today',
  ADD COLUMN IF NOT EXISTS daily_note text,
  ADD COLUMN IF NOT EXISTS daily_note_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_presence_mode_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_presence_mode_check
      CHECK (presence_mode IN ('hidden', 'active_today', 'open_now'));
  END IF;
END $$;
