import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  EyeOff,
  HeartHandshake,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { LegalModal, LegalTab } from './LegalModal';
import { VerifiedBadge } from './VerifiedBadge';

export const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/FslYYbs8NemJDqrdKflyGu';

interface AboutPageProps {
  onBackToApp: () => void;
  isLoggedIn?: boolean;
}

const CONNECTION_FORMATS = [
  {
    title: 'Casais H+M, M+M e H+H',
    description:
      'Espaços separados e claros para cada formato de casal encontrar pessoas com o mesmo momento, respeito e sintonia.',
  },
  {
    title: 'Trisais (em V ou triângulo)',
    description:
      'No formato em “V”, uma pessoa se relaciona com duas que não se envolvem entre si; no “triângulo”, as três se envolvem mutuamente. Aqui, todos os acordos são conversados antes.',
  },
  {
    title: 'Solteiras, solteiros e não-binários',
    description:
      'Para quem deseja conhecer casais, trisais ou novas conexões adultas consensuais sem exposição desnecessária.',
  },
];

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    accent: 'text-[#38BDF8]',
    title: 'Selo Azul ao vivo',
    description:
      'Verificação facial rápida sem pedir RG ou CNH e sem manter a selfie arquivada após aprovação.',
  },
  {
    icon: EyeOff,
    accent: 'text-[#FF5864]',
    title: 'Modo Discreto nativo',
    description:
      'Suas fotos podem ficar protegidas até existir Match mútuo confirmado entre vocês.',
  },
  {
    icon: Smartphone,
    accent: 'text-emerald-400',
    title: 'Ícone Camuflado',
    description:
      'No navegador, você pode escolher instalar o app com visual neutro (Calculadora, Notas, Clima, Treino ou Compras) e alertas discretos.',
  },
  {
    icon: MapPin,
    accent: 'text-amber-300',
    title: 'Localização aproximada (LGPD)',
    description:
      'Usamos apenas região aproximada para reforçar a segurança da comunidade no Brasil — nunca seu endereço exato.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({
  onBackToApp,
  isLoggedIn = false,
}) => {
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F4F4F5] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#090A0D]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToApp}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">
              Trisal <span className="text-[#FF5864]">Brasil</span>
            </span>
            <VerifiedBadge label="" size="sm" />
          </button>

          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#161920] hover:bg-[#1E222B] border border-white/10 text-xs sm:text-sm font-medium text-zinc-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 text-[#FF5864]" />
            <span>{isLoggedIn ? 'Voltar ao app' : 'Entrar no app'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-16 space-y-14">
        {/* Hero */}
        <section className="space-y-5 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#12141A] border border-white/10 text-xs font-medium text-zinc-300">
            <MapPin className="w-3.5 h-3.5 text-[#FF5864]" />
            <span>Comunidade 18+ consensual · Destaque inicial em São Paulo · Aberto ao Brasil</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.08] text-balance">
            Liberdade afetiva, respeito e discrição real para conexões a dois ou a três.
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
            O <strong className="text-white">Trisal Brasil</strong> nasceu para oferecer um espaço
            adulto brasileiro, organizado e seguro — sem anúncios invasivos e sem expor sua vida
            íntima. Começamos o destaque regional em <strong className="text-white">São Paulo</strong>,
            mas pessoas de qualquer estado do Brasil podem participar.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToApp}
              className="min-h-[48px] px-5 py-3 rounded-xl tria-gradient text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer hover:opacity-95 transition-opacity"
            >
              <span>{isLoggedIn ? 'Abrir minha conta' : 'Começar grátis no app'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400" />
              <span>Entrar na comunidade WhatsApp</span>
            </a>
          </div>
        </section>

        {/* How Connections Work */}
        <section className="space-y-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-[#FF5864] inline-flex items-center gap-1.5">
              <HeartHandshake className="w-4 h-4" />
              <span>Consentimento em primeiro lugar</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Cada formato de conexão tem o seu espaço
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Relacionamentos não monogâmicos saudáveis dependem de conversa aberta, limites claros
              e reciprocidade — nunca de pressão.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CONNECTION_FORMATS.map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2.5"
              >
                <div className="inline-flex items-center gap-2 text-white font-display font-bold text-base">
                  <Users className="w-4 h-4 text-[#FF5864] shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Security & Privacy Differentiators */}
        <section className="space-y-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Privacidade e segurança</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Pensado para quem valoriza discrição
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="p-6 rounded-2xl bg-[#12141A] border border-white/[0.08] space-y-2"
                >
                  <div className="flex items-center gap-2.5 text-white font-semibold text-sm">
                    <Icon className={`w-4 h-4 shrink-0 ${pillar.accent}`} />
                    <span>{pillar.title}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Official Community Card (WhatsApp now, ready for Telegram & Facebook later) */}
        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#121A17] via-[#12141A] to-[#191015] border border-emerald-500/25 space-y-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-400">Canal oficial da comunidade</p>
            <h2 className="font-display text-2xl font-bold text-white">
              Participe do nosso grupo no WhatsApp
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Troque ideias com quem acompanha o crescimento do Trisal Brasil, receba novidades do
              beta gratuito e ajude a construir uma comunidade respeitosa desde o começo.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#07130E] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Abrir grupo no WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={onBackToApp}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-100 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Prefiro conversar no app privado</span>
            </button>
          </div>

          <p className="text-[11px] sm:text-xs text-zinc-400 leading-relaxed pt-3 border-t border-white/[0.08]">
            <strong className="text-zinc-200">Aviso de discrição:</strong> ao entrar em um grupo do
            WhatsApp, seu número de telefone pode ficar visível para outros participantes. Se você
            preferir sigilo total, use apenas o chat privado dentro do{' '}
            <strong className="text-zinc-200">Trisal Brasil</strong>.
          </p>
        </section>

        {/* Bottom Note */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-white/[0.08] text-xs text-zinc-400">
          <p className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Uso exclusivo para maiores de 18 anos no Brasil · Respeito e consentimento sempre.</span>
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setLegalTab('privacy')}
              className="text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Privacidade (LGPD)
            </button>
            <button
              type="button"
              onClick={() => setLegalTab('terms')}
              className="text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Termos de Uso
            </button>
          </div>
        </section>
      </main>

      <LegalModal isOpen={legalTab !== null} initialTab={legalTab ?? 'privacy'} onClose={() => setLegalTab(null)} />
    </div>
  );
};
