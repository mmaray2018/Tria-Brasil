import { IdentityLabel, ProfileType } from '../types';

export const INCLUSION_STATEMENT =
  'Todas as formas de amar são bem-vindas. Preconceito aqui é banimento.';

export const IDENTITY_OPTIONS: IdentityLabel[] = [
  'Lésbica',
  'Gay',
  'Bi',
  'Pan',
  'Trans',
  'Não-binário',
  'Hétero',
  'Prefiro não dizer',
];

export const PRONOUN_SUGGESTIONS: string[] = [
  'ela/dela',
  'ele/dele',
  'elu/delu',
  'ela/elu',
  'ele/elu',
];

export const PREJUDICE_REPORT_REASON = 'Preconceito / discriminação';

export const STANDARD_REPORT_REASONS: string[] = [
  'Não respeitou o "não" / insistência',
  PREJUDICE_REPORT_REASON,
  'Assédio ou desrespeito',
  'Vazamento de foto ou print',
  'Perfil falso ou golpe',
  'Menor de 18 anos / conteúdo ilegal',
  'Outro motivo',
];

export const QUICK_DISCOVERY_TYPES: Array<{ label: string; value: ProfileType }> = [
  { label: 'Casal H+M', value: 'Casal H+M' },
  { label: 'Casal M+M', value: 'Casal M+M' },
  { label: 'Casal H+H', value: 'Casal H+H' },
  { label: 'Trisal', value: 'Trisal' },
  { label: 'Mulher Single', value: 'Mulher Single' },
  { label: 'Homem Single', value: 'Homem Single' },
  { label: 'Não-Binária', value: 'Pessoa Não-Binária' },
];

export interface StoredIdentitySettings {
  identityLabel: IdentityLabel | '';
  pronouns: string;
  showPrideBadge: boolean;
}

const IDENTITY_STORAGE_PREFIX = 'tria_br_identity_v1_';

export function sanitizeIdentityLabel(value: unknown): IdentityLabel | '' {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  const match = IDENTITY_OPTIONS.find(
    (opt) => opt.toLowerCase() === trimmed.toLowerCase()
  );
  return match ?? '';
}

export function sanitizePronouns(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 30);
}

export function getPublicIdentityLabel(value?: string | null): string | null {
  const clean = sanitizeIdentityLabel(value);
  if (!clean || clean === 'Prefiro não dizer') return null;
  return clean;
}

export function isPrejudiceReportReason(reason?: string | null): boolean {
  if (!reason) return false;
  const normalized = reason
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return (
    normalized.includes('preconceito') ||
    normalized.includes('discriminac') ||
    normalized.includes('lgbtfob') ||
    normalized.includes('homofob') ||
    normalized.includes('transfob')
  );
}

export function loadLocalIdentitySettings(profileId: string): StoredIdentitySettings {
  const fallback: StoredIdentitySettings = {
    identityLabel: '',
    pronouns: '',
    showPrideBadge: false,
  };
  if (typeof window === 'undefined' || !profileId) return fallback;
  try {
    const raw = window.localStorage.getItem(`${IDENTITY_STORAGE_PREFIX}${profileId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredIdentitySettings>;
    return {
      identityLabel: sanitizeIdentityLabel(parsed.identityLabel),
      pronouns: sanitizePronouns(parsed.pronouns),
      showPrideBadge: Boolean(parsed.showPrideBadge),
    };
  } catch {
    return fallback;
  }
}

export function saveLocalIdentitySettings(
  profileId: string,
  settings: StoredIdentitySettings
): void {
  if (typeof window === 'undefined' || !profileId) return;
  try {
    window.localStorage.setItem(
      `${IDENTITY_STORAGE_PREFIX}${profileId}`,
      JSON.stringify({
        identityLabel: sanitizeIdentityLabel(settings.identityLabel),
        pronouns: sanitizePronouns(settings.pronouns),
        showPrideBadge: Boolean(settings.showPrideBadge),
      })
    );
  } catch {
    // Non-blocking fallback
  }
}
