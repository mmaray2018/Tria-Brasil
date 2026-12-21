import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Hash,
  Radar,
  Send,
  TrendingUp,
} from 'lucide-react';
import { AgentBannerRecord, BANNER_TEMPLATES, getTodayDateKey, loadLocalBanners } from '../lib/bannerAgent';

interface TrendRadarPanelProps {
  isFounder: boolean;
  onCreateBannerFromRadar: (topic: string) => void;
}

export const RADAR_TOPICS: string[] = [
  'trisal',
  'relacionamento aberto',
  'poliamor',
  'swing Brasil',
  'casal liberal',
  'ménage',
  'casal bi',
  'casal de mulheres',
  'casal de homens',
  'solteiros',
  'não-binário',
  'ciúmes',
  'acordo do casal',
  'primeira vez',
  'São Paulo SP',
];

export const RADAR_HASHTAGS: string[] = [
  '#trisal',
  '#trisalbrasil',
  '#relacionamentoaberto',
  '#poliamor',
  '#casalliberal',
  '#vidaliberal',
  '#swingbrasil',
  '#amorlivre',
  '#lgbtbrasil',
  '#saopaulo',
];

function inferTopicFromBanner(banner: AgentBannerRecord): string {
  const haystack = `${banner.themeLabel} ${banner.headline}`.toLowerCase();
  const direct = RADAR_TOPICS.find((t) => haystack.includes(t.toLowerCase()));
  if (direct) return direct;

  if (banner.templateNumber) {
    const tpl = BANNER_TEMPLATES.find((t) => t.templateNumber === banner.templateNumber);
    if (tpl) return tpl.topicTag;
  }
  return 'São Paulo SP';
}

export const TrendRadarPanel: React.FC<TrendRadarPanelProps> = ({
  isFounder,
  onCreateBannerFromRadar,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [banners] = useState<AgentBannerRecord[]>(() => loadLocalBanners());

  const ranking = useMemo(() => {
    const totals = new Map<
      string,
      { topic: string; posts: number; comments: number; saves: number; clicks: number; score: number }
    >();

    for (const topic of RADAR_TOPICS) {
      totals.set(topic, { topic, posts: 0, comments: 0, saves: 0, clicks: 0, score: 0 });
    }

    for (const banner of banners) {
      const topic = inferTopicFromBanner(banner);
      const entry = totals.get(topic);
      if (!entry) continue;
      entry.posts += 1;
      const c = banner.metrics?.comments ?? 0;
      const s = banner.metrics?.saves ?? 0;
      const k = banner.metrics?.clicks ?? 0;
      entry.comments += c;
      entry.saves += s;
      entry.clicks += k;
      // Comments weigh highest as requested so 01 prioritizes engagement conversations
      entry.score += c * 3 + s * 2 + k * 2;
    }

    return Array.from(totals.values()).sort(
      (a, b) => b.score - a.score || b.posts - a.posts || a.topic.localeCompare(b.topic)
    );
  }, [banners]);

  const suggestedTopic = useMemo(() => {
    const topWithScore = ranking.find((r) => r.score > 0);
    if (topWithScore) return topWithScore.topic;
    const todaySeed = Number(getTodayDateKey().replace(/-/g, '')) || 0;
    return RADAR_TOPICS[todaySeed % RADAR_TOPICS.length];
  }, [ranking]);

  if (!isFounder) return null;

  const handleCopy = async (key: string, text: string) => {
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
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const hasAnyMetrics = ranking.some((r) => r.score > 0);

  return (
    <div className="space-y-6">
      {/* Header / Daily Suggestion Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <Radar className="w-4 h-4 text-[#FF453A]" />
            <span className="font-semibold text-white">Radar de Tendências · Exclusivo do Fundador</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400 font-medium">R$ 0 · sem scraping</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
            Sugestão do dia: <span className="text-[#38BDF8]">{suggestedTopic}</span>
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {hasAnyMetrics
              ? 'Calculada automaticamente pelos números reais que você salvou nos banners postados (comentários têm maior peso).'
              : 'Escolha um assunto ou use a sugestão do dia para mandar um banner original direto para a fila de aprovação do 01.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onCreateBannerFromRadar(suggestedTopic)}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Mandar para fila do 01</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 15 Official Topics & Manual Ranking */}
        <div className="lg:col-span-8 p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>15 temas oficiais e ranking real ({RADAR_TOPICS.length})</span>
            </h3>
            <span className="text-[11px] text-zinc-500">
              Clique em um tema para enviar rascunho ao 01
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {ranking.map((item, idx) => (
              <div
                key={item.topic}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex items-center gap-3">
                  <span className="font-mono-num text-[11px] text-zinc-500 w-5 text-right shrink-0">
                    {idx + 1}.
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{item.topic}</p>
                    <p className="text-[11px] text-zinc-400 font-mono-num">
                      {item.posts} post(s) · {item.comments} com. · {item.saves} salv. ·{' '}
                      {item.clicks} cliq.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onCreateBannerFromRadar(item.topic)}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#090A0D] hover:bg-[#1E222E] border border-white/10 text-zinc-200 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="w-3 h-3 text-[#FF453A]" />
                  <span>Mandar para fila do 01</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* 10 Reference Hashtags + Free vs Paid Note */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                <Hash className="w-4 h-4 text-[#38BDF8]" />
                <span>10 hashtags de referência</span>
              </h3>
              <button
                type="button"
                onClick={() => void handleCopy('all_tags', RADAR_HASHTAGS.join(' '))}
                className="text-xs font-medium text-[#38BDF8] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'all_tags' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copiadas</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar todas</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {RADAR_HASHTAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => void handleCopy(tag, tag)}
                  className="w-full min-h-[36px] px-3 py-1.5 rounded-lg bg-[#090A0D] hover:bg-[#1A1E27] border border-white/[0.07] text-left flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer"
                >
                  <span className="font-mono-num">{tag}</span>
                  {copiedKey === tag ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2.5 text-xs text-zinc-400 leading-relaxed">
            <p className="font-display font-bold text-white">Orçamento Zero · Transparência</p>
            <p>
              <strong className="text-emerald-400">Grátis agora:</strong> 15 temas oficiais, 10
              hashtags com 1 toque, ranking pelos seus próprios números salvos nos banners e envio
              direto para a fila do 01.
            </p>
            <p>
              <strong className="text-zinc-200">Futuro (opcional, se tiver verba):</strong> leitura
              automática de tendências externas via API oficial do Instagram / Meta.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
