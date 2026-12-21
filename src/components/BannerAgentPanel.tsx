import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Loader2,
  Megaphone,
  RefreshCw,
  Send,
  Share2,
  XCircle,
} from 'lucide-react';
import mascot01Img from '../assets/images/tria_agent_mascot_1797836556295.jpg';
import {
  AgentBannerRecord,
  BannerStatus,
  buildBannerFromTemplate,
  downloadBannerJpg,
  formatDatePtBr,
  generateCanalSpNotice,
  getTodayDateKey,
  loadLocalBanners,
  pickNextTemplateIndex,
  renderBannerToJpgBlob,
  saveLocalBanners,
} from '../lib/bannerAgent';
import { fetchFounderBanners, upsertFounderBanner } from '../lib/supabase';
import { AdminProfileRow } from '../types';

interface BannerAgentPanelProps {
  isFounder: boolean;
  profiles: AdminProfileRow[];
  pendingSelfiesCount?: number;
  openSecurityCount?: number;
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [editingCaption, setEditingCaption] = useState(false);
  const [captionDraft, setCaptionDraft] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dbSynced, setDbSynced] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const persistBanner = useCallback(async (record: AgentBannerRecord, all: AgentBannerRecord[]) => {
    saveLocalBanners(all);
    const { ok } = await upsertFounderBanner(record);
    if (ok) setDbSynced(true);
  }, []);

  // Load queue & auto-create today's waiting banner if none exists yet
  useEffect(() => {
    if (!isFounder) return;
    let active = true;

    const init = async () => {
      setLoading(true);
      const local = loadLocalBanners();
      const remote = await fetchFounderBanners();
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

      const hasToday = merged.some((b) => b.dateKey === todayKey);
      if (!hasToday) {
        const nextIdx = pickNextTemplateIndex(merged, todayKey);
        const fresh = buildBannerFromTemplate(nextIdx, todayKey, todayBlueByState);
        merged = [fresh, ...merged];
        saveLocalBanners(merged);
        void upsertFounderBanner(fresh).then((r) => {
          if (active && r.ok) setDbSynced(true);
        });
      }

      setBanners(merged);
      setSelectedId((prev) => prev || merged[0]?.id || null);
      setLoading(false);
    };

    void init();
    return () => {
      active = false;
    };
    // Intentionally run once per founder load/day so edits aren't overwritten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFounder, todayKey]);

  const activeBanner = useMemo(
    () => banners.find((b) => b.id === selectedId) || banners[0] || null,
    [banners, selectedId]
  );

  // Sync preview JPG URL whenever active banner changes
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

    void renderBannerToJpgBlob(activeBanner)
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
  }, [activeBanner?.id, activeBanner?.headline, activeBanner?.artKey]);

  if (!isFounder) return null;

  const stats = {
    aguardando: banners.filter((b) => b.status === 'aguardando').length,
    aprovado: banners.filter((b) => b.status === 'aprovado').length,
    rejeitado: banners.filter((b) => b.status === 'rejeitado').length,
    postado: banners.filter((b) => b.status === 'postado').length,
  };

  const updateActive = (updater: (b: AgentBannerRecord) => AgentBannerRecord, msg: string) => {
    if (!activeBanner) return;
    const updated = updater(activeBanner);
    const nextList = banners.map((b) => (b.id === updated.id ? updated : b));
    setBanners(nextList);
    void persistBanner(updated, nextList);
    flash(msg);
  };

  const handleApprove = () => {
    updateActive(
      (b) => ({
        ...b,
        status: 'aprovado',
        approvedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        newBlueByState: { ...todayBlueByState },
        canalSpNotice: generateCanalSpNotice(todayBlueByState),
      }),
      'Banner aprovado! Baixe o JPG e copie a legenda para postar manualmente.'
    );
  };

  const handleReject = () => {
    updateActive(
      (b) => ({
        ...b,
        status: 'rejeitado',
        rejectedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
      'Banner rejeitado e salvo no histórico.'
    );
  };

  const handleMarkPosted = () => {
    updateActive(
      (b) => ({
        ...b,
        status: 'postado',
        postedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
      'Registrado como postado manualmente.'
    );
  };

  const handleSaveCaption = () => {
    const clean = captionDraft.trim();
    if (!clean) return;
    updateActive(
      (b) => ({
        ...b,
        caption: clean,
        edited: clean !== b.originalCaption,
        updatedAt: new Date().toISOString(),
      }),
      'Legenda atualizada e salva.'
    );
    setEditingCaption(false);
  };

  const handleRequestAnother = () => {
    const nextIdx = pickNextTemplateIndex(banners, todayKey);
    const fresh = buildBannerFromTemplate(nextIdx, todayKey, todayBlueByState);
    const nextList = [fresh, ...banners];
    setBanners(nextList);
    setSelectedId(fresh.id);
    void persistBanner(fresh, nextList);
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
            title: `TRÍA Brasil · ${record.themeLabel}`,
            text: record.caption,
          });
          flash('Legenda copiada! No Instagram, toque em Colar e publique.');
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            flash('Legenda continua copiada. Pode tentar enviar novamente quando quiser.');
            return;
          }
          // Fall through to safe download fallback
        }
      }

      // Desktop / unsupported browser fallback: download JPG + keep caption copied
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
                alt="01 — Agente exclusivo do Painel do Fundador TRÍA Brasil"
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
                Oi, fundador! Separei o banner de hoje e só faço qualquer coisa com o seu OK — nunca
                posto sozinho.
                {dbSynced
                  ? ' Histórico sincronizado na nuvem.'
                  : ' Backup local ativo neste aparelho.'}
              </p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Resumo real do app: <strong className="text-white">{pendingSelfiesCount}</strong>{' '}
                selfie(s) em análise · <strong className="text-white">{openSecurityCount}</strong>{' '}
                alerta(s) de segurança aberto(s)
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
          {/* Left: Instagram 4:5 Preview */}
          <div className="lg:col-span-5 space-y-3">
            <div className="aspect-[4/5] w-full max-w-[380px] mx-auto rounded-2xl overflow-hidden bg-[#090A0D] border border-white/10 flex items-center justify-center">
              {previewLoading ? (
                <div className="flex flex-col items-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-6 h-6 animate-spin text-[#FF453A]" />
                  <span>Gerando prévia 4:5...</span>
                </div>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Prévia Instagram 4:5 - ${activeBanner.themeLabel}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-zinc-500">Prévia indisponível</span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 text-center">
              Prévia fiel do Instagram 4:5 · Exporta em JPG 1080×1350 · Sem fotos reais de usuários
            </p>
          </div>

          {/* Right: Metadata, Caption Editor, Canal SP Notice, Actions */}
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

            {/* Canal SP Generated Notice */}
            <div className="space-y-2 p-4 rounded-xl bg-[#090A0D] border border-white/[0.07]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                  <Megaphone className="w-3.5 h-3.5 text-[#FF453A]" />
                  <span>Aviso do Canal SP (número oculto · dados reais)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      'canal_sp',
                      generateCanalSpNotice(todayBlueByState),
                      'Aviso do Canal SP'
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
              <p className="text-xs text-zinc-400 leading-relaxed">
                {generateCanalSpNotice(todayBlueByState)}
              </p>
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
                  <span>{downloading ? 'Gerando JPG...' : 'Baixar JPG 1080×1350'}</span>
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
          </div>
        </div>
      )}

      {/* History Log */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-white">
            Histórico dos banners ({banners.length})
          </h3>
          <span className="text-[11px] text-zinc-500">
            Clique em um item para rever, baixar JPG ou copiar a legenda
          </span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {banners.map((item) => {
            const isSelected = activeBanner?.id === item.id;
            const spToday = item.newBlueByState?.SP ?? 0;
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
