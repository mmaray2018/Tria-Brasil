import React from 'react';
import { Crown, Sparkles, X } from 'lucide-react';
import {
  FOUNDER_VIP_LIMIT,
  formatFounderVipExpiry,
  getFounderVipPhrase,
} from '../lib/founderVip';

interface FounderVipModalProps {
  isOpen: boolean;
  name: string;
  vipNumber?: number | null;
  expiresAt?: string | null;
  phrase?: string | null;
  onClose: () => void;
}

export const FounderVipModal: React.FC<FounderVipModalProps> = ({
  isOpen,
  name,
  vipNumber,
  expiresAt,
  phrase,
  onClose,
}) => {
  if (!isOpen) return null;

  const displayPhrase = (phrase && phrase.trim()) || getFounderVipPhrase(vipNumber);
  const expiryLabel = formatFounderVipExpiry(expiresAt);
  const badgeNumber = vipNumber ? `#${vipNumber} de ${FOUNDER_VIP_LIMIT}` : `Primeiros ${FOUNDER_VIP_LIMIT}`;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-tria-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="founder-vip-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#0F1117] border border-amber-400/40 shadow-[0_0_60px_-15px_rgba(245,158,11,0.45)] overflow-hidden animate-tria-sheet-up">
        <div
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-amber-500/20 via-yellow-400/5 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar mensagem VIP"
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative p-6 sm:p-7 space-y-5 text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/25 via-yellow-300/20 to-amber-600/25 border border-amber-300/60 flex items-center justify-center shadow-lg">
            <Crown className="w-9 h-9 text-amber-300 fill-amber-300/25" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Passaporte VIP Fundador · {badgeNumber}</span>
            </p>
            <h2
              id="founder-vip-modal-title"
              className="font-display text-2xl sm:text-[26px] font-extrabold text-white leading-tight"
            >
              Obrigado por acreditar desde o início, {name}!
            </h2>
          </div>

          <div className="rounded-2xl bg-[#161820] border border-amber-400/25 p-4 sm:p-5 space-y-2 text-left">
            <p className="text-[11px] font-semibold text-amber-300/90">
              Uma frase exclusiva para você:
            </p>
            <p className="text-sm sm:text-[15px] text-zinc-100 leading-relaxed font-medium">
              “{displayPhrase}”
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-left">
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">Seu benefício</p>
              <p className="text-xs font-bold text-amber-200 mt-0.5">1 ano 100% grátis</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">Válido até</p>
              <p className="text-xs font-bold text-white mt-0.5 font-mono-num">{expiryLabel}</p>
            </div>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            Seu símbolo dourado <strong className="text-amber-200">VIP Fundador</strong> já está
            visível no seu perfil em todo o app. Ele marca com orgulho quem ajudou a construir um
            espaço seguro, respeitoso e acolhedor no Brasil.
          </p>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] px-5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-[#0B0C10] font-display text-sm font-extrabold shadow-lg hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
          >
            Receber meu Passaporte VIP
          </button>
        </div>
      </div>
    </div>
  );
};
