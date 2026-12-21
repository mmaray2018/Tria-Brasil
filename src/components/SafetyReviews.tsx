import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, Star } from 'lucide-react';
import { SAFETY_HIGHLIGHT_OPTIONS } from '../data/brazilData';
import { MatchRecord, Profile, SafetyReview, UserSession } from '../types';

interface SafetyReviewsProps {
  profiles: Profile[];
  matches: MatchRecord[];
  blockedIds?: string[];
  reviews: SafetyReview[];
  session: UserSession;
  initialTargetProfileId: string | null;
  onAddReview: (review: Omit<SafetyReview, 'id' | 'createdAt'>) => void;
}

export function isMatchEligibleForReview(match: MatchRecord, blockedIds: string[] = []): boolean {
  if (blockedIds.includes(match.profileId)) return false;
  const hasMyMessage = match.messages.some((m) => m.sender === 'me');
  const hasTheirMessage = match.messages.some((m) => m.sender === 'them');
  return hasMyMessage && hasTheirMessage;
}

export const SafetyReviews: React.FC<SafetyReviewsProps> = ({
  profiles,
  matches,
  blockedIds = [],
  reviews,
  session,
  initialTargetProfileId,
  onAddReview,
}) => {
  const eligibleProfileIds = new Set(
    matches
      .filter((m) => isMatchEligibleForReview(m, blockedIds))
      .map((m) => m.profileId)
  );
  const reviewableProfiles = profiles.filter((p) => eligibleProfileIds.has(p.id));

  const validInitialTarget =
    initialTargetProfileId && eligibleProfileIds.has(initialTargetProfileId)
      ? initialTargetProfileId
      : reviewableProfiles[0]?.id || '';

  const [filterTargetId, setFilterTargetId] = useState<string>(
    initialTargetProfileId || 'ALL'
  );
  const [targetId, setTargetId] = useState<string>(validInitialTarget);
  const [consentScore, setConsentScore] = useState(5);
  const [photoScore, setPhotoScore] = useState(5);
  const [discretionScore, setDiscretionScore] = useState(5);
  const [comment, setComment] = useState('');
  const [highlights, setHighlights] = useState<string[]>([
    'Limites 100% respeitados',
    'Discrição absoluta',
  ]);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [blockedNotice, setBlockedNotice] = useState<string | null>(null);

  const selectedTargetId = eligibleProfileIds.has(targetId)
    ? targetId
    : reviewableProfiles[0]?.id || '';

  const toggleHighlight = (item: string) => {
    setHighlights((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBlockedNotice(null);
    if (!eligibleProfileIds.has(selectedTargetId)) {
      setBlockedNotice(
        'Você só pode avaliar perfis com quem deu match mútuo e conversou no chat.'
      );
      return;
    }
    const target = reviewableProfiles.find((p) => p.id === selectedTargetId);
    if (!target || !comment.trim()) return;

    onAddReview({
      targetProfileId: target.id,
      targetName: target.name,
      authorName: session.name,
      authorType: session.type,
      authorCity: `${session.city}, ${session.state}`,
      consentScore,
      photoAccuracyScore: photoScore,
      discretionScore,
      comment: comment.trim(),
      highlights: highlights.length > 0 ? highlights : ['Limites 100% respeitados'],
      verifiedInteraction: true,
    });

    setComment('');
    setSubmittedNotice(true);
    setFilterTargetId(target.id);
    window.setTimeout(() => setSubmittedNotice(false), 3500);
  };

  const filteredReviews =
    filterTargetId === 'ALL'
      ? reviews
      : reviews.filter((r) => r.targetProfileId === filterTargetId);

  const renderScoreButtons = (
    label: string,
    value: number,
    onChange: (n: number) => void
  ) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-300 font-medium">{label}</span>
        <span className="font-mono-num text-white font-semibold">{value}.0 / 5.0</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`min-h-[40px] rounded-lg font-mono-num text-xs font-semibold border transition-colors cursor-pointer ${
              value === n
                ? 'bg-[#FF453A] border-[#FF453A] text-white'
                : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Submit Safety Review Form */}
        <div className="lg:col-span-5">
          <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Registrar avaliação de segurança
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Avaliações reais protegem toda a comunidade brasileira contra perfis falsos e
                  quebras de acordo. Só é possível avaliar matches com conversa no chat.
                </p>
              </div>
            </div>

            {reviewableProfiles.length === 0 ? (
              <div className="p-5 rounded-xl bg-[#090A0D] border border-white/[0.08] text-sm text-zinc-300 leading-relaxed">
                Você ainda não tem matches para avaliar. Quando der match e conversar, a avaliação
                aparece aqui.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="rev-target"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Perfil avaliado (apenas matches com conversa)
                  </label>
                  <select
                    id="rev-target"
                    value={selectedTargetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none"
                  >
                    {reviewableProfiles.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#12141A]">
                        {p.name} ({p.city}, {p.state})
                      </option>
                    ))}
                  </select>
                </div>

                {renderScoreButtons('Respeito & Consentimento', consentScore, setConsentScore)}
                {renderScoreButtons('Fidelidade às Fotos', photoScore, setPhotoScore)}
                {renderScoreButtons('Discrição & Sigilo', discretionScore, setDiscretionScore)}

                <div>
                  <span className="block text-xs font-medium text-zinc-300 mb-2">
                    Pontos observados
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SAFETY_HIGHLIGHT_OPTIONS.map((item) => {
                      const active = highlights.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleHighlight(item)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300'
                              : 'bg-[#090A0D] border-white/10 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rev-comment"
                    className="block text-xs font-medium text-zinc-300 mb-1.5"
                  >
                    Relato objetivo da experiência
                  </label>
                  <textarea
                    id="rev-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Conte como foi a comunicação, pontualidade, respeito aos limites e discrição."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#090A0D] border border-white/10 focus:border-[#FF453A] text-white text-sm focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!comment.trim() || !selectedTargetId}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] disabled:bg-[#232630] disabled:text-zinc-500 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Publicar avaliação verificada
                </button>

                {blockedNotice && (
                  <p role="alert" className="text-xs text-[#FF6961]">
                    {blockedNotice}
                  </p>
                )}

                {submittedNotice && (
                  <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Avaliação registrada e nota de confiança atualizada no perfil.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        {/* Right: Community Safety Ledger */}
        <div className="lg:col-span-7 space-y-5">
          <div className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Mural de Credibilidade Brasil
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
                {filteredReviews.length} avaliações auditadas por interação real
              </p>
            </div>

            <select
              aria-label="Filtrar avaliações por perfil"
              value={filterTargetId}
              onChange={(e) => setFilterTargetId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#090A0D] border border-white/10 text-white text-xs sm:text-sm focus:border-[#FF453A] focus:outline-none"
            >
              <option value="ALL" className="bg-[#12141A]">
                Todos os perfis ({reviews.length})
              </option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#12141A]">
                  {p.name} · {p.safety.overall.toFixed(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            {filteredReviews.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#12141A] border border-white/[0.08] text-center space-y-2">
                <p className="font-display text-base font-semibold text-white">
                  Nenhuma avaliação real registrada ainda
                </p>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
                  Assim que houver interações reais na comunidade, as notas de consentimento,
                  fidelidade às fotos e discrição aparecerão aqui.
                </p>
              </div>
            ) : filteredReviews.map((rev) => {
              const avg = (
                (rev.consentScore + rev.photoAccuracyScore + rev.discretionScore) /
                3
              ).toFixed(1);
              return (
                <article
                  key={rev.id}
                  className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-zinc-400">
                        Para <strong className="text-white">{rev.targetName}</strong> ·{' '}
                        {rev.createdAt}
                      </p>
                      <p className="text-sm font-medium text-zinc-200 mt-0.5">
                        Por {rev.authorName} · {rev.authorType} · {rev.authorCity}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-white">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      <span>{avg}</span>
                    </div>
                  </div>

                  <p className="text-sm text-zinc-200 leading-relaxed">"{rev.comment}"</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 pt-1">
                    <span className="font-mono-num">
                      Consentimento {rev.consentScore.toFixed(1)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      Fotos {rev.photoAccuracyScore.toFixed(1)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      Discrição {rev.discretionScore.toFixed(1)}
                    </span>
                  </div>

                  <p className="text-xs text-emerald-400 pt-1">
                    {rev.highlights.join(' · ')}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
