import type { FounderDashboardData } from '../types';
import { isPrejudiceReportReason } from './inclusion';

export interface AgentAuditEntry {
  id: string;
  at: string; // ISO
  action: string;
  details: string;
  kind: 'count' | 'banner' | 'alert' | 'welcome' | 'radar';
}

export interface FounderRuleAlert {
  id: string;
  kind: 'report' | 'chat_contact' | 'suspicious';
  title: string;
  detail: string;
  createdAt: string;
}

const AUDIT_STORAGE_KEY = 'tria_agent_01_audit_v1';
const LAST_REGIONAL_ALERT_KEY = 'tria_br_last_regional_alert_v1';
const WELCOME_BLUE_KEY_PREFIX = 'tria_br_welcome_blue_v1_';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildExactCanalSpDraft(newBlueSpCount: number): string {
  if (newBlueSpCount > 0) {
    const noun =
      newBlueSpCount === 1
        ? '1 novo perfil verificado no Brasil'
        : `${newBlueSpCount} novos perfis verificados no Brasil`;
    return newBlueSpCount === 1
      ? `Entrou ${noun} hoje. Abre o app e vem conhecer com respeito e discrição: https://www.trisalbrasil.com/`
      : `Entraram ${noun} hoje. Abre o app e vem conhecer com respeito e discrição: https://www.trisalbrasil.com/`;
  }
  return `O Trisal Brasil está reunindo novos perfis com Selo Azul em todo o Brasil, com discrição e respeito. Acesse: https://www.trisalbrasil.com/`;
}

/**
 * Rule-based contact-sharing detector (zero paid AI).
 * Strictly used as a private alert signal for the founder — never auto-bans.
 */
export function detectContactAttemptInChat(text: string): {
  flagged: boolean;
  kind: 'phone' | 'whatsapp' | null;
} {
  const normalized = text.toLowerCase();
  const hasWhatsappTerm =
    /\b(whats|whatsapp|wpp|zap|zapzap)\b/.test(normalized) ||
    /wa\.me\/|api\.whatsapp\.com/.test(normalized);

  const digitOnly = text.replace(/\D/g, '');
  const hasPhonePattern =
    /(?:\+?55[\s.-]?)?(?:\(?\d{2}\)?[\s.-]?)9?\d{4}[\s.-]?\d{4}/.test(text) ||
    digitOnly.length >= 10;

  if (hasWhatsappTerm) {
    return { flagged: true, kind: 'whatsapp' };
  }
  if (hasPhonePattern) {
    return { flagged: true, kind: 'phone' };
  }
  return { flagged: false, kind: null };
}

/**
 * Computes rule-based alerts exclusively for the Founder Panel.
 * Never exposes raw phone numbers in summaries or auto-bans any account.
 */
export function buildFounderRuleAlerts(data: FounderDashboardData | null): FounderRuleAlert[] {
  if (!data) return [];
  const alerts: FounderRuleAlert[] = [];

  const nameMap = new Map<string, string>();
  for (const p of data.profiles) {
    nameMap.set(p.id, p.name);
  }

  // 1) New reports / blocks (with count per target)
  const reportCounts = new Map<string, number>();
  for (const b of data.blocks) {
    const isPrejudice = isPrejudiceReportReason(b.reason);
    const isReport = isPrejudice || Boolean(b.reason && b.reason.toLowerCase().includes('denún'));
    if (isReport) {
      reportCounts.set(b.blockedId, (reportCounts.get(b.blockedId) ?? 0) + 1);
      alerts.push({
        id: `rep_${b.id}`,
        kind: 'report',
        title: isPrejudice
          ? `Preconceito / discriminação · ${nameMap.get(b.blockedId) ?? 'Perfil'}`
          : `Denúncia nova · ${nameMap.get(b.blockedId) ?? 'Perfil'}`,
        detail: b.reason
          ? b.reason.slice(0, 140)
          : isPrejudice
            ? 'Denúncia por preconceito ou discriminação — prioridade alta para revisão.'
            : 'Perfil denunciado por um membro.',
        createdAt: b.createdAt,
      });
    } else {
      reportCounts.set(b.blockedId, (reportCounts.get(b.blockedId) ?? 0) + 1);
    }
  }

  // 2) Chat contact-sharing attempts (flag only — raw phone redacted)
  const contactAlertCounts = new Map<string, number>();
  for (const msg of data.messages) {
    const check = detectContactAttemptInChat(msg.content);
    if (!check.flagged) continue;
    contactAlertCounts.set(msg.senderId, (contactAlertCounts.get(msg.senderId) ?? 0) + 1);
    alerts.push({
      id: `chat_${msg.id}`,
      kind: 'chat_contact',
      title:
        check.kind === 'whatsapp'
          ? `Menção a WhatsApp no chat · ${nameMap.get(msg.senderId) ?? 'Perfil'}`
          : `Possível telefone no chat · ${nameMap.get(msg.senderId) ?? 'Perfil'}`,
      detail: 'Detectado automaticamente por regra simples. Revisar antes de qualquer ação (número oculto).',
      createdAt: msg.createdAt,
    });
  }

  // 3) Suspicious profile heuristics (2+ blocks/reports OR 3+ contact attempts)
  const flaggedProfiles = new Set<string>();
  for (const [profileId, count] of reportCounts.entries()) {
    if (count >= 2 && !flaggedProfiles.has(profileId)) {
      flaggedProfiles.add(profileId);
      alerts.push({
        id: `susp_rep_${profileId}`,
        kind: 'suspicious',
        title: `Perfil suspeito · ${nameMap.get(profileId) ?? 'Perfil'}`,
        detail: `Recebeu ${count} bloqueios/denúncias. Recomenda-se revisão humana (sem banimento automático).`,
        createdAt: new Date().toISOString(),
      });
    }
  }
  for (const [profileId, count] of contactAlertCounts.entries()) {
    if (count >= 3 && !flaggedProfiles.has(profileId)) {
      flaggedProfiles.add(profileId);
      alerts.push({
        id: `susp_chat_${profileId}`,
        kind: 'suspicious',
        title: `Padrão repetido no chat · ${nameMap.get(profileId) ?? 'Perfil'}`,
        detail: `${count} tentativas de compartilhar contato/WhatsApp. Revisar manualmente.`,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return alerts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
}

export function canShowRegionalAlertToday(profileId: string): boolean {
  try {
    const raw = window.localStorage.getItem(`${LAST_REGIONAL_ALERT_KEY}_${profileId}`);
    return raw !== getLocalDateKey();
  } catch {
    return false;
  }
}

export function markRegionalAlertShownToday(profileId: string): void {
  try {
    window.localStorage.setItem(`${LAST_REGIONAL_ALERT_KEY}_${profileId}`, getLocalDateKey());
  } catch {
    // Ignore storage issues
  }
}

export function hasSeenBlueWelcome(profileId: string): boolean {
  try {
    return window.localStorage.getItem(`${WELCOME_BLUE_KEY_PREFIX}${profileId}`) === '1';
  } catch {
    return true;
  }
}

export function markBlueWelcomeSeen(profileId: string): void {
  try {
    window.localStorage.setItem(`${WELCOME_BLUE_KEY_PREFIX}${profileId}`, '1');
  } catch {
    // Ignore storage issues
  }
}

export function loadAgentAuditLog(): AgentAuditEntry[] {
  try {
    const raw = window.localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AgentAuditEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendAgentAuditLog(
  entry: Omit<AgentAuditEntry, 'id' | 'at'>
): AgentAuditEntry[] {
  const current = loadAgentAuditLog();
  const next: AgentAuditEntry[] = [
    {
      id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      at: new Date().toISOString(),
      ...entry,
    },
    ...current,
  ].slice(0, 80);

  try {
    window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}
