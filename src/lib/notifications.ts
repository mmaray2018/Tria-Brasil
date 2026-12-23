import { DISGUISED_NOTIFICATION_TEXT, getStoredDisguise } from './appDisguise';

const STORAGE_KEY = 'tria_br_notif_prefs_v1';

export interface NotificationPrefs {
  enabled: boolean;
  discreetCopy: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  enabled: false,
  discreetCopy: true,
};

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function getNotificationPrefs(): NotificationPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      enabled: Boolean(parsed.enabled),
      discreetCopy: parsed.discreetCopy !== false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveNotificationPrefs(next: NotificationPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const permission = await Notification.requestPermission();
    const current = getNotificationPrefs();
    saveNotificationPrefs({
      ...current,
      enabled: permission === 'granted',
    });
    return permission;
  } catch {
    return Notification.permission;
  }
}

export interface SystemNotificationPayload {
  title: string;
  body: string;
  discreetTitle?: string;
  discreetBody?: string;
  tag: string;
  onClick?: () => void;
  force?: boolean;
}

export async function showSystemNotification(
  payload: SystemNotificationPayload
): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  if (Notification.permission !== 'granted') return false;

  const prefs = getNotificationPrefs();
  if (!payload.force && !prefs.enabled) return false;

  const disguise = getStoredDisguise();
  const isCamouflaged = disguise.isCamouflaged;
  const useDiscreet = prefs.discreetCopy || isCamouflaged;

  const title = isCamouflaged
    ? DISGUISED_NOTIFICATION_TEXT
    : useDiscreet
      ? payload.discreetTitle || 'Trisal'
      : payload.title;
  const body = isCamouflaged
    ? DISGUISED_NOTIFICATION_TEXT
    : useDiscreet
      ? payload.discreetBody || 'Você tem uma nova atualização no app.'
      : payload.body;

  const options: NotificationOptions = {
    body,
    icon: isCamouflaged ? disguise.icon192 : '/pwa-192x192.png',
    badge: isCamouflaged ? disguise.icon192 : '/pwa-192x192.png',
    tag: payload.tag,
    silent: false,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fall back to window Notification below
  }

  try {
    const notif = new Notification(title, options);
    notif.onclick = () => {
      try {
        window.focus();
        payload.onClick?.();
        notif.close();
      } catch {
        // Ignore focus errors
      }
    };
    return true;
  } catch {
    return false;
  }
}
