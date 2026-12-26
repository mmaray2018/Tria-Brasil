import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCheck,
  LogIn,
  LogOut,
  ScanFace,
  ShieldAlert,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getNotificationPermission,
  getNotificationPrefs,
  isNotificationSupported,
  requestNotificationPermission,
  saveNotificationPrefs,
  showSystemNotification,
} from '../lib/notifications';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getFacialVerificationAudit } from '../lib/faceVerify';
import type { AdminSection } from './AdminPanel';

type AlertCategory = 'signup' | 'enter' | 'logout' | 'facial' | 'security';

interface FounderAlertItem {
  id: string;
  category: AlertCategory;
  title: string;
  body: string;
  detail?: string;
  createdAt: string;
  targetSection: AdminSection;
  tone: 'emerald' | 'sky' | 'amber' | 'red' | 'pink';
}

interface FounderNotificationsCenterProps {
  isFounder: boolean;
  onOpenAdminSection: (section: AdminSection) => void;
}

const PREFS_KEY = 'tria_founder_live_alerts_prefs_v1';
const LAST_READ_KEY = 'tria_founder_live_alerts_last_read_v1';
const POLL_INTERVAL_MS = 20_000;
const TOAST_AUTO_DISMISS_MS = 9_000;
const MAX_TOASTS = 3;
const MAX_ITEMS = 40;

interface FounderAlertPrefs {
  paused: boolean;
  sound: boolean;
}

function loadPrefs(): FounderAlertPrefs {
  if (typeof window === 'undefined') return { paused: false, sound: true };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { paused: false, sound: true };
    const parsed = JSON.parse(raw) as Partial<FounderAlertPrefs>;
    return {
      paused: Boolean(parsed.paused),
      sound: parsed.sound !== false,
    };
  } catch {
    return { paused: false, sound: true };
  }
}

function savePrefs(prefs: FounderAlertPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLastReadTs(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(LAST_READ_KEY);
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

function saveLastReadTs(ts: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_READ_KEY, String(ts));
  } catch {
    // Ignore storage quota errors
  }
}

function playGentleChime(category: AlertCategory): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq =
      category === 'security' ? 520 : category === 'signup' ? 660 : category === 'facial' ? 740 : 587;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 400);
  } catch {
    // Audio playback may be blocked until first user gesture
  }
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'agora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `há ${diffHr}h`;
  return new Date(ts).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deviceLabel(raw: unknown): string {
  if (raw === 'mobile') return 'Celular';
  if (raw === 'tablet') return 'Tablet';
  return 'PC';
}

function profileLocation(row: Record<string, unknown>): string {
  const city = typeof row.city === 'string' && row.city.trim() ? row.city.trim() : '';
  const state = typeof row.state === 'string' && row.state.trim() ? row.state.trim() : '';
  if (city && state) return `${city}/${state}`;
  return city || state || 'Brasil';
}

function mapProfileEvents(row: Record<string, unknown>): FounderAlertItem[] {
  const id = String(row.id ?? '');
  if (!id) return [];
  const name = typeof row.name === 'string' && row.name.trim() ? row.name.trim() : 'Novo perfil';
  const loc = profileLocation(row);
  const type = typeof row.type === 'string' && row.type.trim() ? row.type.trim() : '';
  const out: FounderAlertItem[] = [];

  if (row.created_at) {
    out.push({
      id: `signup_${id}`,
      category: 'signup',
      title: `Novo cadastro: ${name}`,
      body: `${type ? `${type} · ` : ''}${loc}`,
      createdAt: String(row.created_at),
      targetSection: 'users',
      tone: 'pink',
    });
  }

  if (row.last_logout_at) {
    const logoutIso = String(row.last_logout_at);
    out.push({
      id: `logout_${id}_${logoutIso}`,
      category: 'logout',
      title: `Saiu do app: ${name}`,
      body: `Encerrou a sessão (${loc}).`,
      createdAt: logoutIso,
      targetSection: 'users',
      tone: 'amber',
    });
  }

  const selfieStatus =
    row.selfie_status === 'pending' ||
    row.selfie_status === 'approved' ||
    row.selfie_status === 'rejected'
      ? row.selfie_status
      : 'none';
  const hasSelfieSignal =
    Boolean(row.selfie_submitted_at) ||
    selfieStatus === 'pending' ||
    (Boolean(row.verified_selfie) && row.face_match_score !== null && row.face_match_score !== undefined);

  if (hasSelfieSignal && (row.selfie_submitted_at || row.created_at)) {
    const score =
      row.face_match_score !== null && row.face_match_score !== undefined
        ? Number(row.face_match_score)
        : null;
    const audit = getFacialVerificationAudit({
      verifiedSelfie: Boolean(row.verified_selfie),
      selfieStatus,
      selfiePath: row.selfie_path ? String(row.selfie_path) : null,
      faceMatchScore: score,
      faceLivenessOk: Boolean(row.face_liveness_ok),
      selfieSubmittedAt: row.selfie_submitted_at ? String(row.selfie_submitted_at) : null,
    });
    const ts = String(row.selfie_submitted_at || row.created_at);
    out.push({
      id: `facial_${id}_${selfieStatus}_${score ?? 'na'}_${ts}`,
      category: 'facial',
      title: `Facial: ${name} · ${audit.shortLabel}`,
      body: audit.detail,
      createdAt: ts,
      targetSection: 'users',
      tone: audit.tone === 'emerald' ? 'emerald' : audit.tone === 'red' ? 'red' : 'sky',
    });
  }

  return out;
}

function mapVisitEvent(
  row: Record<string, unknown>,
  profileNameById: Map<string, string>,
  profileNameByAuthId: Map<string, string>
): FounderAlertItem | null {
  const id = String(row.id ?? '');
  if (!id) return null;
  const lastSeen = String(row.last_seen_at ?? row.first_seen_at ?? '');
  if (!lastSeen) return null;
  const profileId = row.profile_id ? String(row.profile_id) : null;
  const authUserId = row.auth_user_id ? String(row.auth_user_id) : null;
  const knownName =
    (profileId && profileNameById.get(profileId)) ||
    (authUserId && profileNameByAuthId.get(authUserId)) ||
    null;

  const city =
    typeof row.city === 'string' && row.city && row.city !== 'Não identificado'
      ? row.city
      : '';
  const region =
    typeof row.region === 'string' && row.region && row.region !== 'Não identificado'
      ? row.region
      : '';
  const country = typeof row.country === 'string' && row.country ? row.country : 'Local desconhecido';
  const where = [city, region, country].filter(Boolean).join(', ');
  const isSignup = Boolean(row.is_signup);

  // Bucket timestamp to 10-minute window so passive heartbeat pings don't spam toasts
  const bucket = Math.floor(new Date(lastSeen).getTime() / (10 * 60 * 1000));
  const actor = knownName || (isSignup ? 'Novo visitante (cadastro)' : 'Visitante');

  return {
    id: `visit_${id}_${isSignup ? 'su' : 'in'}_${bucket}`,
    category: 'enter',
    title: isSignup ? `Entrou (cadastro): ${actor}` : `Entrou no app: ${actor}`,
    body: `${deviceLabel(row.device_type)} · ${where}`,
    createdAt: lastSeen,
    targetSection: 'visits',
    tone: 'sky',
  };
}

function mapSecurityEvent(row: Record<string, unknown>): FounderAlertItem | null {
  const id = String(row.id ?? '');
  if (!id) return null;
  const createdAt = String(row.created_at ?? '');
  if (!createdAt) return null;
  const eventType = String(row.event_type ?? '');
  const severity = String(row.severity ?? 'medium');
  const details = typeof row.details === 'string' && row.details.trim() ? row.details.trim() : 'Evento registrado.';
  const isReport = eventType === 'denuncia_usuario';
  return {
    id: `sec_${id}`,
    category: 'security',
    title: isReport
      ? `Denúncia recebida (${severity.toUpperCase()})`
      : `Alerta de segurança (${severity.toUpperCase()})`,
    body: details,
    createdAt,
    targetSection: isReport ? 'moderation' : 'security',
    tone: 'red',
  };
}

function mapReportBlockEvent(
  row: Record<string, unknown>,
  profileNameById: Map<string, string>
): FounderAlertItem | null {
  const id = String(row.id ?? '');
  if (!id) return null;
  const reason = typeof row.reason === 'string' ? row.reason.trim() : '';
  const lower = reason.toLowerCase();
  if (!lower.includes('denúncia') && !lower.includes('denuncia')) return null;
  const createdAt = String(row.created_at ?? '');
  if (!createdAt) return null;
  const blockedId = String(row.blocked_id ?? '');
  const targetName = profileNameById.get(blockedId) || blockedId || 'perfil';
  return {
    id: `rpt_${id}_${reason.slice(0, 24)}`,
    category: 'security',
    title: `Denúncia contra ${targetName}`,
    body: reason,
    createdAt,
    targetSection: 'moderation',
    tone: 'red',
  };
}

function getCategoryMeta(category: AlertCategory) {
  switch (category) {
    case 'signup':
      return {
        label: 'Cadastro',
        icon: UserPlus,
        badgeClass: 'bg-[#FF5864]/15 border-[#FF5864]/35 text-[#FF8A94]',
      };
    case 'enter':
      return {
        label: 'Entrada',
        icon: LogIn,
        badgeClass: 'bg-sky-500/15 border-sky-400/35 text-sky-300',
      };
    case 'logout':
      return {
        label: 'Saída',
        icon: LogOut,
        badgeClass: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
      };
    case 'facial':
      return {
        label: 'Facial',
        icon: ScanFace,
        badgeClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
      };
    case 'security':
      return {
        label: 'Segurança',
        icon: ShieldAlert,
        badgeClass: 'bg-red-500/15 border-red-400/35 text-red-300',
      };
  }
}

export const FounderNotificationsCenter: React.FC<FounderNotificationsCenterProps> = ({
  isFounder,
  onOpenAdminSection,
}) => {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<FounderAlertPrefs>(() => loadPrefs());
  const [lastReadTs, setLastReadTs] = useState<number>(() => loadLastReadTs());
  const [items, setItems] = useState<FounderAlertItem[]>([]);
  const [toasts, setToasts] = useState<FounderAlertItem[]>([]);
  const [filter, setFilter] = useState<'all' | AlertCategory>('all');
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [sysNotifPermission, setSysNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermission());

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const prefsRef = useRef(prefs);
  const profileNameByIdRef = useRef<Map<string, string>>(new Map());
  const profileNameByAuthIdRef = useRef<Map<string, string>>(new Map());
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    prefsRef.current = prefs;
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
  }, []);

  const pushIncomingAlerts = useCallback(
    (incoming: FounderAlertItem[], announce: boolean) => {
      if (incoming.length === 0) return;

      const fresh: FounderAlertItem[] = [];
      for (const item of incoming) {
        if (!seenIdsRef.current.has(item.id)) {
          seenIdsRef.current.add(item.id);
          fresh.push(item);
        }
      }
      if (fresh.length === 0) return;

      setItems((prev) => {
        const map = new Map<string, FounderAlertItem>();
        for (const it of [...fresh, ...prev]) {
          map.set(it.id, it);
        }
        return Array.from(map.values())
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, MAX_ITEMS);
      });

      if (!announce || prefsRef.current.paused) return;

      const newestFirst = [...fresh].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const toShow = newestFirst.slice(0, MAX_TOASTS);

      setToasts((prev) => {
        const next = [...toShow, ...prev.filter((p) => !toShow.some((t) => t.id === p.id))];
        return next.slice(0, MAX_TOASTS);
      });

      for (const t of toShow) {
        const timer = window.setTimeout(() => dismissToast(t.id), TOAST_AUTO_DISMISS_MS);
        toastTimersRef.current.set(t.id, timer);
      }

      if (prefsRef.current.sound && toShow[0]) {
        playGentleChime(toShow[0].category);
      }

      if (toShow[0] && getNotificationPermission() === 'granted') {
        const top = toShow[0];
        void showSystemNotification({
          title: `Trisal Brasil · ${top.title}`,
          body: top.body,
          discreetTitle: 'Trisal',
          discreetBody: top.title,
          tag: `founder_${top.id}`,
          force: true,
          onClick: () => onOpenAdminSection(top.targetSection),
        });
      }
    },
    [dismissToast, onOpenAdminSection]
  );

  const fetchSnapshot = useCallback(async () => {
    if (!isFounder || !isSupabaseConfigured || !supabase) return;
    if (initializedRef.current && typeof document !== 'undefined' && document.hidden) return;

    const [profilesRes, visitsRes, securityRes, blocksRes] = await Promise.all([
      supabase
        .from('profiles')
        .select(
          'id, auth_user_id, name, type, city, state, created_at, last_logout_at, verified_selfie, selfie_status, selfie_path, face_match_score, face_liveness_ok, selfie_submitted_at'
        )
        .order('created_at', { ascending: false })
        .limit(40),
      supabase
        .from('site_visits')
        .select('id, profile_id, auth_user_id, device_type, city, region, country, is_signup, first_seen_at, last_seen_at')
        .order('last_seen_at', { ascending: false })
        .limit(35),
      supabase
        .from('security_events')
        .select('id, event_type, severity, details, created_at')
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('blocks')
        .select('id, blocker_id, blocked_id, reason, created_at')
        .order('created_at', { ascending: false })
        .limit(25),
    ]);

    const nameById = new Map<string, string>(profileNameByIdRef.current);
    const nameByAuth = new Map<string, string>(profileNameByAuthIdRef.current);
    const collected: FounderAlertItem[] = [];

    if (!profilesRes.error && Array.isArray(profilesRes.data)) {
      for (const row of profilesRes.data as Array<Record<string, unknown>>) {
        const pid = String(row.id ?? '');
        const pname = typeof row.name === 'string' ? row.name.trim() : '';
        if (pid && pname) nameById.set(pid, pname);
        if (row.auth_user_id && pname) nameByAuth.set(String(row.auth_user_id), pname);
        collected.push(...mapProfileEvents(row));
      }
      profileNameByIdRef.current = nameById;
      profileNameByAuthIdRef.current = nameByAuth;
    }

    if (!visitsRes.error && Array.isArray(visitsRes.data)) {
      for (const row of visitsRes.data as Array<Record<string, unknown>>) {
        const item = mapVisitEvent(row, nameById, nameByAuth);
        if (item) collected.push(item);
      }
    }

    if (!securityRes.error && Array.isArray(securityRes.data)) {
      for (const row of securityRes.data as Array<Record<string, unknown>>) {
        const item = mapSecurityEvent(row);
        if (item) collected.push(item);
      }
    }

    if (!blocksRes.error && Array.isArray(blocksRes.data)) {
      for (const row of blocksRes.data as Array<Record<string, unknown>>) {
        const item = mapReportBlockEvent(row, nameById);
        if (item) collected.push(item);
      }
    }

    const announce = initializedRef.current;
    pushIncomingAlerts(collected, announce);
    if (!initializedRef.current) {
      initializedRef.current = true;
    }
  }, [isFounder, pushIncomingAlerts]);

  useEffect(() => {
    if (!isFounder || !isSupabaseConfigured || !supabase) return;

    void fetchSnapshot();

    const client = supabase;
    const channel = client
      .channel('founder-live-alerts')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload) => {
          const row = payload.new as Record<string, unknown> | undefined;
          if (!row) return;
          const pid = String(row.id ?? '');
          const pname = typeof row.name === 'string' ? row.name.trim() : '';
          if (pid && pname) profileNameByIdRef.current.set(pid, pname);
          if (row.auth_user_id && pname) {
            profileNameByAuthIdRef.current.set(String(row.auth_user_id), pname);
          }
          pushIncomingAlerts(mapProfileEvents(row), true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_visits' },
        (payload) => {
          const row = payload.new as Record<string, unknown> | undefined;
          if (!row) return;
          const item = mapVisitEvent(
            row,
            profileNameByIdRef.current,
            profileNameByAuthIdRef.current
          );
          if (item) pushIncomingAlerts([item], true);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'security_events' },
        (payload) => {
          const row = payload.new as Record<string, unknown> | undefined;
          if (!row) return;
          const item = mapSecurityEvent(row);
          if (item) pushIncomingAlerts([item], true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blocks' },
        (payload) => {
          const row = payload.new as Record<string, unknown> | undefined;
          if (!row) return;
          const item = mapReportBlockEvent(row, profileNameByIdRef.current);
          if (item) pushIncomingAlerts([item], true);
        }
      )
      .subscribe((status) => {
        setRealtimeLive(status === 'SUBSCRIBED');
      });

    const intervalId = window.setInterval(() => {
      void fetchSnapshot();
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      void client.removeChannel(channel);
    };
  }, [isFounder, fetchSnapshot, pushIncomingAlerts]);

  const unreadCount = useMemo(() => {
    return items.filter((it) => {
      const ts = new Date(it.createdAt).getTime();
      return Number.isFinite(ts) && ts > lastReadTs;
    }).length;
  }, [items, lastReadTs]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((it) => it.category === filter);
  }, [items, filter]);

  const markAllRead = () => {
    const now = Date.now();
    setLastReadTs(now);
    saveLastReadTs(now);
  };

  const handleEnableSystemNotifications = async () => {
    const perm = await requestNotificationPermission();
    setSysNotifPermission(perm);
    if (perm === 'granted') {
      const cur = getNotificationPrefs();
      saveNotificationPrefs({ ...cur, enabled: true });
      void showSystemNotification({
        title: 'Lembretes ativados!',
        body: 'Você receberá avisos de cadastros, entradas e saídas aqui.',
        discreetTitle: 'Trisal',
        discreetBody: 'Avisos ao vivo ativados.',
        tag: 'founder-test-active',
        force: true,
      });
    }
  };

  if (!isFounder) return null;

  return (
    <>
      {/* Stacked live reminder toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-36 md:bottom-20 right-4 z-50 w-[min(92vw,356px)] flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((toast) => {
            const meta = getCategoryMeta(toast.category);
            const Icon = meta.icon;
            return (
              <div
                key={toast.id}
                className="pointer-events-auto rounded-2xl bg-[#12141A]/95 backdrop-blur-md border border-white/15 shadow-2xl p-3.5 flex items-start gap-3"
              >
                <span
                  className={`shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center ${meta.badgeClass}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {meta.label} · {formatRelativeTime(toast.createdAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => dismissToast(toast.id)}
                      aria-label="Fechar aviso"
                      className="text-zinc-500 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-bold text-white leading-snug">{toast.title}</p>
                  <p className="text-[11px] text-zinc-300 leading-snug line-clamp-2">
                    {toast.body}
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        dismissToast(toast.id);
                        onOpenAdminSection(toast.targetSection);
                      }}
                      className="text-[11px] font-semibold text-[#FF8A94] hover:text-white underline underline-offset-2 cursor-pointer"
                    >
                      Abrir no painel
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Founder Bell Button */}
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) markAllRead();
            return next;
          });
        }}
        title="Lembretes ao vivo do fundador"
        aria-label="Abrir lembretes ao vivo do fundador"
        className={`fixed bottom-20 md:bottom-5 right-4 z-40 h-12 px-3.5 rounded-full border shadow-2xl flex items-center gap-2 transition-all cursor-pointer ${
          open
            ? 'bg-[#FF5864] border-[#FF8A94] text-white'
            : 'bg-[#12141A]/95 hover:bg-[#1A1D26] border-white/15 text-white backdrop-blur-md'
        }`}
      >
        <span className="relative flex items-center justify-center">
          {prefs.paused ? <BellOff className="w-5 h-5 text-zinc-400" /> : <Bell className="w-5 h-5" />}
          {!prefs.paused && realtimeLive && (
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#12141A]" />
          )}
        </span>
        <span className="text-xs font-bold hidden sm:inline">Lembretes</span>
        {unreadCount > 0 && !open && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF5864] text-[10px] font-extrabold text-white flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Drawer Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Central de lembretes do fundador"
          className="fixed bottom-36 md:bottom-20 right-4 z-50 w-[min(94vw,400px)] max-h-[72vh] rounded-2xl bg-[#0F1117] border border-white/15 shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#12141A]">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-sm font-bold text-white">Lembretes ao vivo</h3>
                <span
                  className={`w-2 h-2 rounded-full ${
                    prefs.paused
                      ? 'bg-zinc-500'
                      : realtimeLive
                        ? 'bg-emerald-400'
                        : 'bg-amber-400'
                  }`}
                  title={
                    prefs.paused
                      ? 'Pausado'
                      : realtimeLive
                        ? 'Conectado em tempo real'
                        : 'Atualizando a cada 20s'
                  }
                />
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">
                Quem se cadastra, entra, sai ou faz verificação facial.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar central de lembretes"
              className="w-8 h-8 rounded-lg bg-[#181B23] hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-2.5 border-b border-white/[0.07] bg-[#0B0C11] space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, sound: !p.sound }))}
                className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  prefs.sound
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                    : 'bg-[#181B23] border-white/10 text-zinc-400'
                }`}
              >
                {prefs.sound ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{prefs.sound ? 'Som ligado' : 'Sem som'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, paused: !p.paused }))}
                className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  prefs.paused
                    ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                    : 'bg-[#181B23] border-white/10 text-zinc-200'
                }`}
              >
                {prefs.paused ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                <span>{prefs.paused ? 'Pausado' : 'Pausar'}</span>
              </button>
              {isNotificationSupported() && (
                <button
                  type="button"
                  onClick={() => void handleEnableSystemNotifications()}
                  className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    sysNotifPermission === 'granted'
                      ? 'bg-sky-500/15 border-sky-400/35 text-sky-300'
                      : sysNotifPermission === 'denied'
                        ? 'bg-red-500/15 border-red-400/30 text-red-300'
                        : 'bg-[#FF5864]/15 border-[#FF5864]/40 text-[#FF8A94]'
                  }`}
                >
                  {sysNotifPermission === 'granted'
                    ? 'Sistema: Ativo'
                    : sysNotifPermission === 'denied'
                      ? 'Sistema: Bloqueado'
                      : 'Ativar no celular'}
                </button>
              )}
              <button
                type="button"
                onClick={markAllRead}
                className="ml-auto min-h-[30px] px-2 rounded-lg bg-[#181B23] hover:bg-white/10 border border-white/10 text-[11px] text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
                title="Marcar todos como lidos"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Lidos</span>
              </button>
            </div>
            <p className="text-[10px] text-zinc-500 leading-snug">
              Os avisos na tela chegam com o app ou aba aberta. Com a permissão do celular/navegador, também aparecem em segundo plano quando o aparelho permitir.
            </p>
            <div className="flex flex-wrap gap-1 pt-0.5">
              {(
                [
                  ['all', 'Todos'],
                  ['signup', 'Cadastros'],
                  ['enter', 'Entradas'],
                  ['logout', 'Saídas'],
                  ['facial', 'Facial'],
                  ['security', 'Segurança'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold border cursor-pointer ${
                    filter === key
                      ? 'bg-white text-[#090A0D] border-white'
                      : 'bg-[#181B23] text-zinc-400 border-white/[0.08] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
            {filteredItems.length === 0 ? (
              <p className="p-6 text-center text-xs text-zinc-400">
                Nenhum lembrete registrado neste filtro ainda.
              </p>
            ) : (
              filteredItems.map((it) => {
                const meta = getCategoryMeta(it.category);
                const Icon = meta.icon;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenAdminSection(it.targetSection);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-white/[0.04] flex items-start gap-3 transition-colors cursor-pointer"
                  >
                    <span
                      className={`shrink-0 w-8 h-8 rounded-lg border flex items-center justify-center ${meta.badgeClass}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          {meta.label}
                        </span>
                        <span className="text-[10px] font-mono-num text-zinc-500">
                          {formatRelativeTime(it.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-white leading-snug">{it.title}</p>
                      <p className="text-[11px] text-zinc-400 leading-snug line-clamp-2">
                        {it.body}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </>
  );
};
