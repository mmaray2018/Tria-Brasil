import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  CreditCard,
  Eye,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Monitor,
  Radar,
  RefreshCw,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  fetchFounderDashboardData,
  FOUNDER_EMAIL,
  founderBlockAccount,
  founderDeleteBlock,
  founderDeleteMessage,
  founderDeleteProfile,
  founderDeleteReview,
  founderResolveSecurityEvent,
  founderUnblockAccount,
  founderUpdateOrderStatus,
  founderUpdateProfile,
  grantFounderVipSingleInSupabase,
  grantFounderVipToEarlyUsersInSupabase,
  insertAgentAuditLog,
  upsertFounderBanner,
} from '../lib/supabase';
import {
  buildFounderVipShareMessage,
  FOUNDER_VIP_LIMIT,
  formatFounderVipExpiry,
  getFounderVipPhrase,
  isFounderVipActive,
} from '../lib/founderVip';
import { isPrejudiceReportReason } from '../lib/inclusion';
import { deletePrivateSelfie, getFounderSelfieSignedUrl } from '../lib/storage';
import {
  describeMatchScore,
  getFacialVerificationAudit,
} from '../lib/faceVerify';
import {
  AdminProfileRow,
  FounderDashboardData,
  OrderRecord,
  PlanTier,
  SecurityEventSeverity,
} from '../types';
import {
  buildCustomBannerFromTopic,
  getTodayDateKey,
  loadLocalBanners,
  saveLocalBanners,
} from '../lib/bannerAgent';
import {
  appendAgentAuditLog,
  buildFounderRuleAlerts,
} from '../lib/triaRulesAgent';
const BannerAgentPanel = React.lazy(() =>
  import('./BannerAgentPanel').then((m) => ({ default: m.BannerAgentPanel }))
);
const CampaignKit = React.lazy(() =>
  import('./CampaignKit').then((m) => ({ default: m.CampaignKit }))
);
const TrendRadarPanel = React.lazy(() =>
  import('./TrendRadarPanel').then((m) => ({ default: m.TrendRadarPanel }))
);
import { FounderVipBadge } from './FounderVipBadge';
import { OfficialEmailModal } from './OfficialEmailModal';
import { VerifiedBadge } from './VerifiedBadge';

export type AdminSection =
  | 'overview'
  | 'visits'
  | 'users'
  | 'activity'
  | 'messages'
  | 'moderation'
  | 'orders'
  | 'security'
  | 'campaign'
  | 'banner_agent'
  | 'radar';

interface AdminPanelProps {
  isFounder: boolean;
  onRefreshPublicData?: () => void;
  externalSection?: AdminSection | null;
  onExternalSectionConsumed?: () => void;
}

const APP_PUBLIC_URL = 'https://www.trisalbrasil.com/';
const APP_INVITE_TEXT = `Conheça o Trisal Brasil (18+ · Beta Gratuito): conexões consensuais em todo o Brasil com Selo Azul ao vivo (sem RG/CNH), Modo Discreto e foco em respeito. Acesse direto: ${APP_PUBLIC_URL}`;

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const DIRECTION_LABEL: Record<'left' | 'right' | 'super', string> = {
  left: 'Passou',
  right: 'Curtiu',
  super: 'Prioritária',
};

const PLAN_LABEL: Record<PlanTier, string> = {
  free: 'Essencial',
  plus: 'Trisal Plus',
  black: 'Trisal Black',
};

const SEVERITY_LABEL: Record<SecurityEventSeverity, string> = {
  low: 'Baixo',
  medium: 'Médio',
  high: 'Alto',
  critical: 'Crítico',
};

const DEVICE_LABEL: Record<'mobile' | 'tablet' | 'desktop', string> = {
  mobile: 'Celular',
  tablet: 'Tablet',
  desktop: 'PC',
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isFounder,
  onRefreshPublicData,
  externalSection,
  onExternalSectionConsumed,
}) => {
  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<FounderDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [facialFilter, setFacialFilter] = useState<
    'all' | 'verified_biometric' | 'pending_review' | 'not_verified' | 'badge_without_proof'
  >('all');
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [pendingApprovalWarning, setPendingApprovalWarning] = useState<{
    profileId: string;
    name: string;
    reason: string;
    selfiePath?: string | null;
    source: 'row' | 'modal';
  } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedLinkKey, setCopiedLinkKey] = useState<string | null>(null);
  const [radarSelectedBannerId, setRadarSelectedBannerId] = useState<string | null>(null);
  const [bannerRefreshToken, setBannerRefreshToken] = useState(0);
  const [prejudiceReportsOnly, setPrejudiceReportsOnly] = useState(false);
  const [emailModalTarget, setEmailModalTarget] = useState<{
    profile: AdminProfileRow;
    mode: 'vip_coronation' | 'custom';
  } | null>(null);
  const [mediaPreview, setMediaPreview] = useState<{
    kind: 'selfie' | 'photo';
    profileId: string;
    name: string;
    url: string;
    profileImageUrl?: string | null;
    selfiePath?: string | null;
    selfieStatus?: AdminProfileRow['selfieStatus'];
    faceMatchScore?: number | null;
    faceLivenessOk?: boolean;
    selfieSubmittedAt?: string | null;
    verifiedSelfie?: boolean;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!isFounder) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const res = await fetchFounderDashboardData();
    setLoading(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setData(res.data);
    }
  }, [isFounder]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (externalSection) {
      setSection(externalSection);
      onExternalSectionConsumed?.();
    }
  }, [externalSection, onExternalSectionConsumed]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3000);
  };

  const handleCopyShareText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedLinkKey(key);
    showNotice(`${label} copiado!`);
    window.setTimeout(() => setCopiedLinkKey(null), 2200);
  };

  const handleShareAppLink = async () => {
    const nav = navigator as Navigator & { share?: (data?: ShareData) => boolean | Promise<void> };
    if (typeof nav.share === 'function') {
      try {
        await nav.share({
          title: 'Trisal Brasil (18+ · Beta Gratuito)',
          text: APP_INVITE_TEXT,
          url: APP_PUBLIC_URL,
        });
        showNotice('Link compartilhado!');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    await handleCopyShareText('invite', APP_INVITE_TEXT, 'Convite com link');
  };

  const profileNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of data?.profiles ?? []) {
      map.set(p.id, p.name);
    }
    return map;
  }, [data]);

  const nameFor = (id: string) => profileNameMap.get(id) ?? id.slice(0, 10);

  const ruleAlerts = useMemo(() => buildFounderRuleAlerts(data), [data]);

  const handleCreateBannerFromRadar = useCallback(
    (topic: string) => {
      const todayKey = getTodayDateKey();
      const todayBlueByState: Record<string, number> = {};
      for (const p of data?.profiles ?? []) {
        if (!p.verifiedSelfie) continue;
        const rawDate = p.selfieSubmittedAt || p.createdAt;
        if (!rawDate) continue;
        const d = new Date(rawDate);
        if (Number.isNaN(d.getTime())) continue;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
        if (key !== todayKey) continue;
        const uf = (p.state || 'ND').toUpperCase();
        todayBlueByState[uf] = (todayBlueByState[uf] ?? 0) + 1;
      }

      const fresh = buildCustomBannerFromTopic(topic, todayKey, todayBlueByState);
      const current = loadLocalBanners();
      const next = [fresh, ...current];
      saveLocalBanners(next);
      void upsertFounderBanner(fresh);

      const auditEntry = {
        kind: 'radar' as const,
        action: 'Rascunho enviado pelo Radar',
        details: `Tema "${topic}" enviado para a fila de aprovação do 01.`,
      };
      appendAgentAuditLog(auditEntry);
      void insertAgentAuditLog(auditEntry);

      setRadarSelectedBannerId(fresh.id);
      setBannerRefreshToken((n) => n + 1);
      setSection('banner_agent');
      showNotice(`Tema "${topic}" enviado para a fila do 01!`);
    },
    [data]
  );

  const kpis = useMemo(() => {
    const orders = data?.orders ?? [];
    const confirmedRevenue = orders
      .filter((o) => o.status === 'active')
      .reduce((sum, o) => sum + o.amountBrl, 0);
    const pendingOrders = orders.filter((o) => o.status === 'pending_payment').length;

    const openSecurityAlerts = (data?.securityEvents ?? []).filter((e) => !e.resolved).length;
    const activeBlockedAccounts = (data?.blockedAccounts ?? []).filter((b) => b.active).length;
    const visits = data?.siteVisits ?? [];
    const mobileVisits = visits.filter((v) => v.deviceType === 'mobile').length;
    const mobilePct = visits.length > 0 ? Math.round((mobileVisits / visits.length) * 100) : 0;

    return {
      authCount: data?.authUsers.length ?? 0,
      profilesCount: data?.profiles.length ?? 0,
      swipesCount: data?.swipes.length ?? 0,
      matchesCount: data?.matches.length ?? 0,
      messagesCount: data?.messages.length ?? 0,
      reviewsCount: data?.reviews.length ?? 0,
      blocksCount: data?.blocks.length ?? 0,
      pendingOrders,
      confirmedRevenue,
      openSecurityAlerts,
      activeBlockedAccounts,
      visitsCount: visits.length,
      mobilePct,
    };
  }, [data]);

  const visitStats = useMemo(() => {
    const visits = data?.siteVisits ?? [];
    const total = visits.length;
    const mobile = visits.filter((v) => v.deviceType === 'mobile').length;
    const tablet = visits.filter((v) => v.deviceType === 'tablet').length;
    const desktop = visits.filter((v) => v.deviceType === 'desktop').length;

    const countryMap = new Map<string, number>();
    const regionMap = new Map<string, number>();
    const lastByAuth = new Map<string, (typeof visits)[number]>();
    const lastByProfile = new Map<string, (typeof visits)[number]>();

    for (const v of visits) {
      const cLabel = v.country || 'Não identificado';
      countryMap.set(cLabel, (countryMap.get(cLabel) ?? 0) + 1);

      const rLabel =
        v.region && v.region !== 'Não identificado'
          ? v.countryCode
            ? `${v.region} (${v.countryCode})`
            : v.region
          : v.country || 'Não identificado';
      regionMap.set(rLabel, (regionMap.get(rLabel) ?? 0) + 1);

      if (v.authUserId && !lastByAuth.has(v.authUserId)) {
        lastByAuth.set(v.authUserId, v);
      }
      if (v.profileId && !lastByProfile.has(v.profileId)) {
        lastByProfile.set(v.profileId, v);
      }
    }

    const countries = Array.from(countryMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const regions = Array.from(regionMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      total,
      mobile,
      tablet,
      desktop,
      mobilePct: total > 0 ? Math.round((mobile / total) * 100) : 0,
      tabletPct: total > 0 ? Math.round((tablet / total) * 100) : 0,
      desktopPct: total > 0 ? Math.round((desktop / total) * 100) : 0,
      countries,
      regions,
      lastByAuth,
      lastByProfile,
    };
  }, [data]);

  const profilesByState = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of data?.profiles ?? []) {
      const uf = (p.state || '??').toUpperCase();
      map.set(uf, (map.get(uf) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => b.count - a.count);
  }, [data]);

  const incompleteAuthUsers = useMemo(() => {
    const authUsers = data?.authUsers ?? [];
    const linkedIds = new Set(
      (data?.profiles ?? []).map((p) => p.authUserId).filter(Boolean) as string[]
    );
    return authUsers.filter((u) => !linkedIds.has(u.id));
  }, [data]);

  const recentFeed = useMemo(() => {
    if (!data) return [];
    const events: { id: string; kind: string; text: string; createdAt: string }[] = [];

    for (const p of data.profiles.slice(0, 15)) {
      events.push({
        id: `p_${p.id}`,
        kind: 'Cadastro',
        text: `${p.name} (${p.type}, ${p.city}/${p.state})`,
        createdAt: p.createdAt,
      });
    }
    for (const s of data.swipes.slice(0, 20)) {
      events.push({
        id: `s_${s.id}`,
        kind: DIRECTION_LABEL[s.direction],
        text: `${nameFor(s.swiperId)} → ${nameFor(s.targetId)}`,
        createdAt: s.createdAt,
      });
    }
    for (const m of data.matches.slice(0, 15)) {
      events.push({
        id: `m_${m.id}`,
        kind: 'Match',
        text: `${nameFor(m.userA)} + ${nameFor(m.userB)}`,
        createdAt: m.createdAt,
      });
    }
    for (const msg of data.messages.slice(0, 15)) {
      events.push({
        id: `msg_${msg.id}`,
        kind: 'Mensagem',
        text: `${nameFor(msg.senderId)}: "${msg.content.slice(0, 72)}"`,
        createdAt: msg.createdAt,
      });
    }
    for (const r of data.reviews.slice(0, 10)) {
      events.push({
        id: `r_${r.id}`,
        kind: 'Avaliação',
        text: `${r.authorName} avaliou ${nameFor(r.targetProfileId)}`,
        createdAt: r.createdAt,
      });
    }
    for (const b of data.blocks.slice(0, 10)) {
      events.push({
        id: `b_${b.id}`,
        kind: 'Bloqueio',
        text: `${nameFor(b.blockerId)} bloqueou ${nameFor(b.blockedId)}`,
        createdAt: b.createdAt,
      });
    }
    for (const o of data.orders.slice(0, 10)) {
      events.push({
        id: `o_${o.id}`,
        kind: 'Pedido',
        text: `${nameFor(o.profileId)} · ${o.label} (${formatBRL(o.amountBrl)})`,
        createdAt: o.createdAt,
      });
    }

    return events
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 30);
  }, [data, profileNameMap]);

  const query = searchQuery.trim().toLowerCase();

  const facialCounts = useMemo(() => {
    const list = data?.profiles ?? [];
    const counts = {
      all: list.length,
      verified_biometric: 0,
      pending_review: 0,
      not_verified: 0,
      badge_without_proof: 0,
    };
    for (const p of list) {
      const audit = getFacialVerificationAudit(p);
      if (audit.kind === 'verified_biometric') counts.verified_biometric += 1;
      else if (audit.kind === 'pending_review') counts.pending_review += 1;
      else if (audit.kind === 'badge_without_proof') counts.badge_without_proof += 1;
      else counts.not_verified += 1;
    }
    return counts;
  }, [data]);

  const filteredProfiles = useMemo(() => {
    const list = data?.profiles ?? [];
    return list.filter((p) => {
      if (facialFilter !== 'all') {
        const audit = getFacialVerificationAudit(p);
        if (facialFilter === 'not_verified') {
          if (audit.kind !== 'not_verified' && audit.kind !== 'rejected') return false;
        } else if (audit.kind !== facialFilter) {
          return false;
        }
      }
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        (p.email ?? '').toLowerCase().includes(query) ||
        p.city.toLowerCase().includes(query) ||
        p.state.toLowerCase().includes(query) ||
        p.type.toLowerCase().includes(query)
      );
    });
  }, [data, query, facialFilter]);

  const filteredMessages = useMemo(() => {
    const list = data?.messages ?? [];
    if (!query) return list;
    return list.filter(
      (m) =>
        m.content.toLowerCase().includes(query) ||
        nameFor(m.senderId).toLowerCase().includes(query) ||
        m.matchId.toLowerCase().includes(query)
    );
  }, [data, query, profileNameMap]);

  const handleToggleSelfie = async (
    profileId: string,
    current: boolean,
    selfiePathToDelete?: string | null
  ) => {
    setBusyKey(`selfie_${profileId}`);
    const nextApproved = !current;
    const { error } = await founderUpdateProfile(profileId, {
      verified_selfie: nextApproved,
      selfie_status: nextApproved ? 'approved' : 'rejected',
      ...(nextApproved ? { selfie_path: null } : {}),
    });
    if (!error && nextApproved && selfiePathToDelete) {
      await deletePrivateSelfie(selfiePathToDelete);
    }
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    setMediaPreview(null);
    showNotice(
      nextApproved
        ? 'Selo azul ativado e selfie privada removida para sigilo.'
        : 'Verificação de selfie removida.'
    );
    await loadDashboard();
    onRefreshPublicData?.();
  };

  const handleViewSelfie = async (profile: AdminProfileRow) => {
    if (!profile.selfiePath) return;
    setBusyKey(`view_selfie_${profile.id}`);
    const { url, error } = await getFounderSelfieSignedUrl(profile.selfiePath);
    setBusyKey(null);
    if (error || !url) {
      setErrorMsg(error || 'Não foi possível carregar a selfie.');
      return;
    }
    setMediaPreview({
      kind: 'selfie',
      profileId: profile.id,
      name: profile.name,
      url,
      profileImageUrl: profile.imageUrl,
      selfiePath: profile.selfiePath,
      selfieStatus: profile.selfieStatus,
      faceMatchScore: profile.faceMatchScore,
      faceLivenessOk: profile.faceLivenessOk,
      selfieSubmittedAt: profile.selfieSubmittedAt,
      verifiedSelfie: profile.verifiedSelfie,
    });
  };

  const requestApproveSelfie = (
    profile: Pick<
      AdminProfileRow,
      | 'id'
      | 'name'
      | 'verifiedSelfie'
      | 'selfieStatus'
      | 'selfiePath'
      | 'faceMatchScore'
      | 'faceLivenessOk'
      | 'selfieSubmittedAt'
    >,
    source: 'row' | 'modal'
  ) => {
    const audit = getFacialVerificationAudit(profile);
    if (audit.needsApprovalWarning && audit.warningReason) {
      setPendingApprovalWarning({
        profileId: profile.id,
        name: profile.name,
        reason: audit.warningReason,
        selfiePath: profile.selfiePath,
        source,
      });
      return;
    }
    void handleToggleSelfie(profile.id, false, profile.selfiePath);
  };

  const handleChangePlan = async (profileId: string, planTier: PlanTier) => {
    setBusyKey(`plan_${profileId}`);
    const { error } = await founderUpdateProfile(profileId, { plan_tier: planTier });
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice(`Plano alterado para ${PLAN_LABEL[planTier]}.`);
    await loadDashboard();
  };

  const handleDeleteProfile = async (profileId: string) => {
    setBusyKey(`del_p_${profileId}`);
    const { error } = await founderDeleteProfile(profileId);
    setBusyKey(null);
    setConfirmKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice('Perfil removido do banco.');
    await loadDashboard();
    onRefreshPublicData?.();
  };

  const handleDeleteMessage = async (messageId: string) => {
    setBusyKey(`del_m_${messageId}`);
    const { error } = await founderDeleteMessage(messageId);
    setBusyKey(null);
    setConfirmKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice('Mensagem apagada.');
    await loadDashboard();
  };

  const handleDeleteReview = async (reviewId: string) => {
    setBusyKey(`del_r_${reviewId}`);
    const { error } = await founderDeleteReview(reviewId);
    setBusyKey(null);
    setConfirmKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice('Avaliação removida.');
    await loadDashboard();
    onRefreshPublicData?.();
  };

  const handleDeleteBlock = async (blockId: string) => {
    setBusyKey(`del_b_${blockId}`);
    const { error } = await founderDeleteBlock(blockId);
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice('Bloqueio removido.');
    await loadDashboard();
  };

  const handleOrderStatus = async (
    order: OrderRecord,
    nextStatus: 'active' | 'cancelled'
  ) => {
    setBusyKey(`ord_${order.id}`);
    const prof = data?.profiles.find((p) => p.id === order.profileId);
    const { error } = await founderUpdateOrderStatus(order, nextStatus, prof);
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice(
      nextStatus === 'active'
        ? 'Pagamento confirmado e benefício ativado.'
        : 'Pedido cancelado.'
    );
    await loadDashboard();
  };

  const handleResolveEvent = async (eventId: string) => {
    setBusyKey(`res_${eventId}`);
    const { error } = await founderResolveSecurityEvent(eventId);
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice('Alerta marcado como resolvido.');
    await loadDashboard();
  };

  const handleManualBlockAccount = async (profile: AdminProfileRow) => {
    setBusyKey(`blk_${profile.id}`);
    const { error } = await founderBlockAccount(profile);
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice(`Conta de ${profile.name} bloqueada.`);
    await loadDashboard();
  };

  const handleUnblockAccount = async (blockedId: string) => {
    setBusyKey(`unblk_${blockedId}`);
    const { error } = await founderUnblockAccount(blockedId);
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice('Conta desbloqueada.');
    await loadDashboard();
  };

  const founderVipStats = useMemo(() => {
    const profiles = data?.profiles ?? [];
    const activeVips = profiles.filter((p) => isFounderVipActive(p));
    const eligibleNotVip = profiles.filter(
      (p) =>
        p.role !== 'founder' &&
        (p.email ?? '').toLowerCase() !== FOUNDER_EMAIL.toLowerCase() &&
        !isFounderVipActive(p)
    );
    const quotas = [
      {
        key: 'couples',
        label: 'Casais (H+M, M+M, H+H)',
        target: 45,
        used: activeVips.filter(
          (p) => p.type === 'Casal H+M' || p.type === 'Casal M+M' || p.type === 'Casal H+H'
        ).length,
      },
      {
        key: 'women',
        label: 'Mulheres Single',
        target: 25,
        used: activeVips.filter((p) => p.type === 'Mulher Single').length,
      },
      {
        key: 'trisais',
        label: 'Trisais',
        target: 15,
        used: activeVips.filter((p) => p.type === 'Trisal').length,
      },
      {
        key: 'nb',
        label: 'Não-Binárias',
        target: 8,
        used: activeVips.filter((p) => p.type === 'Pessoa Não-Binária').length,
      },
      {
        key: 'men',
        label: 'Homens Single',
        target: 7,
        used: activeVips.filter((p) => p.type === 'Homem Single').length,
      },
    ];
    return {
      used: activeVips.length,
      remaining: Math.max(0, FOUNDER_VIP_LIMIT - activeVips.length),
      eligibleCount: eligibleNotVip.length,
      quotas,
    };
  }, [data]);

  const handleGrantFounderVipBatch = async () => {
    setBusyKey('vip_batch');
    setErrorMsg(null);
    const { granted, error } = await grantFounderVipToEarlyUsersInSupabase();
    setBusyKey(null);
    if (error) {
      setErrorMsg(error);
      return;
    }
    showNotice(
      granted > 0
        ? `${granted} ${granted === 1 ? 'pessoa coroada' : 'pessoas coroadas'} com Passaporte VIP Fundador (1 ano)!`
        : 'Todos os cadastrados elegíveis já possuem VIP Fundador (ou limite de 100 atingido).'
    );
    await loadDashboard();
    onRefreshPublicData?.();
  };

  const handleGrantFounderVipSingle = async (profile: AdminProfileRow) => {
    setBusyKey(`vip_${profile.id}`);
    setErrorMsg(null);
    const res = await grantFounderVipSingleInSupabase(profile.id);
    setBusyKey(null);
    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    showNotice(
      res.alreadyVip
        ? `${profile.name} já possui o Passaporte VIP Fundador #${res.vipNumber ?? ''}.`
        : `${profile.name} coroado(a) com VIP Fundador #${res.vipNumber ?? ''} (1 ano grátis)!`
    );
    await loadDashboard();
    onRefreshPublicData?.();
  };

  const handleCopyVipMessage = async (profile: AdminProfileRow) => {
    const msg = buildFounderVipShareMessage({
      name: profile.name,
      vipNumber: profile.founderVipNumber,
      phrase: profile.founderVipPhrase || getFounderVipPhrase(profile.founderVipNumber),
      expiresAt: profile.founderVipExpiresAt,
    });
    await handleCopyShareText(`vip_msg_${profile.id}`, msg, `Mensagem VIP de ${profile.name}`);
  };

  if (!isFounder) {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#12141A] border border-white/10 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6 text-[#FF453A]" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">Acesso restrito</h1>
        <p className="text-sm text-zinc-400">
          Este painel é exclusivo do Criador e Fundador do Trisal Brasil e exige login
          autenticado com a conta Google autorizada.
        </p>
      </section>
    );
  }

  const tabs: { id: AdminSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Visão Geral', icon: <Activity className="w-4 h-4" /> },
    { id: 'visits', label: `Visitas & Origem (${kpis.visitsCount})`, icon: <Globe className="w-4 h-4" /> },
    { id: 'users', label: `Cadastros (${kpis.profilesCount})`, icon: <Users className="w-4 h-4" /> },
    { id: 'activity', label: 'Swipes & Matches', icon: <Crown className="w-4 h-4" /> },
    { id: 'messages', label: `Mensagens (${kpis.messagesCount})`, icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'moderation', label: `Avaliações & Denúncias`, icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'orders', label: `Pedidos & Pix (${kpis.pendingOrders})`, icon: <CreditCard className="w-4 h-4" /> },
    {
      id: 'security',
      label: `Segurança (${kpis.openSecurityAlerts})`,
      icon: <Lock className="w-4 h-4" />,
    },
    {
      id: 'campaign',
      label: 'Divulgação',
      icon: <Megaphone className="w-4 h-4" />,
    },
    {
      id: 'banner_agent',
      label: '01 · Banners para aprovar',
      icon: <ImageIcon className="w-4 h-4" />,
    },
    {
      id: 'radar',
      label: 'Radar de Tendências',
      icon: <Radar className="w-4 h-4" />,
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#FF453A]">
            Criador e Fundador · {FOUNDER_EMAIL}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Painel de Controle Total
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Visão completa de cadastros, ações, conversas, avaliações, denúncias e pedidos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#161922] hover:bg-[#1F2330] border border-white/10 text-zinc-100 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 text-[#FF453A]" />
          )}
          <span>Atualizar agora</span>
        </button>
      </div>

      {/* Founder Quick Share App Link Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Link2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <span>Compartilhar link do app</span>
          </div>
          <p className="font-mono-num text-xs text-zinc-300 truncate">{APP_PUBLIC_URL}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyShareText('main', APP_PUBLIC_URL, 'Link do app')}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#181B23] hover:bg-[#232836] border border-white/10 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {copiedLinkKey === 'main' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
            )}
            <span>{copiedLinkKey === 'main' ? 'Copiado' : 'Copiar link'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyShareText('invite', APP_INVITE_TEXT, 'Convite pronto')}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#181B23] hover:bg-[#232836] border border-white/10 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {copiedLinkKey === 'invite' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>{copiedLinkKey === 'invite' ? 'Copiado' : 'Copiar convite'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShareAppLink()}
            className="min-h-[38px] px-4 py-2 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Compartilhar</span>
          </button>
        </div>
      </div>

      {/* Notices */}
      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FF453A]/10 border border-[#FF453A]/35 text-xs text-[#FF8A84]"
        >
          {errorMsg}
        </div>
      )}

      {data && (!data.authRpcAvailable || !data.ordersAvailable) && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200 leading-relaxed space-y-1">
          <p>
            Falta concluir uma etapa no SQL Editor do Supabase (execute a{' '}
            <strong>Aba 7 atualizada</strong>):
          </p>
          {!data.authRpcAvailable && (
            <p className="text-amber-100">
              · Contas Auth: {data.authRpcError || 'função founder_list_auth_users ainda não encontrada.'}
            </p>
          )}
          {!data.ordersAvailable && (
            <p className="text-amber-100">
              · Pedidos Pix: {data.ordersError || 'tabelas subscriptions / boost_orders ainda não encontradas.'}
            </p>
          )}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id);
                setConfirmKey(null);
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FF453A] border-[#FF453A] text-white'
                  : 'bg-[#12141A] border-white/[0.08] text-zinc-300 hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Loading skeleton */}
      {loading && !data ? (
        <div className="p-12 rounded-2xl bg-[#12141A] border border-white/[0.08] flex items-center justify-center gap-3 text-sm text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-[#FF453A]" />
          <span>Carregando dados do Supabase...</span>
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[
                  { label: 'Visitas no site', value: kpis.visitsCount },
                  { label: 'Acessos pelo celular', value: `${kpis.mobilePct}%` },
                  { label: 'Perfis ativos', value: kpis.profilesCount },
                  { label: 'Contas Google/SMS', value: kpis.authCount },
                  { label: 'Swipes totais', value: kpis.swipesCount },
                  { label: 'Matches formados', value: kpis.matchesCount },
                  { label: 'Mensagens', value: kpis.messagesCount },
                  { label: 'Receita confirmada', value: formatBRL(kpis.confirmedRevenue) },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-4 rounded-2xl bg-[#12141A] border border-white/[0.08]"
                  >
                    <p className="text-[11px] text-zinc-400">{item.label}</p>
                    <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-1">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                <div className="px-5 py-4 border-b border-white/[0.07]">
                  <h2 className="font-display text-base font-bold text-white">
                    Linha do tempo recente (tudo que aconteceu no app)
                  </h2>
                </div>
                {recentFeed.length === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">
                    Nenhuma atividade registrada no banco ainda.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {recentFeed.map((ev) => (
                      <div
                        key={ev.id}
                        className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#FF453A] mr-2">
                            {ev.kind}
                          </span>
                          <span className="text-zinc-200 break-words">{ev.text}</span>
                        </div>
                        <span className="font-mono-num text-[11px] text-zinc-500 shrink-0">
                          {formatDateTime(ev.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VISITS & ORIGIN */}
          {section === 'visits' && (
            <div className="space-y-6">
              {data && !data.visitsAvailable && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200 leading-relaxed">
                  Execute a <strong>Aba 10 (supabase/10_visitas_e_origem.sql)</strong> no SQL Editor
                  do Supabase para ativar o registro real de país, estado, cidade e dispositivo
                  (Celular ou PC).
                  {data.visitsError ? ` Detalhe: ${data.visitsError}` : ''}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[
                  { label: 'Visitas registradas', value: visitStats.total },
                  { label: 'Celular', value: `${visitStats.mobilePct}% (${visitStats.mobile})` },
                  { label: 'PC / Notebook', value: `${visitStats.desktopPct}% (${visitStats.desktop})` },
                  { label: 'Países diferentes', value: visitStats.countries.length },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-4 rounded-2xl bg-[#12141A] border border-white/[0.08]"
                  >
                    <p className="text-[11px] text-zinc-400">{stat.label}</p>
                    <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-1">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Device breakdown bar */}
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-5 space-y-4">
                <h2 className="font-display text-sm font-bold text-white">
                  Acesso por dispositivo (Celular vs PC)
                </h2>
                <div className="h-3 rounded-full overflow-hidden bg-[#090A0D] flex">
                  {visitStats.mobile > 0 && (
                    <div
                      className="bg-[#FF453A] h-full transition-all"
                      style={{ width: `${visitStats.mobilePct}%` }}
                    />
                  )}
                  {visitStats.tablet > 0 && (
                    <div
                      className="bg-amber-400 h-full transition-all"
                      style={{ width: `${visitStats.tabletPct}%` }}
                    />
                  )}
                  {visitStats.desktop > 0 && (
                    <div
                      className="bg-emerald-400 h-full transition-all"
                      style={{ width: `${visitStats.desktopPct}%` }}
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-300">
                  <span className="inline-flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#FF453A]" />
                    Celular: <strong className="font-mono-num text-white">{visitStats.mobile}</strong> ({visitStats.mobilePct}%)
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Monitor className="w-4 h-4 text-emerald-400" />
                    PC: <strong className="font-mono-num text-white">{visitStats.desktop}</strong> ({visitStats.desktopPct}%)
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Tablet className="w-4 h-4 text-amber-400" />
                    Tablet: <strong className="font-mono-num text-white">{visitStats.tablet}</strong> ({visitStats.tabletPct}%)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Countries ranking */}
                <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-5 space-y-3.5">
                  <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#FF453A]" />
                    <span>De quais países estão visitando</span>
                  </h2>
                  {visitStats.countries.length === 0 ? (
                    <p className="text-xs text-zinc-400">Nenhuma visita registrada ainda.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {visitStats.countries.map((item) => {
                        const pct =
                          visitStats.total > 0
                            ? Math.round((item.count / visitStats.total) * 100)
                            : 0;
                        return (
                          <div key={item.label} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-zinc-200 font-medium">{item.label}</span>
                              <span className="font-mono-num text-zinc-400">
                                {item.count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#090A0D] overflow-hidden">
                              <div
                                className="h-full bg-[#FF453A] rounded-full"
                                style={{ width: `${Math.max(pct, 4)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Regions/States ranking */}
                <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-5 space-y-3.5">
                  <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-400" />
                    <span>De quais estados / regiões estão visitando</span>
                  </h2>
                  {visitStats.regions.length === 0 ? (
                    <p className="text-xs text-zinc-400">Nenhuma visita registrada ainda.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {visitStats.regions.map((item) => {
                        const pct =
                          visitStats.total > 0
                            ? Math.round((item.count / visitStats.total) * 100)
                            : 0;
                        return (
                          <div key={item.label} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-zinc-200 font-medium">{item.label}</span>
                              <span className="font-mono-num text-zinc-400">
                                {item.count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#090A0D] overflow-hidden">
                              <div
                                className="h-full bg-emerald-400 rounded-full"
                                style={{ width: `${Math.max(pct, 4)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Latest visits log */}
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/[0.07]">
                  <h2 className="font-display text-sm font-bold text-white">
                    Últimas visitas ao site ({data?.siteVisits.length ?? 0})
                  </h2>
                </div>
                {(data?.siteVisits.length ?? 0) === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">
                    Assim que pessoas acessarem o site após ativar a Aba 10, cada visita aparecerá
                    aqui (sem armazenar IP bruto).
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.06] max-h-[520px] overflow-y-auto">
                    {data?.siteVisits.map((v) => (
                      <div
                        key={v.id}
                        className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-white font-semibold flex flex-wrap items-center gap-2">
                            <span>
                              {v.city !== 'Não identificado' ? `${v.city}, ` : ''}
                              {v.region !== 'Não identificado' ? `${v.region} · ` : ''}
                              {v.country}
                            </span>
                            <span className="text-zinc-500">·</span>
                            <span
                              className={
                                v.deviceType === 'mobile'
                                  ? 'text-[#FF6961]'
                                  : v.deviceType === 'tablet'
                                    ? 'text-amber-300'
                                    : 'text-emerald-400'
                              }
                            >
                              {DEVICE_LABEL[v.deviceType]}
                            </span>
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            {v.os} · {v.browser}
                            {v.referrer ? ` · Veio de: ${v.referrer}` : ''}
                            {v.profileId ? ` · Conta: ${nameFor(v.profileId)}` : ''}
                            {v.isSignup ? ' · Fez cadastro' : ''}
                          </p>
                        </div>
                        <span className="font-mono-num text-[11px] text-zinc-500 shrink-0">
                          {formatDateTime(v.lastSeenAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* USERS / SIGNUPS */}
          {section === 'users' && (
            <div className="space-y-6">
              {/* Passaporte VIP Fundador (Primeiros 100) */}
              <div className="rounded-2xl bg-gradient-to-br from-amber-500/15 via-[#12141A] to-yellow-500/10 border border-amber-400/35 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="font-display text-base font-extrabold text-amber-200 flex items-center gap-2">
                      <Crown className="w-5 h-5 text-amber-300 fill-amber-300/25" />
                      <span>Passaporte VIP Fundador · {founderVipStats.used}/{FOUNDER_VIP_LIMIT} vagas</span>
                    </h2>
                    <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl">
                      Coroa automaticamente todos os usuários cadastrados (exceto você, fundador) com
                      <strong className="text-amber-200"> 1 ano grátis</strong>, selo dourado no app,
                      modal especial na próxima entrada e <strong className="text-amber-200">uma frase única</strong> para cada pessoa.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === 'vip_batch' || founderVipStats.remaining === 0}
                    onClick={() => void handleGrantFounderVipBatch()}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 disabled:opacity-50 text-[#0B0C10] font-display text-xs font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer hover:brightness-105 transition"
                  >
                    {busyKey === 'vip_batch' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Crown className="w-4 h-4" />
                    )}
                    <span>
                      {founderVipStats.remaining === 0
                        ? '100 vagas preenchidas'
                        : founderVipStats.eligibleCount > 0
                          ? `Coroar todos (${founderVipStats.eligibleCount} disponíveis)`
                          : 'Coroar novos cadastrados (até 100)'}
                    </span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 rounded-full bg-black/40 border border-white/[0.06] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((founderVipStats.used / FOUNDER_VIP_LIMIT) * 100))}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Para equilibrar os 100 por tipo (priorizando casais e mulheres), use o botão{' '}
                    <strong className="text-zinc-200">Coroar VIP</strong> em cada perfil. O{' '}
                    <strong className="text-amber-200">Ícone Camuflado</strong> já está liberado só
                    para Fundador, VIP 100 e planos pagos futuros.
                  </p>
                </div>

                {/* Curated VIP 100 distribution */}
                <div className="pt-2 border-t border-amber-400/20 space-y-2">
                  <p className="text-[11px] font-bold text-amber-200">
                    Distribuição sugerida das 100 vagas (equilíbrio de comunidade)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {founderVipStats.quotas.map((q) => {
                      const pct = Math.min(100, Math.round((q.used / q.target) * 100));
                      const over = q.used > q.target;
                      return (
                        <div
                          key={q.key}
                          className="rounded-xl bg-black/35 border border-white/[0.08] px-3 py-2 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-zinc-200 truncate">{q.label}</span>
                            <span
                              className={`font-mono-num font-bold shrink-0 ${
                                over ? 'text-amber-300' : 'text-white'
                              }`}
                            >
                              {q.used}/{q.target}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                over ? 'bg-amber-400' : 'bg-emerald-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Profiles grouped by State (UF) */}
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-white flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#FF453A]" />
                    <span>Cadastros por estado (UF)</span>
                  </h2>
                  <span className="text-[11px] text-zinc-400">
                    {kpis.profilesCount} perfis completos · {incompleteAuthUsers.length} só login
                    Google/SMS
                  </span>
                </div>
                {profilesByState.length === 0 ? (
                  <p className="text-xs text-zinc-400">Nenhum perfil cadastrado ainda.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {profilesByState.map((item) => {
                      const pct =
                        kpis.profilesCount > 0
                          ? Math.round((item.count / kpis.profilesCount) * 100)
                          : 0;
                      return (
                        <div
                          key={item.state}
                          className="p-3 rounded-xl bg-[#090A0D] border border-white/[0.07] space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-bold text-white">{item.state}</span>
                            <span className="font-mono-num text-zinc-300">
                              {item.count} {item.count === 1 ? 'conta' : 'contas'} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className="h-full bg-[#FF453A] rounded-full"
                              style={{ width: `${Math.max(pct, 6)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nome, e-mail, estado (SP, RJ...) ou cidade..."
                  className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-[#12141A] border border-white/10 focus:border-[#FF453A] text-white text-xs sm:text-sm focus:outline-none"
                />
              </div>

              {/* Logins without completed profile yet */}
              {incompleteAuthUsers.length > 0 && (
                <div className="rounded-2xl bg-[#12141A] border border-amber-400/20 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/[0.07]">
                    <h2 className="font-display text-sm font-bold text-amber-200">
                      Entraram pelo Google/SMS mas ainda não finalizaram o perfil (
                      {incompleteAuthUsers.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {incompleteAuthUsers.map((u) => {
                      const visit = visitStats.lastByAuth.get(u.id);
                      return (
                        <div
                          key={u.id}
                          className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-semibold text-white break-all">
                              {u.email || u.phone || u.id}
                            </p>
                            <p className="text-[11px] text-zinc-400">
                              Login: {u.provider} · Entrou em: {formatDateTime(u.createdAt)} ·
                              Último acesso: {formatDateTime(u.lastSignInAt)}
                              {visit
                                ? ` · ${DEVICE_LABEL[visit.deviceType]} (${visit.city !== 'Não identificado' ? `${visit.city}, ` : ''}${visit.region !== 'Não identificado' ? `${visit.region}, ` : ''}${visit.country})`
                                : ''}
                            </p>
                          </div>
                          <span className="text-[11px] font-medium text-amber-300">
                            Perfil pendente
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Facial verification guide & filter chips */}
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-bold text-white">
                      Guia de Verificação Facial (Selo Azul)
                    </h2>
                    <p className="text-[11px] text-zinc-400">
                      Confira sempre o selo abaixo antes de confiar ou liberar o Selo Azul. Aprovar conta sem prova facial dispara um aviso de segurança.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 px-3 py-2 text-emerald-200">
                    <p className="font-bold">Verde · Facial OK</p>
                    <p className="text-emerald-200/80">Passou pela câmera + prova de vida + nota de compatibilidade.</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 px-3 py-2 text-amber-200">
                    <p className="font-bold">Âmbar · Atenção</p>
                    <p className="text-amber-200/80">Selfie pendente OU Selo Azul ativo sem prova facial completa.</p>
                  </div>
                  <div className="rounded-xl bg-red-500/10 border border-red-400/25 px-3 py-2 text-red-200">
                    <p className="font-bold">Vermelho · Recusada</p>
                    <p className="text-red-200/80">Selfie recusada na revisão. Não liberar sem nova verificação.</p>
                  </div>
                  <div className="rounded-xl bg-zinc-800/70 border border-white/10 px-3 py-2 text-zinc-300">
                    <p className="font-bold">Cinza · Não verificada</p>
                    <p className="text-zinc-400">Ainda não passou pelo reconhecimento facial ao vivo.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(
                    [
                      ['all', `Todos (${facialCounts.all})`],
                      ['verified_biometric', `Facial OK (${facialCounts.verified_biometric})`],
                      ['pending_review', `Pendentes (${facialCounts.pending_review})`],
                      ['badge_without_proof', `Selo SEM prova (${facialCounts.badge_without_proof})`],
                      ['not_verified', `Sem verificação (${facialCounts.not_verified})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFacialFilter(key)}
                      className={`min-h-[32px] px-3 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                        facialFilter === key
                          ? key === 'badge_without_proof'
                            ? 'bg-amber-400 text-[#090A0D] border-amber-300'
                            : 'bg-white text-[#090A0D] border-white'
                          : 'bg-[#090A0D] text-zinc-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Profiles management */}
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/[0.07]">
                  <h2 className="font-display text-sm font-bold text-white">
                    Contas com perfil completo ({filteredProfiles.length})
                  </h2>
                </div>
                {filteredProfiles.length === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">Nenhum perfil encontrado.</p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {filteredProfiles.map((p) => {
                      const visit =
                        visitStats.lastByProfile.get(p.id) ||
                        (p.authUserId ? visitStats.lastByAuth.get(p.authUserId) : undefined);
                      const facialAudit = getFacialVerificationAudit(p);
                      const facialBadgeClass =
                        facialAudit.tone === 'emerald'
                          ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                          : facialAudit.tone === 'amber'
                            ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                            : facialAudit.tone === 'red'
                              ? 'bg-red-500/15 border-red-400/35 text-red-200'
                              : 'bg-zinc-800/80 border-white/10 text-zinc-300';
                      const isRowApprovalWarnOpen =
                        pendingApprovalWarning?.source === 'row' &&
                        pendingApprovalWarning.profileId === p.id;
                      return (
                      <div
                        key={p.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          {p.imageUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setMediaPreview({
                                  kind: 'photo',
                                  profileId: p.id,
                                  name: p.name,
                                  url: p.imageUrl!,
                                })
                              }
                              title="Clique para ampliar a foto de perfil"
                              className="w-12 h-12 rounded-xl overflow-hidden bg-[#090A0D] border border-white/10 hover:border-[#FF453A] shrink-0 cursor-pointer transition-colors"
                            >
                              <img
                                src={p.imageUrl}
                                alt={`Foto de ${p.name}`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ) : (
                            <div
                              title="Sem foto de perfil enviada"
                              className="w-12 h-12 rounded-xl bg-[#090A0D] border border-white/[0.08] shrink-0 flex items-center justify-center text-zinc-600"
                            >
                              <Camera className="w-4 h-4" />
                            </div>
                          )}

                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-display font-bold text-white">{p.name}</span>
                              {p.verifiedSelfie && <VerifiedBadge label="" size="sm" />}
                              <FounderVipBadge record={p} size="sm" showNumber />
                              <span className="text-zinc-500">·</span>
                              <span className="font-semibold text-emerald-400 text-xs">
                                {p.state} · {p.city} (DDD {p.ddd})
                              </span>
                              <span className="text-zinc-500">·</span>
                              <span className="font-mono-num text-xs text-zinc-300">{p.ages}</span>
                              <span className="text-zinc-500">·</span>
                              <span className="text-xs text-zinc-400">{p.type}</span>
                              {p.role === 'founder' && (
                                <>
                                  <span className="text-zinc-500">·</span>
                                  <span className="text-xs font-semibold text-[#FF453A]">
                                    Fundador
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-xs text-zinc-300 break-all">
                              {p.email ? `E-mail: ${p.email}` : 'Sem e-mail vinculado'}
                              {visit
                                ? ` · Dispositivo: ${DEVICE_LABEL[visit.deviceType]} (${visit.os}/${visit.browser}) · Origem: ${visit.city !== 'Não identificado' ? `${visit.city}, ` : ''}${visit.region !== 'Não identificado' ? `${visit.region}, ` : ''}${visit.country}`
                                : ''}
                            </p>
                            <p className="text-[11px] text-zinc-400">
                              {p.imageUrl ? 'Foto de perfil enviada' : 'Sem foto de perfil'}
                              {' · '}
                              {p.discreetMode ? 'Modo Discreto' : 'Foto aberta'}
                              {p.verifiedPhone ? ' · +55 OK' : ''}
                              {' · '}
                              {p.verifiedSelfie || p.selfieStatus === 'approved' ? (
                                <span className="text-[#38BDF8] font-semibold">
                                  Selo azul ativo {!p.selfiePath ? '(selfie apagada)' : ''}
                                </span>
                              ) : p.selfiePath && p.selfieStatus === 'pending' ? (
                                <span className="text-amber-300 font-medium">
                                  Selfie enviada (aguardando revisão)
                                </span>
                              ) : p.selfieStatus === 'rejected' ? (
                                <span className="text-[#FF8A84] font-medium">Selfie recusada</span>
                              ) : (
                                <span>Sem selfie enviada</span>
                              )}
                              {typeof p.faceMatchScore === 'number' && (
                                <>
                                  {' · '}
                                  <span
                                    className={`font-mono-num font-semibold ${
                                      p.faceMatchScore >= 75
                                        ? 'text-emerald-400'
                                        : p.faceMatchScore >= 55
                                          ? 'text-amber-300'
                                          : 'text-[#FF8A84]'
                                    }`}
                                  >
                                    Compatibilidade: {p.faceMatchScore}%
                                  </span>
                                </>
                              )}
                              {p.faceLivenessOk && (
                                <>
                                  {' · '}
                                  <span className="text-emerald-400 font-medium">Prova de vida OK</span>
                                </>
                              )}
                              {' · Cadastro: '}
                              {formatDateTime(p.createdAt)}
                              {p.lastLogoutAt ? ` · Última saída: ${formatDateTime(p.lastLogoutAt)}` : ''}
                            </p>
                            <div
                              className={`inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border px-2.5 py-1.5 text-[11px] max-w-2xl ${facialBadgeClass}`}
                            >
                              <span className="font-bold inline-flex items-center gap-1">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                {facialAudit.shortLabel}
                              </span>
                              <span className="opacity-85">· {facialAudit.detail}</span>
                              {p.selfieSubmittedAt && (
                                <span className="opacity-75 font-mono-num">
                                  · Data: {formatDateTime(p.selfieSubmittedAt)}
                                </span>
                              )}
                            </div>
                            {isFounderVipActive(p) && (
                              <p className="text-[11px] text-amber-200/95 bg-amber-500/10 border border-amber-400/25 rounded-lg px-2.5 py-1.5 leading-snug max-w-xl">
                                <span className="font-bold text-amber-300">
                                  VIP #{p.founderVipNumber ?? '—'} (até{' '}
                                  {formatFounderVipExpiry(p.founderVipExpiresAt)}):
                                </span>{' '}
                                “{p.founderVipPhrase || getFounderVipPhrase(p.founderVipNumber)}”
                                {p.founderVipSeenAt ? ' · Já viu a coroação no app' : ' · Verá na próxima entrada'}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {p.role !== 'founder' &&
                            (p.email ?? '').toLowerCase() !== FOUNDER_EMAIL.toLowerCase() &&
                            (isFounderVipActive(p) ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyVipMessage(p)}
                                  className="min-h-[38px] px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  {copiedLinkKey === `vip_msg_${p.id}` ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>
                                    {copiedLinkKey === `vip_msg_${p.id}` ? 'Copiada!' : 'Copiar msg VIP'}
                                  </span>
                                </button>
                                {p.email && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEmailModalTarget({ profile: p, mode: 'vip_coronation' })
                                    }
                                    className="min-h-[38px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-amber-500/20 border border-white/10 text-xs font-medium text-amber-100 inline-flex items-center gap-1.5 cursor-pointer"
                                    title={`Enviar e-mail oficial (contato@trisalbrasil.com) para ${p.email}`}
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>E-mail oficial</span>
                                  </button>
                                )}
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={
                                    busyKey === `vip_${p.id}` || founderVipStats.remaining === 0
                                  }
                                  onClick={() => void handleGrantFounderVipSingle(p)}
                                  className="min-h-[38px] px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 border border-amber-400/35 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Crown className="w-3.5 h-3.5" />
                                  <span>
                                    {busyKey === `vip_${p.id}` ? 'Coroando...' : 'Coroar VIP'}
                                  </span>
                                </button>
                                {p.email && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEmailModalTarget({ profile: p, mode: 'custom' })
                                    }
                                    className="min-h-[38px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                                    title={`Enviar e-mail oficial (contato@trisalbrasil.com) para ${p.email}`}
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>E-mail oficial</span>
                                  </button>
                                )}
                              </>
                            ))}
                          <select
                            aria-label={`Plano de ${p.name}`}
                            value={p.planTier}
                            disabled={busyKey === `plan_${p.id}`}
                            onChange={(e) =>
                              void handleChangePlan(p.id, e.target.value as PlanTier)
                            }
                            className="min-h-[38px] px-2.5 py-1 rounded-lg bg-[#090A0D] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF453A]"
                          >
                            <option value="free">Essencial</option>
                            <option value="plus">Trisal Plus</option>
                            <option value="black">Trisal Black</option>
                          </select>

                          {p.selfiePath ? (
                            <>
                              <button
                                type="button"
                                disabled={busyKey === `view_selfie_${p.id}`}
                                onClick={() => void handleViewSelfie(p)}
                                className="min-h-[38px] px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ver selfie</span>
                              </button>
                              {isRowApprovalWarnOpen ? (
                                <div className="rounded-xl bg-amber-500/15 border border-amber-400/45 p-2.5 text-[11px] text-amber-100 max-w-xs space-y-2">
                                  <p className="font-bold text-amber-300">
                                    Atenção antes de dar Selo Azul!
                                  </p>
                                  <p className="leading-snug">{pendingApprovalWarning.reason}</p>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={busyKey === `selfie_${p.id}`}
                                      onClick={() => {
                                        const target = pendingApprovalWarning;
                                        setPendingApprovalWarning(null);
                                        if (target) {
                                          void handleToggleSelfie(
                                            target.profileId,
                                            false,
                                            target.selfiePath
                                          );
                                        }
                                      }}
                                      className="min-h-[32px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#090A0D] font-bold cursor-pointer"
                                    >
                                      Sim, liberar mesmo assim
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingApprovalWarning(null)}
                                      className="min-h-[32px] px-2.5 rounded-lg bg-[#181B23] hover:bg-white/10 text-zinc-200 cursor-pointer"
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyKey === `selfie_${p.id}`}
                                  onClick={() => {
                                    if (p.verifiedSelfie) {
                                      void handleToggleSelfie(p.id, true, p.selfiePath);
                                    } else {
                                      requestApproveSelfie(p, 'row');
                                    }
                                  }}
                                  className="min-h-[38px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-[#222634] border border-white/10 text-xs font-medium text-zinc-200 cursor-pointer"
                                >
                                  {p.verifiedSelfie ? 'Remover selfie' : 'Aprovar selfie'}
                                </button>
                              )}
                            </>
                          ) : p.verifiedSelfie ? (
                            <button
                              type="button"
                              disabled={busyKey === `selfie_${p.id}`}
                              onClick={() => void handleToggleSelfie(p.id, true)}
                              className="min-h-[38px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-[#222634] border border-white/10 text-xs font-medium text-zinc-200 cursor-pointer"
                            >
                              Remover selo
                            </button>
                          ) : (
                            <span className="text-[11px] text-zinc-500 px-1">
                              Sem selfie
                            </span>
                          )}

                          {p.role !== 'founder' && (
                            <button
                              type="button"
                              disabled={busyKey === `blk_${p.id}`}
                              onClick={() => void handleManualBlockAccount(p)}
                              className="min-h-[38px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-amber-500/20 border border-white/10 text-xs text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Bloquear</span>
                            </button>
                          )}

                          {p.role !== 'founder' &&
                            (confirmKey === `del_p_${p.id}` ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyKey === `del_p_${p.id}`}
                                  onClick={() => void handleDeleteProfile(p.id)}
                                  className="min-h-[38px] px-3 py-1 rounded-lg bg-[#FF453A] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmKey(null)}
                                  className="min-h-[38px] px-2 rounded-lg bg-[#181B23] text-zinc-300 cursor-pointer"
                                  aria-label="Cancelar exclusão"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmKey(`del_p_${p.id}`)}
                                className="min-h-[38px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-[#FF453A]/20 border border-white/10 text-xs text-zinc-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Excluir</span>
                              </button>
                            ))}
                        </div>
                      </div>
                    );})}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SWIPES & MATCHES */}
          {section === 'activity' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/[0.07]">
                  <h2 className="font-display text-sm font-bold text-white">
                    Swipes ({data?.swipes.length ?? 0})
                  </h2>
                </div>
                {(data?.swipes.length ?? 0) === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">Nenhum swipe registrado ainda.</p>
                ) : (
                  <div className="divide-y divide-white/[0.06] max-h-[540px] overflow-y-auto">
                    {data?.swipes.map((s) => (
                      <div
                        key={s.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="text-white font-medium">{nameFor(s.swiperId)}</span>
                          <span className="text-zinc-500 mx-1.5">→</span>
                          <span className="text-zinc-200">{nameFor(s.targetId)}</span>
                          <span className="text-zinc-500 mx-1.5">·</span>
                          <span
                            className={
                              s.direction === 'super'
                                ? 'text-[#FF453A] font-semibold'
                                : s.direction === 'right'
                                  ? 'text-emerald-400'
                                  : 'text-zinc-400'
                            }
                          >
                            {DIRECTION_LABEL[s.direction]}
                          </span>
                        </div>
                        <span className="font-mono-num text-[11px] text-zinc-500 shrink-0">
                          {formatDateTime(s.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/[0.07]">
                  <h2 className="font-display text-sm font-bold text-white">
                    Matches ({data?.matches.length ?? 0})
                  </h2>
                </div>
                {(data?.matches.length ?? 0) === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">Nenhum match formado ainda.</p>
                ) : (
                  <div className="divide-y divide-white/[0.06] max-h-[540px] overflow-y-auto">
                    {data?.matches.map((m) => (
                      <div
                        key={m.id}
                        className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="text-white font-semibold">
                            {nameFor(m.userA)} + {nameFor(m.userB)}
                          </span>
                          <span className="text-zinc-500 mx-1.5">·</span>
                          <span className="text-zinc-400">
                            {m.isSuper ? 'Prioritária' : 'Mútuo'} ·{' '}
                            {m.photoUnlocked ? 'Foto liberada' : 'Foto protegida'}
                          </span>
                        </div>
                        <span className="font-mono-num text-[11px] text-zinc-500 shrink-0">
                          {formatDateTime(m.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MESSAGES */}
          {section === 'messages' && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar mensagens por conteúdo ou remetente..."
                  className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl bg-[#12141A] border border-white/10 focus:border-[#FF453A] text-white text-xs sm:text-sm focus:outline-none"
                />
              </div>

              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                {filteredMessages.length === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">Nenhuma mensagem encontrada.</p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {filteredMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="px-5 py-3.5 flex flex-wrap items-start justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <p className="text-zinc-400">
                            <strong className="text-white">{nameFor(msg.senderId)}</strong>
                            {' · '}Match: <span className="font-mono-num">{msg.matchId}</span>
                            {' · '}
                            <span className="font-mono-num">{formatDateTime(msg.createdAt)}</span>
                          </p>
                          <p className="text-zinc-200 leading-relaxed break-words">
                            {msg.content}
                          </p>
                        </div>

                        {confirmKey === `del_m_${msg.id}` ? (
                          <div className="inline-flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={busyKey === `del_m_${msg.id}`}
                              onClick={() => void handleDeleteMessage(msg.id)}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#FF453A] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Apagar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmKey(null)}
                              className="min-h-[34px] px-2 rounded-lg bg-[#181B23] text-zinc-300 cursor-pointer"
                              aria-label="Cancelar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmKey(`del_m_${msg.id}`)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#181B23] hover:bg-[#FF453A]/20 border border-white/10 text-zinc-300 text-[11px] inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Apagar</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODERATION (REVIEWS & BLOCKS) */}
          {section === 'moderation' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/[0.07]">
                  <h2 className="font-display text-sm font-bold text-white">
                    Avaliações ({data?.reviews.length ?? 0})
                  </h2>
                </div>
                {(data?.reviews.length ?? 0) === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">Nenhuma avaliação registrada ainda.</p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {data?.reviews.map((r) => (
                      <div key={r.id} className="p-5 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-white font-semibold">
                            {r.authorName} → {nameFor(r.targetProfileId)}
                          </p>
                          <span className="font-mono-num text-[11px] text-zinc-500">
                            {formatDateTime(r.createdAt)}
                          </span>
                        </div>
                        <p className="font-mono-num text-[11px] text-zinc-400">
                          Consentimento {r.consentScore.toFixed(1)} · Fotos{' '}
                          {r.photoAccuracyScore.toFixed(1)} · Discrição{' '}
                          {r.discretionScore.toFixed(1)}
                        </p>
                        <p className="text-zinc-200 leading-relaxed">{r.comment}</p>
                        <div className="pt-1">
                          <button
                            type="button"
                            disabled={busyKey === `del_r_${r.id}`}
                            onClick={() => void handleDeleteReview(r.id)}
                            className="text-[11px] text-[#FF6961] hover:underline cursor-pointer"
                          >
                            Remover avaliação
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(() => {
                const allBlocks = data?.blocks ?? [];
                const prejudiceCount = allBlocks.filter((b) =>
                  isPrejudiceReportReason(b.reason)
                ).length;
                const visibleBlocks = prejudiceReportsOnly
                  ? allBlocks.filter((b) => isPrejudiceReportReason(b.reason))
                  : allBlocks;

                return (
                  <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-sm font-bold text-white">
                          Bloqueios e Denúncias ({allBlocks.length})
                        </h2>
                        {prejudiceCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[11px] font-semibold">
                            <ShieldAlert className="w-3 h-3" />
                            <span>
                              {prejudiceCount} preconceito / discriminação
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPrejudiceReportsOnly(false)}
                          className={`min-h-[30px] px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                            !prejudiceReportsOnly
                              ? 'bg-white/15 border-white/25 text-white'
                              : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          Todos
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrejudiceReportsOnly(true)}
                          className={`min-h-[30px] px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                            prejudiceReportsOnly
                              ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                              : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          Só preconceito ({prejudiceCount})
                        </button>
                      </div>
                    </div>
                    {visibleBlocks.length === 0 ? (
                      <p className="p-6 text-xs text-zinc-400">
                        {prejudiceReportsOnly
                          ? 'Nenhuma denúncia de preconceito ou discriminação registrada.'
                          : 'Nenhum bloqueio ou denúncia registrado.'}
                      </p>
                    ) : (
                      <div className="divide-y divide-white/[0.06]">
                        {visibleBlocks.map((b) => {
                          const isPrejudice = isPrejudiceReportReason(b.reason);
                          return (
                            <div
                              key={b.id}
                              className={`p-5 space-y-2 text-xs ${
                                isPrejudice ? 'bg-rose-950/20' : ''
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-white font-semibold flex-wrap">
                                  {isPrejudice ? (
                                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                  ) : (
                                    <Ban className="w-3.5 h-3.5 text-[#FF453A] shrink-0" />
                                  )}
                                  <span>
                                    {nameFor(b.blockerId)} bloqueou {nameFor(b.blockedId)}
                                  </span>
                                  {isPrejudice && (
                                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 text-[10px] font-bold">
                                      Prioridade alta
                                    </span>
                                  )}
                                </span>
                                <span className="font-mono-num text-[11px] text-zinc-500">
                                  {formatDateTime(b.createdAt)}
                                </span>
                              </div>
                              {b.reason && (
                                <p className={isPrejudice ? 'text-rose-100 font-medium' : 'text-zinc-300'}>
                                  Motivo: {b.reason}
                                </p>
                              )}
                              <div className="pt-1">
                                <button
                                  type="button"
                                  disabled={busyKey === `del_b_${b.id}`}
                                  onClick={() => void handleDeleteBlock(b.id)}
                                  className="text-[11px] text-zinc-400 hover:text-white underline cursor-pointer"
                                >
                                  Remover bloqueio
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* ORDERS & PIX */}
          {section === 'orders' && (
            <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-white">
                  Assinaturas e pedidos Pix ({data?.orders.length ?? 0})
                </h2>
                <span className="font-mono-num text-xs text-emerald-400">
                  Confirmado: {formatBRL(kpis.confirmedRevenue)}
                </span>
              </div>
              {(data?.orders.length ?? 0) === 0 ? (
                <p className="p-6 text-xs text-zinc-400">
                  Nenhum pedido registrado ainda.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {data?.orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <p className="font-semibold text-white">
                          {nameFor(order.profileId)} · {order.label}
                        </p>
                        <p className="font-mono-num text-[11px] text-zinc-400">
                          Ref: {order.externalReference} ·{' '}
                          {order.paymentMethod === 'pix' ? 'Pix' : 'Cartão'} ·{' '}
                          {formatDateTime(order.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <span className="font-mono-num text-sm font-bold text-white">
                          {formatBRL(order.amountBrl)}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            order.status === 'active'
                              ? 'text-emerald-400'
                              : order.status === 'cancelled'
                                ? 'text-zinc-500'
                                : 'text-amber-300'
                          }`}
                        >
                          {order.status === 'active'
                            ? 'Ativo'
                            : order.status === 'cancelled'
                              ? 'Cancelado'
                              : 'Pendente'}
                        </span>

                        {order.status === 'pending_payment' && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyKey === `ord_${order.id}`}
                              onClick={() => void handleOrderStatus(order, 'active')}
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Ativar</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `ord_${order.id}`}
                              onClick={() => void handleOrderStatus(order, 'cancelled')}
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-white/10 text-zinc-300 text-[11px] cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECURITY & AUTO-DEFENSE */}
          {section === 'security' && (
            <div className="space-y-6">
              {data && !data.securityAvailable && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200 leading-relaxed">
                  Execute a <strong>Aba 9 (supabase/09_seguranca_defesa.sql)</strong> no SQL Editor
                  do Supabase para ativar o bloqueio automático de bots/spam, proteção de planos e
                  registro de tentativas suspeitas.
                  {data.securityError ? ` Detalhe: ${data.securityError}` : ''}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {[
                  { label: 'Alertas em aberto', value: kpis.openSecurityAlerts },
                  { label: 'Contas bloqueadas', value: kpis.activeBlockedAccounts },
                  { label: 'Total de eventos', value: data?.securityEvents.length ?? 0 },
                  {
                    label: 'Defesa automática',
                    value: data?.securityAvailable ? 'Ativa' : 'Pendente',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-4 rounded-2xl bg-[#12141A] border border-white/[0.08]"
                  >
                    <p className="text-[11px] text-zinc-400">{stat.label}</p>
                    <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-1">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Active Protections Summary */}
              <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-5 space-y-3">
                <h2 className="font-display text-sm font-bold text-white">
                  Proteções verificadas no Trisal Brasil
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-zinc-300">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Anti-fraude de planos e Pix:</strong> apenas o servidor ou fundador
                      pode alterar plano, créditos ou confirmar pagamentos.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Anti-bot e anti-spam:</strong> bloqueia automaticamente excesso de
                      mensagens (20/min), swipes (80/min) ou avaliações (5/10min).
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Filtro contra códigos suspeitos:</strong> bloqueia scripts maliciosos
                      e links perigosos em perfis, fotos, chat e avaliações.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Cabeçalhos HTTP e dados isolados:</strong> HTTPS obrigatório, bloqueio
                      de iframe malicioso, e-mails privados protegidos por RLS.
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Security Events */}
                <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/[0.07]">
                    <h2 className="font-display text-sm font-bold text-white">
                      Eventos e alertas de ataque ({data?.securityEvents.length ?? 0})
                    </h2>
                  </div>
                  {(data?.securityEvents.length ?? 0) === 0 ? (
                    <p className="p-6 text-xs text-zinc-400">
                      Nenhum alerta ou tentativa suspeita registrada até o momento.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.06] max-h-[520px] overflow-y-auto">
                      {data?.securityEvents.map((ev) => (
                        <div key={ev.id} className="p-4 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`font-semibold ${
                                ev.severity === 'critical' || ev.severity === 'high'
                                  ? 'text-[#FF453A]'
                                  : 'text-amber-300'
                              }`}
                            >
                              {SEVERITY_LABEL[ev.severity]} · {ev.eventType.replace(/_/g, ' ')}
                            </span>
                            <span className="font-mono-num text-[11px] text-zinc-500">
                              {formatDateTime(ev.createdAt)}
                            </span>
                          </div>
                          <p className="text-zinc-200 leading-relaxed">{ev.details}</p>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                            <span>
                              Ação: <strong className="text-zinc-200">{ev.actionTaken}</strong>
                              {ev.actorProfileId ? ` · Perfil: ${nameFor(ev.actorProfileId)}` : ''}
                            </span>
                            {ev.resolved ? (
                              <span className="text-emerald-400 font-medium">Resolvido</span>
                            ) : (
                              <button
                                type="button"
                                disabled={busyKey === `res_${ev.id}`}
                                onClick={() => void handleResolveEvent(ev.id)}
                                className="text-white underline hover:text-[#FF453A] cursor-pointer"
                              >
                                Marcar resolvido
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Blocked Accounts */}
                <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/[0.07]">
                    <h2 className="font-display text-sm font-bold text-white">
                      Contas bloqueadas ({data?.blockedAccounts.length ?? 0})
                    </h2>
                  </div>
                  {(data?.blockedAccounts.length ?? 0) === 0 ? (
                    <p className="p-6 text-xs text-zinc-400">
                      Nenhuma conta bloqueada automaticamente ou manualmente.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.06] max-h-[520px] overflow-y-auto">
                      {data?.blockedAccounts.map((acc) => (
                        <div key={acc.id} className="p-4 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                              <Ban className="w-3.5 h-3.5 text-[#FF453A]" />
                              {acc.profileId ? nameFor(acc.profileId) : acc.authUserId ?? 'Conta'}
                            </span>
                            <span
                              className={`text-[11px] font-semibold ${
                                acc.active ? 'text-[#FF453A]' : 'text-emerald-400'
                              }`}
                            >
                              {acc.active ? 'Bloqueada' : 'Liberada'}
                            </span>
                          </div>
                          <p className="text-zinc-300 leading-relaxed">{acc.reason}</p>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                            <span>
                              {acc.autoBlocked ? 'Bloqueio automático' : 'Bloqueio manual'} ·{' '}
                              {formatDateTime(acc.blockedAt)}
                            </span>
                            {acc.active && (
                              <button
                                type="button"
                                disabled={busyKey === `unblk_${acc.id}`}
                                onClick={() => void handleUnblockAccount(acc.id)}
                                className="text-emerald-400 hover:underline font-medium cursor-pointer"
                              >
                                Desbloquear
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CAMPAIGN / MARKETING KIT */}
          {section === 'campaign' && (
            <React.Suspense
              fallback={
                <div className="p-8 rounded-2xl bg-[#12141A] border border-white/[0.08] flex items-center justify-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FF5864]" />
                  <span>Carregando Divulgação...</span>
                </div>
              }
            >
              <CampaignKit />
            </React.Suspense>
          )}

          {/* FOUNDER-ONLY DAILY BANNER APPROVAL AGENT (01) */}
          {section === 'banner_agent' && (
            <React.Suspense
              fallback={
                <div className="p-8 rounded-2xl bg-[#12141A] border border-white/[0.08] flex items-center justify-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FF5864]" />
                  <span>Carregando Banners...</span>
                </div>
              }
            >
              <BannerAgentPanel
                isFounder={isFounder}
                profiles={data?.profiles ?? []}
                pendingSelfiesCount={
                  (data?.profiles ?? []).filter((p) => p.selfieStatus === 'pending').length
                }
                openSecurityCount={kpis.openSecurityAlerts}
                ruleAlerts={ruleAlerts}
                externalSelectedBannerId={radarSelectedBannerId}
                refreshToken={bannerRefreshToken}
              />
            </React.Suspense>
          )}

          {/* FOUNDER-ONLY TREND RADAR (ZERO BUDGET / ZERO SCRAPING) */}
          {section === 'radar' && (
            <React.Suspense
              fallback={
                <div className="p-8 rounded-2xl bg-[#12141A] border border-white/[0.08] flex items-center justify-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FF5864]" />
                  <span>Carregando Radar...</span>
                </div>
              }
            >
              <TrendRadarPanel
                isFounder={isFounder}
                onCreateBannerFromRadar={handleCreateBannerFromRadar}
              />
            </React.Suspense>
          )}
        </>
      )}

      {/* Profile photo or side-by-side private selfie review modal */}
      {mediaPreview && (() => {
        const scoreMeta = describeMatchScore(mediaPreview.faceMatchScore);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`${mediaPreview.kind === 'selfie' ? 'Revisão facial' : 'Foto de perfil'} de ${mediaPreview.name}`}
            onClick={() => setMediaPreview(null)}
          >
            <div
              className={`w-full ${
                mediaPreview.kind === 'selfie' ? 'max-w-2xl' : 'max-w-md'
              } rounded-2xl bg-[#12141A] border border-white/10 overflow-hidden shadow-2xl`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
                <p className="font-display text-sm font-bold text-white">
                  {mediaPreview.kind === 'selfie' ? 'Revisão facial humana' : 'Foto de perfil'} ·{' '}
                  {mediaPreview.name}
                </p>
                <button
                  type="button"
                  onClick={() => setMediaPreview(null)}
                  aria-label="Fechar imagem"
                  className="w-8 h-8 rounded-lg bg-[#181B23] text-zinc-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {mediaPreview.kind === 'selfie' ? (
                <div className="p-4 bg-[#090A0D] space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-zinc-400 text-center">
                        Foto de perfil pública
                      </p>
                      <div className="aspect-square rounded-xl overflow-hidden bg-[#12141A] border border-white/10 flex items-center justify-center">
                        {mediaPreview.profileImageUrl ? (
                          <img
                            src={mediaPreview.profileImageUrl}
                            alt={`Foto de perfil de ${mediaPreview.name}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-zinc-500">Sem foto de perfil</span>
                        )}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-zinc-400 text-center">
                        Selfie privada ao vivo
                      </p>
                      <div className="aspect-square rounded-xl overflow-hidden bg-[#12141A] border border-white/10">
                        <img
                          src={mediaPreview.url}
                          alt={`Selfie privada de ${mediaPreview.name}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#12141A] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="text-[11px] text-zinc-400">Compatibilidade facial</p>
                      <p
                        className={`font-mono-num text-sm font-bold ${
                          scoreMeta.tone === 'high'
                            ? 'text-emerald-400'
                            : scoreMeta.tone === 'mid'
                              ? 'text-amber-300'
                              : scoreMeta.tone === 'low'
                                ? 'text-[#FF8A84]'
                                : 'text-zinc-200'
                        }`}
                      >
                        {typeof mediaPreview.faceMatchScore === 'number'
                          ? `${mediaPreview.faceMatchScore}% · ${scoreMeta.label}`
                          : 'Análise manual (sem pontuação)'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-zinc-400">Prova de vida</p>
                      <p
                        className={`font-semibold ${
                          mediaPreview.faceLivenessOk ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {mediaPreview.faceLivenessOk ? 'Movimento confirmado' : 'Não confirmada'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[#090A0D]">
                  <img
                    src={mediaPreview.url}
                    alt={`Foto de perfil de ${mediaPreview.name}`}
                    className="w-full max-h-[60vh] object-contain rounded-xl"
                  />
                </div>
              )}

              {mediaPreview.kind === 'selfie' && (() => {
                const isModalWarnOpen =
                  pendingApprovalWarning?.source === 'modal' &&
                  pendingApprovalWarning.profileId === mediaPreview.profileId;
                return (
                  <div className="px-5 py-3.5 border-t border-white/[0.08] space-y-2.5">
                    {isModalWarnOpen && (
                      <div className="rounded-xl bg-amber-500/15 border border-amber-400/45 p-3 text-xs text-amber-100 space-y-1.5">
                        <p className="font-bold text-amber-300">
                          Atenção: prova facial fraca ou incompleta
                        </p>
                        <p className="text-[11px] leading-snug">{pendingApprovalWarning.reason}</p>
                        <p className="text-[11px] text-amber-200/80">
                          Compare as duas fotos acima com cuidado antes de confirmar.
                        </p>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {isModalWarnOpen ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPendingApprovalWarning(null)}
                            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#181B23] hover:bg-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const target = pendingApprovalWarning;
                              setPendingApprovalWarning(null);
                              if (target) {
                                void handleToggleSelfie(
                                  target.profileId,
                                  false,
                                  target.selfiePath
                                );
                              }
                            }}
                            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#090A0D] text-xs font-bold cursor-pointer"
                          >
                            Sim, liberar mesmo assim
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleToggleSelfie(mediaPreview.profileId, true)}
                            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#181B23] hover:bg-[#FF453A]/20 text-[#FF8A84] text-xs font-semibold cursor-pointer"
                          >
                            Recusar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestApproveSelfie(
                                {
                                  id: mediaPreview.profileId,
                                  name: mediaPreview.name,
                                  verifiedSelfie: Boolean(mediaPreview.verifiedSelfie),
                                  selfieStatus: mediaPreview.selfieStatus,
                                  selfiePath: mediaPreview.selfiePath,
                                  faceMatchScore: mediaPreview.faceMatchScore,
                                  faceLivenessOk: mediaPreview.faceLivenessOk,
                                  selfieSubmittedAt: mediaPreview.selfieSubmittedAt,
                                },
                                'modal'
                              )
                            }
                            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D] text-xs font-bold cursor-pointer"
                          >
                            Aprovar (Selo azul)
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        );
      })()}
      {emailModalTarget && (
        <OfficialEmailModal
          profile={emailModalTarget.profile}
          initialMode={emailModalTarget.mode}
          onClose={() => setEmailModalTarget(null)}
          onSent={(msg) => showNotice(msg)}
        />
      )}
    </section>
  );
};
