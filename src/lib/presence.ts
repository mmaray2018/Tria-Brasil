import { PresenceMode, Profile, UserSession } from '../types';

export const NOTE_MAX_LENGTH = 60;
export const NOTE_TTL_MS = 24 * 60 * 60 * 1000;

export const QUICK_NOTE_IDEAS = [
  'Livre hoje à noite',
  'Drink em local discreto',
  'A fim de papo bom',
  'Buscando conexão hoje',
  'Fim de semana livre',
];

export const PRESENCE_OPTIONS: Array<{
  value: PresenceMode;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: 'hidden',
    label: 'Discreto (oculto)',
    shortLabel: 'Oculto',
    description: 'Ninguém vê seu status e você também não vê o dos outros.',
  },
  {
    value: 'active_today',
    label: 'Ativo hoje',
    shortLabel: 'Ativo hoje',
    description: 'Mostra de forma leve quando você entrou no dia, sem minuto exato.',
  },
  {
    value: 'open_now',
    label: 'Aberto a conversar',
    shortLabel: 'Aberto agora',
    description: 'Sinaliza que você topa trocar ideia com mais rapidez hoje.',
  },
];

export function isNoteActive(note?: string | null, noteAt?: string | null): boolean {
  if (!note || !note.trim() || !noteAt) return false;
  const ts = new Date(noteAt).getTime();
  if (Number.isNaN(ts)) return false;
  const age = Date.now() - ts;
  return age >= -60_000 && age < NOTE_TTL_MS;
}

export function formatNoteRemaining(noteAt?: string | null): string {
  if (!noteAt) return '';
  const ts = new Date(noteAt).getTime();
  if (Number.isNaN(ts)) return '';
  const remainingMs = Math.max(0, ts + NOTE_TTL_MS - Date.now());
  const hours = Math.floor(remainingMs / (60 * 60 * 1000));
  if (hours >= 1) return `${hours}h restantes`;
  const minutes = Math.max(1, Math.ceil(remainingMs / (60 * 1000)));
  return `${minutes}m restantes`;
}

export function getReciprocalPresenceBadge(
  viewerMode: PresenceMode | undefined,
  target: Pick<Profile, 'presenceMode' | 'lastActiveAt'>
): { label: string; tone: 'emerald' | 'sky' } | null {
  const safeViewerMode: PresenceMode = viewerMode ?? 'active_today';
  if (safeViewerMode === 'hidden') return null;

  const targetMode: PresenceMode = target.presenceMode ?? 'active_today';
  if (targetMode === 'hidden') return null;

  if (target.lastActiveAt) {
    const ts = new Date(target.lastActiveAt).getTime();
    if (!Number.isNaN(ts)) {
      const ageMs = Date.now() - ts;
      if (ageMs >= -60_000 && ageMs < 15 * 60 * 1000) {
        return { label: 'Online agora', tone: 'emerald' };
      }
      if (ageMs >= -60_000 && ageMs < 24 * 60 * 60 * 1000) {
        return { label: 'Online recentemente', tone: 'emerald' };
      }
    }
  }

  if (targetMode === 'open_now') {
    return { label: 'Online recentemente', tone: 'emerald' };
  }

  return null;
}

export interface ProfileStrengthItem {
  id: string;
  label: string;
  done: boolean;
  points: number;
  hint: string;
}

export interface ProfileStrengthResult {
  percent: number;
  level: string;
  completedCount: number;
  totalCount: number;
  items: ProfileStrengthItem[];
  nextHint: string | null;
}

export function computeProfileStrength(session: UserSession): ProfileStrengthResult {
  const photoCount = Array.isArray(session.photos)
    ? session.photos.filter(Boolean).length
    : session.imageUrl
      ? 1
      : 0;

  const items: ProfileStrengthItem[] = [
    {
      id: 'cover',
      label: 'Foto de capa',
      done: photoCount >= 1 || Boolean(session.imageUrl),
      points: 20,
      hint: 'Adicione sua foto principal',
    },
    {
      id: 'gallery',
      label: '2+ fotos na galeria',
      done: photoCount >= 2,
      points: 15,
      hint: 'Adicione pelo menos mais 1 foto',
    },
    {
      id: 'bio',
      label: 'Bio direta',
      done: session.bio.trim().length >= 20,
      points: 15,
      hint: 'Escreva pelo menos uma frase na bio',
    },
    {
      id: 'dynamics',
      label: 'Dinâmicas',
      done: session.dynamics.length >= 1,
      points: 10,
      hint: 'Escolha suas dinâmicas de interesse',
    },
    {
      id: 'boundaries',
      label: 'Limites e acordos',
      done: session.boundaries.trim().length >= 6,
      points: 10,
      hint: 'Preencha seus limites e acordos',
    },
    {
      id: 'note',
      label: 'Nota de 24h ativa',
      done: isNoteActive(session.dailyNote, session.dailyNoteAt),
      points: 10,
      hint: 'Deixe uma nota curta em Matches',
    },
    {
      id: 'verified',
      label: 'Selo Azul facial',
      done: Boolean(session.verifiedSelfie),
      points: 20,
      hint: 'Faça a verificação facial ao vivo',
    },
  ];

  const percent = items.reduce((sum, item) => sum + (item.done ? item.points : 0), 0);
  const completedCount = items.filter((item) => item.done).length;
  const firstPending = items.find((item) => !item.done) ?? null;

  const level =
    percent >= 100
      ? 'Perfil completo'
      : percent >= 75
        ? 'Quase lá'
        : percent >= 45
          ? 'Bom começo'
          : 'Inicial';

  return {
    percent,
    level,
    completedCount,
    totalCount: items.length,
    items,
    nextHint: firstPending ? firstPending.hint : null,
  };
}
