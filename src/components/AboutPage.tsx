import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  EyeOff,
  MessageCircle,
  Send,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ChristmasWreathBow } from './ChristmasWreathBow';
import { LegalModal, LegalTab } from './LegalModal';

export const WHATSAPP_COMMUNITY_URL = 'https://chat.whatsapp.com/FD07QEijSK54L4O23ANr6a?s=cl&p=a&iam=2';
export const TELEGRAM_CHANNEL_URL = 'https://t.me/trisalbrasil';

const EMBLEM_IMAGE_URL = '/src/assets/images/about_trisal_emblem_1798067076655.jpg';
const WHATSAPP_COUPLE_IMAGE_URL = '/src/assets/images/about_whatsapp_couple_1798067078535.jpg';
const TRIO_BANNER_IMAGE_URL = '/src/assets/images/about_app_trio_banner_1798067078676.jpg';

interface AboutPageProps {
  onBackToApp: () => void;
  isLoggedIn?: boolean;
}

const PRINCIPLES = [
  {
    title: 'Respeito',
    description:
      'Toda conexão começa com conversa clara, limites combinados e consentimento entre todas as pessoas envolvidas.',
  },
  {
    title: 'Discrição',
    description:
      'Sua vida íntima pertence a você. Fotos protegidas antes do match, ícone camuflado e notificações neutras protegem sua rotina.',
  },
  {
    title: 'Segurança',
    description:
      'Selo Azul com verificação facial ao vivo, localização aproximada no Brasil e avaliações reais da comunidade após encontros.',
  },
  {
    title: 'Convivência',
    description:
      'Todas as formas de amar são bem-vindas. Preconceito aqui é banimento — assim como pornografia explícita, assédio ou perfis falsos.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({
  onBackToApp,
  isLoggedIn = false,
}) => {
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#07080B] text-[#F4F4F5] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#07080B]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={onBackToApp}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2"
          >
            <ChristmasWreathBow size="sm" />
            <span>
              Trisal <span className="text-[#FF5864]">Brasil</span>
            </span>
          </button>

          <nav
            aria-label="Navegação da página sobre"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
          >
            <button
              type="button"
              onClick={() => scrollToSection('inicio')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('oferecemos')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              O projeto
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('comunidade')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Comunidade
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('principios')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Princípios
            </button>
          </nav>

          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[40px] px-4 py-2 rounded-full tria-gradient text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 cursor-pointer"
          >
            {isLoggedIn ? 'Voltar ao app' : 'Entrar no app'}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section
          id="inicio"
          className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs sm:text-sm text-zinc-400">
                18+ consensual
                <span className="mx-2 text-zinc-600" aria-hidden="true">·</span>
                Exclusivo Brasil, sem distinção
                <span className="mx-2 text-zinc-600" aria-hidden="true">·</span>
                Todos os estados
              </p>

              <h1
                className="font-display font-extrabold text-white tracking-tight leading-[1.06] text-balance"
                style={{ fontSize: 'clamp(2.3rem, 4.4vw, 3.85rem)' }}
              >
                Uma comunidade para quem vive conexões a dois ou a três.
              </h1>

              <p className="text-base text-zinc-300 leading-relaxed max-w-xl">
                O Trisal Brasil conecta casais H+M, M+M, H+H, trisais, solteiras, solteiros e
                pessoas não-binárias em um espaço livre, respeitoso e pensado desde o início para
                proteger a sua privacidade.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onBackToApp}
                  className="min-h-[48px] px-6 py-3 rounded-full tria-gradient text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isLoggedIn ? 'Abrir minha conta' : 'Começar grátis no app'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('comunidade')}
                  className="min-h-[48px] px-2 py-3 text-sm font-semibold text-zinc-200 hover:text-white inline-flex items-center gap-1.5 underline underline-offset-4 decoration-[#FF5864]/60 hover:decoration-[#FF5864] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Conhecer a comunidade</span>
                  <ArrowUpRight className="w-4 h-4 text-[#FF5864]" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center">
              <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="absolute inset-10 rounded-full bg-gradient-to-tr from-[#FD297B]/20 via-[#FF5864]/15 to-transparent blur-3xl pointer-events-none"
                />
                {!failedImages.emblem ? (
                  <img
                    src={EMBLEM_IMAGE_URL}
                    alt="Emblema tridimensional do Trisal Brasil com três anéis entrelaçados em tom rosa e coral"
                    referrerPolicy="no-referrer"
                    onError={() => markFailed('emblem')}
                    className="relative w-full h-full object-contain rounded-3xl mix-blend-lighten select-none"
                  />
                ) : (
                  <div className="relative w-72 h-72 rounded-full border-2 border-[#FF5864]/40 bg-gradient-to-br from-[#2B0F1A] to-[#07080B] flex items-center justify-center">
                    <span className="font-display text-3xl font-extrabold text-white">TB</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Editorial Quem somos */}
          <div className="mt-16 sm:mt-24 pt-12 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-start">
            <div className="md:col-span-4 space-y-2.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Quem somos
              </h2>
              <div className="h-[2px] w-28 bg-gradient-to-r from-[#FD297B] to-[#FF655B]" />
            </div>
            <div className="md:col-span-8 space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
              <p>
                Somos uma plataforma digital brasileira independente criada para facilitar encontros
                reais com honestidade, equilíbrio e sigilo — sem anúncios invasivos e sem transformar
                privacidade em recurso pago.
              </p>
              <p className="text-zinc-400">
                Seja em formato em “V” (uma pessoa se relacionando com duas que não se envolvem entre
                si), em “triângulo” (os três mutuamente) ou em casais abertos, aqui os acordos e
                limites vêm sempre antes da conversa.
              </p>
            </div>
          </div>
        </section>

        {/* 01 / 02 / 03 Offerings */}
        <section
          id="oferecemos"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 border-t border-white/[0.07]"
        >
          <div className="space-y-2.5 mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              O que oferecemos
            </h2>
            <div className="h-[2px] w-28 bg-gradient-to-r from-[#FD297B] to-[#FF655B]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-7 rounded-2xl bg-[#0F1117] border border-white/[0.08] flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="font-mono-num text-sm font-semibold text-[#FF5864]">01</p>
                <h3 className="font-display text-xl font-bold text-white">Aplicativo privado</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Perfis separados por formato (Casais H+M, M+M, H+H, Trisais e Solteiros), chat
                  privado após match mútuo e verificação facial Selo Azul.
                </p>
              </div>
              <button
                type="button"
                onClick={onBackToApp}
                className="text-sm font-semibold text-[#FF5864] hover:text-[#FF8A80] inline-flex items-center gap-1.5 w-fit cursor-pointer transition-colors"
              >
                <span>Entrar no app</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="p-7 rounded-2xl bg-[#0F1117] border border-white/[0.08] flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="font-mono-num text-sm font-semibold text-[#FF5864]">02</p>
                <h3 className="font-display text-xl font-bold text-white">Canais da comunidade</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Grupo gratuito no WhatsApp e canal oficial no Telegram para acompanhar novidades,
                  trocar experiências com respeito e participar do beta no Brasil.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <a
                  href={WHATSAPP_COMMUNITY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 w-fit transition-colors"
                >
                  <span>WhatsApp</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-[#38BDF8] hover:text-sky-300 inline-flex items-center gap-1.5 w-fit transition-colors"
                >
                  <span>Telegram</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="p-7 rounded-2xl bg-[#0F1117] border border-white/[0.08] flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="font-mono-num text-sm font-semibold text-[#FF5864]">03</p>
                <h3 className="font-display text-xl font-bold text-white">Discrição de verdade</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Fotos desfocadas até o match no Modo Discreto, Ícone Camuflado no celular e
                  notificações neutras sem expor o nome do app.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('principios')}
                className="text-sm font-semibold text-[#FF5864] hover:text-[#FF8A80] inline-flex items-center gap-1.5 w-fit cursor-pointer transition-colors"
              >
                <span>Ver princípios</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Visual Showcase Cards (Community + Full Trio App Banner) */}
        <section
          id="comunidade"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Emerald WhatsApp Showcase Card */}
            <article className="relative rounded-3xl overflow-hidden bg-[#0E1A15] border border-emerald-500/25 min-h-[340px] flex flex-col justify-end">
              {!failedImages.couple ? (
                <img
                  src={WHATSAPP_COUPLE_IMAGE_URL}
                  alt="Casal brasileiro sorrindo junto em ambiente acolhedor e discreto"
                  referrerPolicy="no-referrer"
                  onError={() => markFailed('couple')}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#0F2A1F] via-[#0B1713] to-[#07080B]" />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#06120D] via-[#06120D]/80 to-[#06120D]/20"
              />
              <div className="relative p-7 sm:p-9 space-y-4">
                <p className="text-xs font-semibold text-emerald-300">
                  Gratuito · Comunidade aberta
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                  Grupo de WhatsApp Trisal Brasil
                </h3>
                <p className="text-sm text-zinc-200 leading-relaxed max-w-lg">
                  Casais, trisais e solteiros conversando com respeito e sem pornografia.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <a
                    href={WHATSAPP_COMMUNITY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#05140D] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Entrar no grupo</span>
                  </a>
                </div>
                <p className="text-[11px] text-zinc-300/90 leading-relaxed max-w-lg">
                  Aviso de discrição: no grupo do WhatsApp, seu número de telefone pode ficar visível
                  para os participantes. Para sigilo total, use o canal do Telegram ou o chat do app.
                </p>
              </div>
            </article>

            {/* Sky-Blue Telegram Channel Showcase Card */}
            <article className="relative rounded-3xl overflow-hidden bg-[#08131E] border border-sky-400/25 min-h-[340px] flex flex-col justify-between">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#38BDF8]/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-sky-600/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-7 right-7 w-14 h-14 rounded-2xl bg-[#38BDF8]/12 border border-[#38BDF8]/25 flex items-center justify-center"
              >
                <Send className="w-6 h-6 text-[#38BDF8] -rotate-6" />
              </div>

              <div className="relative p-7 sm:p-9 space-y-2">
                <p className="text-xs font-semibold text-[#38BDF8]">
                  Canal oficial · Número oculto
                </p>
                <p className="font-mono-num text-xs text-sky-200/80">@trisalbrasil</p>
              </div>

              <div className="relative p-7 sm:p-9 pt-0 space-y-4">
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
                  Canal no Telegram Trisal Brasil
                </h3>
                <p className="text-sm text-zinc-200 leading-relaxed max-w-lg">
                  Acompanhe avisos do app, novidades do beta em todo o Brasil e convites com máxima
                  privacidade — sem spam e sem expor seu contato.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <a
                    href={TELEGRAM_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#38BDF8] hover:bg-sky-300 text-[#06131E] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>Entrar no canal</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </a>
                </div>
                <p className="text-[11px] text-sky-100/75 leading-relaxed max-w-lg">
                  Sigilo no canal: ninguém vê seu nome, foto ou número de telefone na lista de
                  inscritos.
                </p>
              </div>
            </article>
          </div>

          {/* Discreet Protection Strip */}
          <div className="rounded-3xl bg-[#101219] border border-white/[0.08] p-7 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#38BDF8]">Proteção em cada aparelho</p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Privacidade que funciona fora da tela também
                </h3>
              </div>
              <p className="text-xs text-zinc-400">
                Em breve também no Facebook.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-1 text-sm text-zinc-300">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
                <span>Selo Azul facial ao vivo, sem pedir RG ou CNH.</span>
              </div>
              <div className="flex items-start gap-3">
                <EyeOff className="w-4 h-4 text-[#FF5864] shrink-0 mt-0.5" />
                <span>Modo Discreto oculta suas fotos até o match mútuo.</span>
              </div>
              <div className="flex items-start gap-3">
                <Smartphone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Ícone Camuflado (Calculadora, Notas, Clima, Treino ou Compras) e alertas que dizem
                  só “Você tem uma novidade”.
                </span>
              </div>
            </div>
          </div>

          {/* Full-Width Cinematic Trio App Banner */}
          <article className="relative rounded-3xl overflow-hidden bg-[#17090F] border border-[#FF5864]/20 min-h-[320px] sm:min-h-[380px] flex items-center">
            {!failedImages.trio ? (
              <img
                src={TRIO_BANNER_IMAGE_URL}
                alt="Três adultos brasileiros sorrindo juntos em ambiente sofisticado escuro"
                referrerPolicy="no-referrer"
                onError={() => markFailed('trio')}
                className="absolute inset-0 w-full h-full object-cover object-right"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-r from-[#090A0D] via-[#2B0C18] to-[#5E1228]" />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#07080B] via-[#07080B]/85 to-transparent sm:via-[#07080B]/65"
            />
            <div className="relative p-7 sm:p-12 max-w-xl space-y-5">
              <p className="text-xs font-semibold text-[#FF8A80]">Aplicativo Trisal Brasil</p>
              <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-[1.08] text-balance">
                Seu encontro real começa com respeito e sigilo.
              </h3>
              <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                Perfis verificados, filtros por estado e um chat privado direto no navegador ou
                instalado no celular com o ícone que você escolher.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onBackToApp}
                  className="min-h-[48px] px-7 py-3 rounded-full bg-white hover:bg-zinc-100 text-[#090A0D] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isLoggedIn ? 'Voltar ao app' : 'Entrar no app'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>
        </section>

        {/* Nossos princípios (open editorial 2x2 — no boxed clutter) */}
        <section
          id="principios"
          className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 border-t border-white/[0.07]"
        >
          <div className="space-y-2.5 mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Nossos princípios
            </h2>
            <div className="h-[2px] w-28 bg-gradient-to-r from-[#FD297B] to-[#FF655B]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-10">
            {PRINCIPLES.map((item) => (
              <div key={item.title} className="space-y-2 pb-6 border-b border-white/[0.07]">
                <h3 className="font-display text-lg font-bold text-white">{item.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed max-w-md">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Faça parte — 2-column closing band */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-16 sm:pb-24">
          <div className="rounded-3xl bg-gradient-to-r from-[#1A0D12] via-[#121015] to-[#0E1016] border border-white/[0.08] p-7 sm:p-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                Faça parte
              </h2>
              <div className="h-[2px] w-24 bg-gradient-to-r from-[#FD297B] to-[#FF655B]" />
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-lg">
                Entre no aplicativo gratuito ou acompanhe a comunidade pelo nosso grupo no WhatsApp
                e pelo canal oficial no Telegram.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onBackToApp}
                  className="min-h-[46px] px-6 py-2.5 rounded-full tria-gradient text-white text-sm font-bold inline-flex items-center gap-2 transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isLoggedIn ? 'Voltar ao app' : 'Entrar no app'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={WHATSAPP_COMMUNITY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-5 py-2.5 rounded-full bg-white hover:bg-zinc-100 text-[#090A0D] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>WhatsApp</span>
                </a>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#38BDF8] hover:bg-sky-300 text-[#06131E] text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Telegram</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-white/[0.1] lg:pl-8 text-xs text-zinc-400 leading-relaxed space-y-2">
              <p>
                O Trisal Brasil é exclusivo para maiores de 18 anos no Brasil. Não somos serviço de
                saúde, não realizamos atendimento terapêutico e não substituímos acompanhamento
                profissional.
              </p>
              <p>
                Seus dados são tratados conforme a LGPD, com opção de exclusão de conta direta nas
                configurações do seu perfil.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.07] py-10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-sm font-bold text-white">Trisal Brasil</span>
            <span aria-hidden="true">·</span>
            <span>Comunidade adulta consensual +18</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 hover:text-white underline underline-offset-2"
            >
              WhatsApp
            </a>
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 hover:text-white underline underline-offset-2"
            >
              Telegram
            </a>
            <button
              type="button"
              onClick={() => setLegalTab('privacy')}
              className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Privacidade (LGPD)
            </button>
            <button
              type="button"
              onClick={() => setLegalTab('terms')}
              className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              Termos de Uso
            </button>
          </div>
        </div>
      </footer>

      <LegalModal
        isOpen={legalTab !== null}
        initialTab={legalTab ?? 'privacy'}
        onClose={() => setLegalTab(null)}
      />
    </div>
  );
};
