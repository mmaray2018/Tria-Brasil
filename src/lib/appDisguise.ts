import { isFounderVipActive } from './founderVip';

export type AppDisguiseId =
  | 'default'
  | 'calculadora'
  | 'notas'
  | 'clima'
  | 'treino'
  | 'compras';

export interface AppDisguiseOption {
  id: AppDisguiseId;
  name: string;
  shortName: string;
  description: string;
  manifestHref: string;
  entryPath: string;
  icon192: string;
  icon512: string;
  appleTouchIcon: string;
  themeColor: string;
  accentColor: string;
  isCamouflaged: boolean;
}

export const DISGUISE_STORAGE_KEY = 'tria_br_app_disguise_v1';
export const DISGUISE_EVENT_NAME = 'tria:disguise-changed';
export const DISGUISE_INSTALL_QUERY = 'instalar';
const DISGUISE_NOTICE_KEY = 'tria_br_disguise_changed_notice_v1';

/**
 * Ícone Camuflado (Privacidade) é liberado exclusivamente para:
 * - Fundador
 * - Primeiros 100 VIP Fundadores ativos
 * - Planos pagos futuros (Trisal Plus / Trisal Black)
 */
export function canUseAppDisguise(params: {
  isFounder?: boolean;
  isFounderVip?: boolean;
  founderVipExpiresAt?: string | null;
  planTier?: string | null;
}): boolean {
  if (params.isFounder) return true;
  if (isFounderVipActive(params)) return true;
  if (params.planTier === 'plus' || params.planTier === 'black') return true;
  return false;
}

export const APP_DISGUISES: AppDisguiseOption[] = [
  {
    id: 'default',
    name: 'Trisal Brasil',
    shortName: 'Trisal',
    description: 'Ícone e nome originais do aplicativo.',
    manifestHref: '/manifest.webmanifest',
    entryPath: '/',
    icon192: '/pwa-192x192.png',
    icon512: '/pwa-512x512.png',
    appleTouchIcon: '/apple-touch-icon.png',
    themeColor: '#090A0D',
    accentColor: '#FF453A',
    isCamouflaged: false,
  },
  {
    id: 'calculadora',
    name: 'Calculadora',
    shortName: 'Calculadora',
    description: 'Calculadora simples e rápida para o dia a dia.',
    manifestHref: '/manifest-calculadora.webmanifest',
    entryPath: '/d/calculadora.html',
    icon192: '/disguise/calculadora/icon-192.png',
    icon512: '/disguise/calculadora/icon-512.png',
    appleTouchIcon: '/disguise/calculadora/apple-touch-icon.png',
    themeColor: '#111827',
    accentColor: '#F59E0B',
    isCamouflaged: true,
  },
  {
    id: 'notas',
    name: 'Notas',
    shortName: 'Notas',
    description: 'Bloco de notas simples para anotações rápidas.',
    manifestHref: '/manifest-notas.webmanifest',
    entryPath: '/d/notas.html',
    icon192: '/disguise/notas/icon-192.png',
    icon512: '/disguise/notas/icon-512.png',
    appleTouchIcon: '/disguise/notas/apple-touch-icon.png',
    themeColor: '#18150F',
    accentColor: '#F59E0B',
    isCamouflaged: true,
  },
  {
    id: 'clima',
    name: 'Clima',
    shortName: 'Clima',
    description: 'Consulta rápida de previsão e condições do tempo.',
    manifestHref: '/manifest-clima.webmanifest',
    entryPath: '/d/clima.html',
    icon192: '/disguise/clima/icon-192.png',
    icon512: '/disguise/clima/icon-512.png',
    appleTouchIcon: '/disguise/clima/apple-touch-icon.png',
    themeColor: '#0F2942',
    accentColor: '#FBBF24',
    isCamouflaged: true,
  },
  {
    id: 'treino',
    name: 'Treino',
    shortName: 'Treino',
    description: 'Registro simples de treinos e rotina diária.',
    manifestHref: '/manifest-treino.webmanifest',
    entryPath: '/d/treino.html',
    icon192: '/disguise/treino/icon-192.png',
    icon512: '/disguise/treino/icon-512.png',
    appleTouchIcon: '/disguise/treino/apple-touch-icon.png',
    themeColor: '#0B1513',
    accentColor: '#10B981',
    isCamouflaged: true,
  },
  {
    id: 'compras',
    name: 'Lista de Compras',
    shortName: 'Compras',
    description: 'Lista prática para organizar suas compras da semana.',
    manifestHref: '/manifest-compras.webmanifest',
    entryPath: '/d/compras.html',
    icon192: '/disguise/compras/icon-192.png',
    icon512: '/disguise/compras/icon-512.png',
    appleTouchIcon: '/disguise/compras/apple-touch-icon.png',
    themeColor: '#111521',
    accentColor: '#38BDF8',
    isCamouflaged: true,
  },
];

export const DISGUISE_COPY_SUBTITLE =
  'Sua vida íntima não é da conta de quem pega seu celular emprestado. Escolha como o app aparece na sua tela.';

export const DISGUISED_NOTIFICATION_TEXT = 'Você tem uma novidade';

export function isValidDisguiseId(value: unknown): value is AppDisguiseId {
  return APP_DISGUISES.some((item) => item.id === value);
}

export function getDisguiseOption(id?: AppDisguiseId | null): AppDisguiseOption {
  return APP_DISGUISES.find((item) => item.id === id) ?? APP_DISGUISES[0];
}

export function detectDisguiseFromPath(pathname?: string): AppDisguiseId | null {
  if (typeof window === 'undefined' && !pathname) return null;
  const path = (pathname ?? window.location.pathname).toLowerCase();
  const match = path.match(/^\/d\/(calculadora|notas|clima|treino|compras)\.html$/);
  if (match && isValidDisguiseId(match[1])) {
    return match[1];
  }
  return null;
}

export function getStoredDisguiseId(): AppDisguiseId {
  if (typeof window === 'undefined') return 'default';

  try {
    const raw = window.localStorage.getItem(DISGUISE_STORAGE_KEY);
    if (isValidDisguiseId(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }

  // Fallback when first opening a dedicated /d/<disguise>.html entry point without stored preference.
  const fromPath = detectDisguiseFromPath(window.location.pathname);
  if (fromPath) {
    try {
      window.localStorage.setItem(DISGUISE_STORAGE_KEY, fromPath);
    } catch {
      // Ignore storage errors
    }
    return fromPath;
  }

  return 'default';
}

export function getStoredDisguise(): AppDisguiseOption {
  return getDisguiseOption(getStoredDisguiseId());
}

export function isDisguiseActive(): boolean {
  return getStoredDisguise().isCamouflaged;
}

export function markDisguiseChangedNotice(id: AppDisguiseId): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DISGUISE_NOTICE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function consumeDisguiseChangedNotice(): AppDisguiseOption | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DISGUISE_NOTICE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(DISGUISE_NOTICE_KEY);
    if (isValidDisguiseId(raw)) {
      return getDisguiseOption(raw);
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function saveDisguiseId(id: AppDisguiseId): AppDisguiseOption {
  const option = getDisguiseOption(id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DISGUISE_STORAGE_KEY, option.id);
    } catch {
      // Ignore storage errors
    }
    applyDisguiseToDocument(option.id);
    window.dispatchEvent(new CustomEvent(DISGUISE_EVENT_NAME, { detail: option.id }));
  }
  return option;
}

function upsertHeadLink(rel: string, href: string, extra?: Record<string, string>): void {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    document.head.appendChild(el);
  }
  if (el.getAttribute('href') !== href) {
    el.setAttribute('href', href);
  }
  if (extra) {
    for (const [key, val] of Object.entries(extra)) {
      el.setAttribute(key, val);
    }
  }
}

function upsertMeta(name: string, content: string): void {
  let el = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.name = name;
    document.head.appendChild(el);
  }
  if (el.content !== content) {
    el.content = content;
  }
}

export function applyDisguiseToDocument(id?: AppDisguiseId): void {
  if (typeof document === 'undefined') return;
  const option = getDisguiseOption(id ?? getStoredDisguiseId());

  if (option.isCamouflaged) {
    document.title = option.name;
    upsertMeta('theme-color', option.themeColor);
    upsertMeta('apple-mobile-web-app-title', option.shortName);
    upsertHeadLink('manifest', option.manifestHref);
    upsertHeadLink('apple-touch-icon', option.appleTouchIcon);
    upsertHeadLink('icon', option.icon192, { type: 'image/png' });
  } else {
    document.title = 'Trisal Brasil — Conexões para Casais, Singles e Trisais';
    upsertMeta('theme-color', option.themeColor);
    upsertMeta('apple-mobile-web-app-title', 'Trisal Brasil');
    upsertHeadLink('manifest', option.manifestHref);
    upsertHeadLink('apple-touch-icon', `${option.appleTouchIcon}?v=chamas`);
    upsertHeadLink('icon', '/pwa-192x192.png?v=chamas', { type: 'image/png' });
  }
}

export function isOnDisguiseEntry(id: AppDisguiseId): boolean {
  if (typeof window === 'undefined') return false;
  const option = getDisguiseOption(id);
  return window.location.pathname === option.entryPath;
}

export function hasPendingDisguiseInstallQuery(): AppDisguiseId | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const flag = params.get(DISGUISE_INSTALL_QUERY);
  if (flag === '1') {
    return getStoredDisguiseId();
  }
  return null;
}

export function clearDisguiseInstallQuery(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has(DISGUISE_INSTALL_QUERY)) {
      url.searchParams.delete(DISGUISE_INSTALL_QUERY);
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  } catch {
    // Ignore history errors
  }
}

export function navigateToDisguisePage(id: AppDisguiseId, openInstallPrompt = true): void {
  if (typeof window === 'undefined') return;
  const option = saveDisguiseId(id);
  markDisguiseChangedNotice(option.id);
  const target = openInstallPrompt
    ? `${option.entryPath}?${DISGUISE_INSTALL_QUERY}=1`
    : option.entryPath;
  window.location.assign(target);
}
