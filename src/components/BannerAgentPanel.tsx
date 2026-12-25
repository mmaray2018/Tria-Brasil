import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  History,
  Loader2,
  Megaphone,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import mascot01Img from '../assets/images/tria_agent_mascot_1797836556295.jpg';
import {
  AgentBannerRecord,
  BannerStatus,
  buildBannerFromTemplate,
  checkInstagramStorySafety,
  DAILY_STORY_SAFE_LIMIT,
  downloadBannerJpg,
  downloadStoryJpg,
  formatDatePtBr,
  generateCanalSpNotice,
  getTodayDateKey,
  loadLocalBanners,
  pickNextTemplateIndex,
  recordStoryPublishedToday,
  renderBannerToJpgBlob,
  renderStoryToJpgBlob,
  saveLocalBanners,
} from '../lib/bannerAgent';
import { uploadFounderStoryJpg } from '../lib/storage';
import {
  fetchAgentAuditLog,
  fetchFounderBanners,
  insertAgentAuditLog,
  supabase,
  upsertFounderBanner,
} from '../lib/supabase';
import {
  AgentAuditEntry,
  appendAgentAuditLog,
  FounderRuleAlert,
  loadAgentAuditLog,
} from '../lib/triaRulesAgent';
import { AdminProfileRow } from '../types';

interface BannerAgentPanelProps {
  isFounder: boolean;
  profiles: AdminProfileRow[];
  pendingSelfiesCount?: number;
  openSecurityCount?: number;
  ruleAlerts?: FounderRuleAlert[];
  externalSelectedBannerId?: string | null;
  refreshToken?: number;
}

const STATUS_LABEL: Record<BannerStatus, string> = {
  aguardando: 'Aguardando aprovação',
  aprovado: 'Aprovado (pronto para postar)',
  rejeitado: 'Rejeitado',
  postado: 'Postado manualmente',
};

const STATUS_COLOR: Record<BannerStatus, string> = {
  aguardando: 'text-amber-300',
  aprovado: 'text-emerald-400',
  rejeitado: 'text-[#FF6961]',
  postado: 'text-[#38BDF8]',
};

const ALERT_LABEL: Record<FounderRuleAlert['kind'], string> = {
  report: 'Denúncia',
  chat_contact: 'Contato no chat',
  suspicious: 'Perfil suspeito',
};

const ALERT_COLOR: Record<FounderRuleAlert['kind'], string> = {
  report: 'text-[#FF6961]',
  chat_contact: 'text-amber-300',
  suspicious: 'text-fuchsia-300',
};

const AUDIT_KIND_LABEL: Record<AgentAuditEntry['kind'], string> = {
  count: 'Contagem',
  banner: 'Banner',
  alert: 'Alerta',
  welcome: 'Boas-vindas',
  radar: 'Radar',
};

function formatShortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function computeTodayBlueByState(profiles: AdminProfileRow[], todayKey: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of profiles) {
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
    counts[uf] = (counts[uf] ?? 0) + 1;
  }
  return counts;
}

export const BannerAgentPanel: React.FC<BannerAgentPanelProps> = ({
  isFounder,
  profiles,
  pendingSelfiesCount = 0,
  openSecurityCount = 0,
  ruleAlerts = [],
  externalSelectedBannerId = null,
  refreshToken = 0,
}) => {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const todayBlueByState = useMemo(
    () => computeTodayBlueByState(profiles, todayKey),
    [profiles, todayKey]
  );
  const todayBlueTotal = useMemo(
    () => Object.values(todayBlueByState).reduce((acc, n) => acc + n, 0),
    [todayBlueByState]
  );

  const [banners, setBanners] = useState<AgentBannerRecord[]>([]);
  const [auditEntries, setAuditEntries] = useState<AgentAuditEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(externalSelectedBannerId);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [editingCaption, setEditingCaption] = useState(false);
  const [captionDraft, setCaptionDraft] = useState('');
  const [metricsComments, setMetricsComments] = useState('0');
  const [metricsSaves, setMetricsSaves] = useState('0');
  const [metricsClicks, setMetricsClicks] = useState('0');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadingStory, setDownloadingStory] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [previewFormat, setPreviewFormat] = useState<'feed' | 'story'>('feed');
  const [storyCountRefresh, setStoryCountRefresh] = useState(0);
  const [igChecking, setIgChecking] = useState(false);
  const [igStatus, setIgStatus] = useState<{
    kind: 'idle' | 'ok' | 'err';
    message: string;
    username?: string;
  }>({ kind: 'idle', message: '' });
  const [confirmStoryPublish, setConfirmStoryPublish] = useState(false);
  const [publishingStory, setPublishingStory] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dbSynced, setDbSynced] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const logAudit = useCallback((entry: Omit<AgentAuditEntry, 'id' | 'at'>) => {
    const updated = appendAgentAuditLog(entry);
    setAuditEntries(updated);
    void insertAgentAuditLog(entry);
  }, []);

  const persistBanner = useCallback(async (record: AgentBannerRecord, all: AgentBannerRecord[]) => {
    saveLocalBanners(all);
    const { ok } = await upsertFounderBanner(record);
    if (ok) setDbSynced(true);
  }, []);

  // Load banners, audit log, and auto-create today's waiting banner if none exists yet
  useEffect(() => {
    if (!isFounder) return;
    let active = true;

    const init = async () => {
      setLoading(true);
      const local = loadLocalBanners();
      const localAudit = loadAgentAuditLog();
      const [remote, remoteAudit] = await Promise.all([
        fetchFounderBanners(),
        fetchAgentAuditLog(),
      ]);
      if (!active) return;

      let merged: AgentBannerRecord[] = local;
      if (remote.ok && remote.items) {
        setDbSynced(true);
        const map = new Map<string, AgentBannerRecord>();
        for (const item of remote.items) map.set(item.id, item);
        for (const item of local) {
          if (!map.has(item.id)) map.set(item.id, item);
        }
        merged = Array.from(map.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
      }

      let mergedAudit: AgentAuditEntry[] = localAudit;
      if (remoteAudit.ok && remoteAudit.items) {
        const aMap = new Map<string, AgentAuditEntry>();
        for (const item of remoteAudit.items) aMap.set(item.id, item);
        for (const item of localAudit) {
          if (!aMap.has(item.id)) aMap.set(item.id, item);
        }
        mergedAudit = Array.from(aMap.values())
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, 80);
      }
      setAuditEntries(mergedAudit);

      const hasToday = merged.some((b) => b.dateKey === todayKey);
      if (!hasToday) {
        const nextIdx = pickNextTemplateIndex(merged, todayKey);
        const fresh = buildBannerFromTemplate(nextIdx, todayKey, todayBlueByState);
        merged = [fresh, ...merged];
        saveLocalBanners(merged);
        void upsertFounderBanner(fresh).then((r) => {
          if (active && r.ok) setDbSynced(true);
        });
        const spCount = todayBlueByState.SP ?? 0;
        logAudit({
          kind: 'count',
          action: 'Contagem diária e rascunho SP',
          details: `01 contou ${todayBlueTotal} novo(s) Selo Azul hoje (${spCount} em SP) e preparou o tema "${fresh.themeLabel}".`,
        });
      }

      setBanners(merged);
      setSelectedId((prev) => externalSelectedBannerId || prev || merged[0]?.id || null);
      setLoading(false);
    };

    void init();
    return () => {
      active = false;
    };
    // Intentionally re-run when refreshToken changes (e.g., banner sent from Trend Radar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFounder, todayKey, refreshToken]);

  useEffect(() => {
    if (externalSelectedBannerId) {
      setSelectedId(externalSelectedBannerId);
    }
  }, [externalSelectedBannerId]);

  const activeBanner = useMemo(
    () => banners.find((b) => b.id === selectedId) || banners[0] || null,
    [banners, selectedId]
  );

  // Sync caption & manual performance inputs when active banner changes
  useEffect(() => {
    if (!activeBanner) {
      setPreviewUrl(null);
      return;
    }
    let cancelled = false;
    let createdUrl: string | null = null;
    setPreviewLoading(true);
    setEditingCaption(false);
    setCaptionDraft(activeBanner.caption);
    setMetricsComments(String(activeBanner.metrics?.comments ?? 0));
    setMetricsSaves(String(activeBanner.metrics?.saves ?? 0));
    setMetricsClicks(String(activeBanner.metrics?.clicks ?? 0));

    setConfirmStoryPublish(false);
    const renderBlob =
      previewFormat === 'story'
        ? renderStoryToJpgBlob(activeBanner)
        : renderBannerToJpgBlob(activeBanner);

    void renderBlob
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setPreviewUrl(createdUrl);
        setPreviewLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setPreviewUrl(null);
        setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [activeBanner?.id, activeBanner?.headline, activeBanner?.artKey, previewFormat]);

  const storySafety = useMemo(() => {
    if (!activeBanner) return null;
    void storyCountRefresh;
    return checkInstagramStorySafety(activeBanner, todayKey);
  }, [activeBanner, todayKey, storyCountRefresh]);

  if (!isFounder) return null;

  const stats = {
    aguardando: banners.filter((b) => b.status === 'aguardando').length,
    aprovado: banners.filter((b) => b.status === 'aprovado').length,
    rejeitado: banners.filter((b) => b.status === 'rejeitado').length,
    postado: banners.filter((b) => b.status === 'postado').length,
  };

  const uniqueThemesUsed = new Set(
    banners.map((b) => b.templateNumber).filter((n): n is number => typeof n === 'number')
  ).size;

  const updateActive = (
    updater: (b: AgentBannerRecord) => AgentBannerRecord,
    msg: string,
    auditMeta?: { action: string; details: string }
  ) => {
    if (!activeBanner) return;
    const updated = updater(activeBanner);
    const nextList = banners.map((b) => (b.id === updated.id ? updated : b));
    setBanners(nextList);
    void persistBanner(updated, nextList);
    if (auditMeta) {
      logAudit({ kind: 'banner', ...auditMeta });
    }
    flash(msg);
  };

  const handleApprove = () => {
    if (!activeBanner) return;
    updateActive(
      (b) => ({
        ...b,
        status: 'aprovado',
        approvedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        newBlueByState: { ...todayBlueByState },
        canalSpNotice: generateCanalSpNotice(todayBlueByState),
      }),
      'Banner aprovado! Baixe o JPG e copie a legenda para postar manualmente.',
      {
        action: 'Banner aprovado',
        details: `${activeBanner.themeLabel} aprovado para postagem manual.`,
      }
    );
  };

  const handleReject = () => {
    if (!activeBanner) return;
    updateActive(
      (b) => ({
        ...b,
        status: 'rejeitado',
        rejectedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
      'Banner rejeitado e salvo no histórico.',
      {
        action: 'Banner rejeitado',
        details: `${activeBanner.themeLabel} marcado como rejeitado.`,
      }
    );
  };

  const handleMarkPosted = () => {
    if (!activeBanner) return;
    updateActive(
      (b) => ({
        ...b,
        status: 'postado',
        postedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
      'Registrado como postado manualmente.',
      {
        action: 'Banner postado',
        details: `${activeBanner.themeLabel} registrado como postado manualmente.`,
      }
    );
  };

  const handleSaveCaption = () => {
    const clean = captionDraft.trim();
    if (!clean || !activeBanner) return;
    updateActive(
      (b) => ({
        ...b,
        caption: clean,
        edited: clean !== b.originalCaption,
        updatedAt: new Date().toISOString(),
      }),
      'Legenda atualizada e salva.',
      {
        action: 'Legenda editada',
        details: `Legenda de "${activeBanner.themeLabel}" ajustada pelo fundador.`,
      }
    );
    setEditingCaption(false);
  };

  const handleSaveMetrics = () => {
    if (!activeBanner) return;
    const comments = Math.max(0, Math.floor(Number(metricsComments) || 0));
    const saves = Math.max(0, Math.floor(Number(metricsSaves) || 0));
    const clicks = Math.max(0, Math.floor(Number(metricsClicks) || 0));
    updateActive(
      (b) => ({
        ...b,
        updatedAt: new Date().toISOString(),
        metrics: {
          comments,
          saves,
          clicks,
          updatedAt: new Date().toISOString(),
        },
      }),
      'Resultados salvos! Após completar os 20 temas, 01 prioriza os com mais comentários.',
      {
        action: 'Resultados do post salvos',
        details: `${activeBanner.themeLabel}: ${comments} comentários, ${saves} salvamentos, ${clicks} cliques.`,
      }
    );
  };

  const handleRequestAnother = () => {
    const nextIdx = pickNextTemplateIndex(banners, todayKey);
    const fresh = buildBannerFromTemplate(nextIdx, todayKey, todayBlueByState);
    const nextList = [fresh, ...banners];
    setBanners(nextList);
    setSelectedId(fresh.id);
    void persistBanner(fresh, nextList);
    logAudit({
      kind: 'banner',
      action: 'Novo banner solicitado',
      details: `Gerado "${fresh.themeLabel}" sem repetir os últimos 20 temas.`,
    });
    flash('Novo banner gerado para sua aprovação.');
  };

  const handleCopyText = async (key: string, text: string, label: string) => {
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
    setCopiedKey(key);
    flash(`${label} copiado!`);
    window.setTimeout(() => setCopiedKey(null), 2200);
  };

  const handleDownloadJpg = async (record: AgentBannerRecord) => {
    setDownloading(true);
    try {
      await downloadBannerJpg(record);
      flash('Banner JPG 1080×1350 baixado.');
    } catch {
      flash('Não foi possível baixar o JPG agora. Tente novamente.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadStoryJpg = async (record: AgentBannerRecord) => {
    setDownloadingStory(true);
    try {
      await downloadStoryJpg(record);
      flash('Story JPG 1080×1920 (9:16) baixado.');
    } catch {
      flash('Não foi possível baixar o Story agora. Tente novamente.');
    } finally {
      setDownloadingStory(false);
    }
  };

  const handleTestInstagramConnection = async () => {
    if (!supabase) {
      setIgStatus({ kind: 'err', message: 'Conexão com Supabase indisponível.' });
      return;
    }
    setIgChecking(true);
    setIgStatus({ kind: 'idle', message: '' });
    try {
      const { data: sessRes } = await supabase.auth.getSession();
      const accessToken = sessRes.session?.access_token;
      if (!accessToken) {
        setIgStatus({ kind: 'err', message: 'Faça login novamente como fundador.' });
        return;
      }
      const res = await fetch('/api/publish-instagram-story', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ action: 'status' }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setIgStatus({
          kind: 'err',
          message:
            'Abra o painel em trisalbrasil.com (Vercel) para testar a chave IG_ACCESS_TOKEN.',
        });
        return;
      }
      const payload = (await res.json()) as {
        ok?: boolean;
        username?: string;
        accountType?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setIgStatus({
          kind: 'err',
          message: payload.error || 'Não foi possível conectar ao Instagram.',
        });
        return;
      }
      const labelUser = payload.username ? `@${payload.username}` : 'Conta conectada';
      setIgStatus({
        kind: 'ok',
        username: payload.username,
        message: `${labelUser} conectada pela API oficial (${payload.accountType || 'Profissional'}).`,
      });
      flash(`Instagram ${labelUser} conectado!`);
    } catch {
      setIgStatus({
        kind: 'err',
        message: 'Falha ao falar com o servidor da Vercel. Confirme se já publicou o site.',
      });
    } finally {
      setIgChecking(false);
    }
  };

  const handlePublishStoryNow = async (record: AgentBannerRecord) => {
    const check = checkInstagramStorySafety(record, todayKey);
    if (!check.ok) {
      flash('Revise o checklist de segurança da Meta antes de publicar.');
      return;
    }
    setPublishingStory(true);
    setConfirmStoryPublish(false);
    setIgStatus({ kind: 'idle', message: '' });
    try {
      const storyBlob = await renderStoryToJpgBlob(record);
      const uploaded = await uploadFounderStoryJpg(storyBlob);
      if (uploaded.error || !uploaded.publicUrl || !uploaded.accessToken) {
        setIgStatus({
          kind: 'err',
          message: uploaded.error || 'Não foi possível preparar a imagem do Story.',
        });
        return;
      }

      const res = await fetch('/api/publish-instagram-story', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${uploaded.accessToken}`,
        },
        body: JSON.stringify({
          action: 'publish',
          imageUrl: uploaded.publicUrl,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setIgStatus({
          kind: 'err',
          message:
            'Abra o painel em trisalbrasil.com (Vercel) para publicar direto no Story com a chave oficial.',
        });
        return;
      }
      const payload = (await res.json()) as {
        ok?: boolean;
        mediaId?: string;
        username?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setIgStatus({
          kind: 'err',
          message: payload.error || 'A Meta recusou o envio do Story.',
        });
        return;
      }

      const usedToday = recordStoryPublishedToday(todayKey);
      setStoryCountRefresh((n) => n + 1);
      const nowIso = new Date().toISOString();
      updateActive(
        (b) => ({
          ...b,
          status: 'postado',
          approvedAt: b.approvedAt || nowIso,
          postedAt: nowIso,
          updatedAt: nowIso,
        }),
        `Story publicado no Instagram${payload.username ? ` (@${payload.username})` : ''}! (${usedToday}/${DAILY_STORY_SAFE_LIMIT} hoje)`,
        {
          action: 'Story publicado pela API oficial',
          details: `"${record.themeLabel}" enviado em 9:16 com aprovação humana (${usedToday}/${DAILY_STORY_SAFE_LIMIT} hoje).`,
        }
      );
      setIgStatus({
        kind: 'ok',
        username: payload.username,
        message: `Story publicado agora${payload.username ? ` em @${payload.username}` : ''}! (${usedToday}/${DAILY_STORY_SAFE_LIMIT} hoje)`,
      });
    } catch {
      setIgStatus({
        kind: 'err',
        message: 'Erro ao publicar o Story. Tente novamente em instantes.',
      });
    } finally {
      setPublishingStory(false);
    }
  };

  const copyToClipboardSilent = async (text: string) => {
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
  };

  const handleShareToInstagram = async (record: AgentBannerRecord) => {
    setSharing(true);
    try {
      await copyToClipboardSilent(record.caption);
      const blob = await renderBannerToJpgBlob(record);
      const filename = `tria-sp-${record.dateKey}-${record.themeKey}.jpg`;
      const file = new File([blob], filename, { type: 'image/jpeg' });

      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
        try {
          await nav.share({
            files: [file],
            title: `Trisal Brasil · ${record.themeLabel}`,
            text: record.caption,
          });
          flash('Legenda copiada! No Instagram, toque em Colar e publique.');
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            flash('Legenda continua copiada. Pode tentar enviar novamente quando quiser.');
            return;
          }
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      flash('Legenda copiada e JPG baixado! Abra o Instagram, escolha a imagem e cole a legenda.');
    } catch {
      flash('Não foi possível preparar o envio agora. Tente Baixar JPG e Copiar legenda.');
    } finally {
      setSharing(false);
    }
  };

  const stateSummaryEntries = Object.entries(todayBlueByState).sort((a, b) => b[1] - a[1]);

  if (loading) {
    return (
      <div className="p-10 rounded-2xl bg-[#12141A] border border-white/[0.08] flex items-center justify-center gap-3 text-sm text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-[#FF453A]" />
        <span>01 está preparando sua fila diária de banners...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Daily Summary with Mascot 01 (Real data only) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden bg-[#090A0D] border border-[#38BDF8]/40 shrink-0">
              <img
                src={mascot01Img}
                alt="01 — Agente exclusivo do Painel do Fundador Trisal Brasil"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  01 · Agente de Banners para aprovar
                </h2>
                <span className="text-[11px] text-zinc-400">
                  Custo: <strong className="text-emerald-400">R$ 0 / banner</strong>
                </span>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Oi, fundador! Separei o banner de hoje (ciclo de 20 temas sem repetir) e só faço
                qualquer coisa com o seu OK — nunca posto nem bano sozinho.
                {dbSynced
                  ? ' Histórico sincronizado na nuvem.'
                  : ' Backup local ativo neste aparelho.'}
              </p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Resumo real: <strong className="text-white">{pendingSelfiesCount}</strong>{' '}
                selfie(s) pendente(s) · <strong className="text-white">{openSecurityCount}</strong>{' '}
                evento(s) de segurança · <strong className="text-white">{ruleAlerts.length}</strong>{' '}
                alerta(s) do 01 · Ciclo:{' '}
                <strong className="text-[#38BDF8] font-mono-num">{uniqueThemesUsed}/20</strong>
              </p>
            </div>
          </div>

          <div className="pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-300">
            <span className="font-medium text-white">
              Novos com Selo Azul hoje ({formatDatePtBr(todayKey)}):
            </span>
            {stateSummaryEntries.length === 0 ? (
              <span className="text-zinc-500">0 até agora</span>
            ) : (
              stateSummaryEntries.map(([uf, count]) => (
                <span key={uf} className="font-mono-num">
                  {uf}: <strong className="text-[#38BDF8]">{count}</strong>
                </span>
              ))
            )}
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="font-mono-num text-zinc-400">Total: {todayBlueTotal}</span>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
          {[
            { label: 'Aguardando', val: stats.aguardando, color: 'text-amber-300' },
            { label: 'Aprovados', val: stats.aprovado, color: 'text-emerald-400' },
            { label: 'Rejeitados', val: stats.rejeitado, color: 'text-[#FF6961]' },
            { label: 'Postados', val: stats.postado, color: 'text-[#38BDF8]' },
          ].map((item) => (
            <div key={item.label} className="text-center space-y-0.5">
              <p className={`font-mono-num text-2xl font-bold ${item.color}`}>{item.val}</p>
              <p className="text-[11px] text-zinc-400">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-[#181B23] border border-[#38BDF8]/30 text-xs text-zinc-100"
        >
          {notice}
        </div>
      )}

      {/* Active Banner Review Workbench */}
      {activeBanner && (
        <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Instagram 4:5 Feed / 9:16 Story Preview */}
          <div className="lg:col-span-5 space-y-3">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#090A0D] border border-white/10 max-w-[300px] mx-auto">
              <button
                type="button"
                onClick={() => setPreviewFormat('feed')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  previewFormat === 'feed'
                    ? 'bg-[#FF453A] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Feed 4:5
              </button>
              <button
                type="button"
                onClick={() => setPreviewFormat('story')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  previewFormat === 'story'
                    ? 'bg-[#FF453A] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Story 9:16
              </button>
            </div>
            <div
              className={`${
                previewFormat === 'story' ? 'aspect-[9/16] max-w-[290px]' : 'aspect-[4/5] max-w-[380px]'
              } w-full mx-auto rounded-2xl overflow-hidden bg-[#090A0D] border border-white/10 flex items-center justify-center transition-all`}
            >
              {previewLoading ? (
                <div className="flex flex-col items-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-6 h-6 animate-spin text-[#FF453A]" />
                  <span>
                    {previewFormat === 'story' ? 'Gerando Story 9:16...' : 'Gerando prévia 4:5...'}
                  </span>
                </div>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Prévia Instagram ${previewFormat === 'story' ? '9:16 Story' : '4:5'} - ${activeBanner.themeLabel}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-zinc-500">Prévia indisponível</span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 text-center">
              {previewFormat === 'story'
                ? 'Prévia fiel do Story 9:16 · Exporta em JPG 1080×1920 · Margens livres topo/rodapé'
                : 'Prévia fiel do Instagram 4:5 · Exporta em JPG 1080×1350 · Sem fotos reais de usuários'}
            </p>
          </div>

          {/* Right: Metadata, Caption Editor, Canal SP Notice, Metrics, Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-1.5 border-b border-white/[0.07] pb-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                <span className="font-mono-num text-zinc-200">
                  {formatDatePtBr(activeBanner.dateKey)}
                </span>
                <span aria-hidden="true">·</span>
                <span>Tema: {activeBanner.themeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-semibold ${STATUS_COLOR[activeBanner.status]}`}>
                  {STATUS_LABEL[activeBanner.status]}
                </span>
                {activeBanner.edited && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-zinc-300">Legenda editada</span>
                  </>
                )}
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                {activeBanner.headline}
              </h3>
            </div>

            {/* Editable Caption */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-200">
                  Legenda para o Instagram (sem link solto)
                </span>
                <div className="flex items-center gap-2">
                  {!editingCaption && (
                    <button
                      type="button"
                      onClick={() => {
                        setCaptionDraft(activeBanner.caption);
                        setEditingCaption(true);
                      }}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                      <span>Editar legenda</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText('caption', activeBanner.caption, 'Legenda')
                    }
                    className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-white/10 text-xs font-medium text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'caption' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copiada</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>Copiar legenda</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {editingCaption ? (
                <div className="space-y-2">
                  <textarea
                    rows={6}
                    value={captionDraft}
                    onChange={(e) => setCaptionDraft(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-[#090A0D] border border-[#FF453A]/50 text-xs sm:text-sm text-zinc-100 leading-relaxed focus:outline-none resize-y"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCaptionDraft(activeBanner.caption);
                        setEditingCaption(false);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1A1E27] text-xs text-zinc-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCaption}
                      className="min-h-[36px] px-4 py-1.5 rounded-lg bg-[#FF453A] hover:bg-[#FF5B52] text-xs font-semibold text-white cursor-pointer"
                    >
                      Salvar legenda
                    </button>
                  </div>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-zinc-300 leading-relaxed bg-[#090A0D] border border-white/[0.06] rounded-xl p-4">
                  {activeBanner.caption}
                </pre>
              )}
            </div>

            {/* Canal SP Exact Draft */}
            <div className="space-y-2 p-4 rounded-xl bg-[#090A0D] border border-white/[0.07]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                  <Megaphone className="w-3.5 h-3.5 text-[#FF453A]" />
                  <span>Aviso dos Canais Brasil (número oculto · rascunho)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      'canal_sp',
                      generateCanalSpNotice(todayBlueByState),
                      'Aviso dos Canais'
                    )
                  }
                  className="text-xs font-medium text-[#38BDF8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'canal_sp' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar aviso</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {generateCanalSpNotice(todayBlueByState)}
              </p>
            </div>

            {/* Manual Post Performance (Zero-budget learning loop) */}
            <div className="p-4 rounded-xl bg-[#090A0D] border border-white/[0.07] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                  <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Desempenho deste post (manual · alimenta o Radar e o 01)</span>
                </span>
                <span className="text-[11px] text-zinc-500">
                  Após 20 temas, 01 prioriza os com mais comentários
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400">Comentários</span>
                  <input
                    type="number"
                    min={0}
                    value={metricsComments}
                    onChange={(e) => setMetricsComments(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#12141A] border border-white/10 focus:border-[#38BDF8] font-mono-num text-xs text-white focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400">Salvamentos</span>
                  <input
                    type="number"
                    min={0}
                    value={metricsSaves}
                    onChange={(e) => setMetricsSaves(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#12141A] border border-white/10 focus:border-[#38BDF8] font-mono-num text-xs text-white focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-zinc-400">Cliques</span>
                  <input
                    type="number"
                    min={0}
                    value={metricsClicks}
                    onChange={(e) => setMetricsClicks(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#12141A] border border-white/10 focus:border-[#38BDF8] font-mono-num text-xs text-white focus:outline-none"
                  />
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveMetrics}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-emerald-400/30 text-emerald-300 text-xs font-semibold cursor-pointer"
                >
                  Salvar números
                </button>
              </div>
            </div>

            {/* Primary Approval Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleApprove}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#090A0D] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Aprovar</span>
              </button>

              <button
                type="button"
                onClick={handleReject}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1A1E27] hover:bg-[#2A171A] border border-white/10 hover:border-[#FF453A]/40 text-zinc-200 hover:text-[#FF6961] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <XCircle className="w-4 h-4" />
                <span>Rejeitar</span>
              </button>

              <button
                type="button"
                onClick={handleRequestAnother}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1A1E27] hover:bg-[#242938] border border-white/10 text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4 text-[#38BDF8]" />
                <span>Pedir outro banner</span>
              </button>
            </div>

            {/* Export & Manual Post Tracking */}
            <div className="pt-3 border-t border-white/[0.07] space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={sharing}
                  onClick={() => void handleShareToInstagram(activeBanner)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {sharing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                  <span>
                    {sharing ? 'Preparando envio...' : 'Enviar para o Instagram (copia legenda)'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => void handleDownloadJpg(activeBanner)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1A1E27] hover:bg-[#242938] border border-white/10 disabled:opacity-60 text-zinc-100 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#FF453A]" />
                  <span>{downloading ? 'Gerando JPG...' : 'Baixar Feed 4:5'}</span>
                </button>

                <button
                  type="button"
                  disabled={downloadingStory}
                  onClick={() => void handleDownloadStoryJpg(activeBanner)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1A1E27] hover:bg-[#242938] border border-white/10 disabled:opacity-60 text-zinc-100 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#38BDF8]" />
                  <span>{downloadingStory ? 'Gerando Story...' : 'Baixar Story 9:16'}</span>
                </button>

                {activeBanner.status === 'aprovado' && (
                  <button
                    type="button"
                    onClick={handleMarkPosted}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/40 text-[#38BDF8] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Marcar como postado</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-zinc-500">
                No celular, o botão acima já copia a legenda e abre a tela de compartilhar com o
                banner anexado — só escolher Instagram e colar a legenda.
              </p>
            </div>

            {/* Official Instagram Stories Publisher (Meta Graph API + Safety Checklist) */}
            {storySafety && (
              <div className="p-4 rounded-xl bg-gradient-to-br from-fuchsia-500/10 via-[#090A0D] to-[#38BDF8]/10 border border-fuchsia-400/25 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-white">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Publicar Story direto (API oficial da Meta)</span>
                  </div>
                  <button
                    type="button"
                    disabled={igChecking}
                    onClick={() => void handleTestInstagramConnection()}
                    className="min-h-[32px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-white/10 text-[11px] font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {igChecking ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8]" />
                    )}
                    <span>Testar conexão</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {storySafety.checks.map((item) => (
                    <div
                      key={item.label}
                      className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                        item.passed
                          ? 'bg-emerald-500/5 border-emerald-400/20 text-zinc-200'
                          : 'bg-amber-500/10 border-amber-400/30 text-amber-100'
                      }`}
                    >
                      {item.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug">{item.label}</p>
                        <p className="text-[10px] text-zinc-400 leading-snug mt-0.5">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {igStatus.kind !== 'idle' && (
                  <p
                    className={`text-xs px-3 py-2 rounded-lg border ${
                      igStatus.kind === 'ok'
                        ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                        : 'bg-[#FF453A]/10 border-[#FF453A]/30 text-[#FF8A84]'
                    }`}
                  >
                    {igStatus.message}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  {confirmStoryPublish ? (
                    <>
                      <button
                        type="button"
                        disabled={publishingStory}
                        onClick={() => void handlePublishStoryNow(activeBanner)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-500 to-[#FF453A] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        {publishingStory ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        <span>
                          {publishingStory ? 'Publicando no Story...' : 'Confirmar e publicar agora'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmStoryPublish(false)}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-[#181B23] text-xs text-zinc-300 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={!storySafety.ok || publishingStory}
                      onClick={() => {
                        setPreviewFormat('story');
                        setConfirmStoryPublish(true);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-500 to-[#FF453A] hover:brightness-105 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {storySafety.ok
                          ? 'Aprovar e publicar no Story (9:16)'
                          : 'Limite diário ou ajuste pendente'}
                      </span>
                    </button>
                  )}
                </div>

                <p className="text-[10px] text-zinc-500 leading-relaxed">
                  Usa a variável <strong className="text-zinc-300">IG_ACCESS_TOKEN</strong> salva
                  só no servidor da Vercel (nunca exposta no site). Lembrete: tokens da Meta
                  precisam ser renovados a cada 60 dias.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Alerts & Audit Row (Rule-based, Founder-only) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>Alertas do 01 ({ruleAlerts.length})</span>
            </h3>
            <span className="text-[11px] text-zinc-500">Só alerta · nunca bane sozinho</span>
          </div>

          {ruleAlerts.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Nenhuma denúncia, tentativa de passar WhatsApp/telefone no chat ou padrão suspeito
              encontrado nas últimas interações.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-[300px] overflow-y-auto pr-1">
              {ruleAlerts.map((al) => (
                <div key={al.id} className="py-3 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`font-semibold ${ALERT_COLOR[al.kind]}`}>
                      {ALERT_LABEL[al.kind]} · {al.title}
                    </span>
                    <span className="font-mono-num text-[11px] text-zinc-500">
                      {formatShortTime(al.createdAt)}
                    </span>
                  </div>
                  <p className="text-zinc-400 leading-relaxed">{al.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-[#38BDF8]" />
              <span>Histórico de auditoria do 01 ({auditEntries.length})</span>
            </h3>
            <span className="text-[11px] text-zinc-500">Tudo que o 01 fez</span>
          </div>

          {auditEntries.length === 0 ? (
            <p className="text-xs text-zinc-400">
              As ações diárias do 01 aparecerão aqui para você auditar com tranquilidade.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-[300px] overflow-y-auto pr-1">
              {auditEntries.map((entry) => (
                <div key={entry.id} className="py-3 space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-zinc-200">
                      {AUDIT_KIND_LABEL[entry.kind]} · {entry.action}
                    </span>
                    <span className="font-mono-num text-[11px] text-zinc-500">
                      {formatShortTime(entry.at)}
                    </span>
                  </div>
                  <p className="text-zinc-400 leading-relaxed">{entry.details}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* History Log */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-white">
            Histórico dos banners ({banners.length})
          </h3>
          <span className="text-[11px] text-zinc-500">
            Clique em um item para rever, editar resultados, baixar JPG ou copiar a legenda
          </span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {banners.map((item) => {
            const isSelected = activeBanner?.id === item.id;
            const spToday = item.newBlueByState?.SP ?? 0;
            const hasMetrics =
              item.metrics &&
              (item.metrics.comments > 0 || item.metrics.saves > 0 || item.metrics.clicks > 0);
            return (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(item.id);
                  }
                }}
                className={`py-3.5 px-3 -mx-3 rounded-xl flex flex-wrap items-center justify-between gap-3 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#181C26]' : 'hover:bg-[#161922]'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400">
                    <span className="font-mono-num text-zinc-200">
                      {formatDatePtBr(item.dateKey)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.themeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${STATUS_COLOR[item.status]}`}>
                      {STATUS_LABEL[item.status]}
                    </span>
                    {item.edited && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-zinc-300">Editado</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-zinc-400">Selo Azul SP: {spToday}</span>
                    {hasMetrics && item.metrics && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num text-emerald-400">
                          {item.metrics.comments} com. / {item.metrics.saves} salv. /{' '}
                          {item.metrics.clicks} cliq.
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-white truncate">
                    {item.headline}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDownloadJpg(item);
                    }}
                    className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#090A0D] hover:bg-[#222634] border border-white/10 text-xs text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF453A]" />
                    <span>JPG</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
