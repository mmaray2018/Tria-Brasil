import React, { useState } from 'react';
import { BadgeCheck, Check, Copy, Download, Film, FileText, Flame, Image as ImageIcon, Megaphone } from 'lucide-react';
import feedImage from '../assets/images/tria_v2_feed_1797728641913.jpg';
import storiesImage from '../assets/images/tria_v2_stories_1797728643077.jpg';
import bannerImage from '../assets/images/tria_v2_banner_1797728642711.jpg';
import flamingHeartProfileImg from '../assets/images/trisal_coracao_chamas_perfil_1798302903950.jpg';
import flamingHeartStoryImg from '../assets/images/trisal_coracao_chamas_story_1798302903418.jpg';
import { FlamingHeartLogo } from './FlamingHeartLogo';

const INSTA_REEL_VIDEO_URL = '/kit-instagram/trisal_brasil_insta_reel.mp4';
const INSTA_REEL_POSTER_URL = '/kit-instagram/01_capa_trisal.png';

const INSTA_PROFILE_BIO = `Trisal Brasil · 18+
Conexões reais com sigilo, respeito e consentimento
Modo Discreto · Selo Azul facial · Todas as formas de amar
100 fundadores: 1 ano grátis 👇
trisalbrasil.com`;

const INSTA_SLIDES = [
  {
    id: 'slide_01',
    title: '01 · Capa + Modo Discreto',
    filename: '01_capa_trisal.png',
    src: '/kit-instagram/01_capa_trisal.png',
  },
  {
    id: 'slide_02',
    title: '02 · Sigilo & Ícone Camuflado',
    filename: '02_sigilo_discreto.png',
    src: '/kit-instagram/02_sigilo_discreto.png',
  },
  {
    id: 'slide_03',
    title: '03 · Segurança & Selo Azul',
    filename: '03_seguranca_selo_azul.png',
    src: '/kit-instagram/03_seguranca_selo_azul.png',
  },
  {
    id: 'slide_04',
    title: '04 · Todas as formas de amar',
    filename: '04_todas_formas_de_amar.png',
    src: '/kit-instagram/04_todas_formas_de_amar.png',
  },
  {
    id: 'slide_05',
    title: '05 · WhatsApp & Telegram',
    filename: '05_comunidade_canais.png',
    src: '/kit-instagram/05_comunidade_canais.png',
  },
  {
    id: 'slide_06',
    title: '06 · 100 Fundadores (1 ano grátis)',
    filename: '06_100_fundadores_cta.png',
    src: '/kit-instagram/06_100_fundadores_cta.png',
  },
];

const INSTA_LAUNCH_CAPTION = `Chega de perfil falso, exposição e falta de respeito. 🇧🇷✨

O Trisal Brasil foi criado para maiores de 18 anos em todo o Brasil, sem distinção de estado, com foco em sigilo real, segurança e todas as formas de amar:
🔒 Modo Discreto + Ícone Camuflado no celular
💙 Selo Azul facial ao vivo (sem pedir RG/CNH e sem guardar sua selfie)
🌈 Todos os gêneros e comunidade LGBT+ são bem-vindos — preconceito aqui é banimento
📲 Comunidade no WhatsApp e Canal no Telegram (número oculto)

Os 100 primeiros fundadores (10 vagas de cada categoria) ganham 1 ano inteiro 100% grátis.
Acesse trisalbrasil.com e mande esse post pra quem precisa conhecer.

#TrisalBrasil #TodasAsFormasDeAmar #RelacionamentoBrasil #SigiloESeguranca #ComunidadeLGBT #AppBrasileiro`;

const INSTA_RECORDING_SCRIPT = `[0–6s · Tela inicial — trisalbrasil.com]
"Se você já cansou de app cheio de perfil falso, gente sem respeito e medo de alguém descobrir... olha o que a gente construiu no Brasil."

[6–18s · Feed no Modo Discreto]
"Esse é o Trisal Brasil — exclusivo pra maiores de 18, do Brasil inteiro, sem distinção de estado. Aqui sua privacidade vem primeiro: com o Modo Discreto, sua foto fica protegida até dar match mútuo."

[18–30s · Perfil → Ícone Camuflado]
"E olha o nível de sigilo: você pode disfarçar o app na tela do celular como Calculadora, Notas, Clima, Treino ou Compras, com notificações neutras. Sua vida pessoal continua só sua."

[30–44s · Selo Azul e Segurança]
"Pra acabar com fake: Selo Azul com verificação facial ao vivo — sem pedir RG, sem pedir CNH e sem guardar sua selfie depois da aprovação. Localização aproximada (~5 km) e avaliações reais pós-encontro."

[44–56s · Todas as formas de amar]
"Todas as formas de amar são bem-vindas: todos os gêneros, casais, singles e comunidade LGBT+. Você escolhe como se identificar, seus pronomes e se quer mostrar o Selo Orgulho ou não. Preconceito aqui é banimento."

[56–68s · Página /sobre → Comunidade]
"E fora do app ainda tem nosso grupo no WhatsApp e o canal no Telegram, onde seu número e seu nome ficam ocultos."

[68–80s · Chamada final → 100 primeiros fundadores]
"Pode desinstalar os outros apps e ficar num lugar feito pra te respeitar de verdade. Os 100 primeiros fundadores — 10 de cada categoria — ganham 1 ano inteiro de acesso total grátis. Entra agora em trisalbrasil.com e manda esse vídeo pra quem precisa conhecer."`;

const SITE_URL = 'https://www.trisalbrasil.com/';

const CAMPAIGN_ASSETS = [
  {
    id: 'feed',
    title: 'Feed 1:1 (v2)',
    platforms: 'Instagram Feed · Facebook · X · WhatsApp',
    filename: 'tria-brasil-verificado-feed-1x1.jpg',
    aspectClass: 'aspect-square',
    src: feedImage,
  },
  {
    id: 'stories',
    title: 'Vertical 9:16 (v2)',
    platforms: 'Stories · Reels · TikTok · YouTube Shorts',
    filename: 'tria-brasil-verificado-stories-9x16.jpg',
    aspectClass: 'aspect-[9/16] max-h-[340px] mx-auto',
    src: storiesImage,
  },
  {
    id: 'banner',
    title: 'Banner 16:9 (v2)',
    platforms: 'YouTube · Capa do X · Google Display',
    filename: 'tria-brasil-verificado-banner-16x9.jpg',
    aspectClass: 'aspect-video',
    src: bannerImage,
  },
];

const PLATFORM_COPY = [
  {
    id: 'instagram_feed',
    platform: 'Instagram Feed & Facebook',
    format: 'Imagem 1:1 (v2)',
    text: `Verificação facial ao vivo. Selo azul automático ou revisão humana. Zero exposição.

No Trisal Brasil, o selo azul Verificado funciona de forma rápida e sigilosa:
· Câmera ao vivo com prova de vida no próprio aparelho
· Alta compatibilidade libera o selo azul na hora — e sua selfie nem fica salva
· Casos duvidosos seguem para revisão humana privada

Você ainda tem 10 minutos livres para conhecer o app, pode instalar direto no celular, usa em Modo Discreto e conta com exclusão total dos dados (LGPD).

Beta 100% gratuito · Exclusivo 18+ Brasil: ${SITE_URL}

#TrisalBrasil #PerfilVerificado #DiscriçãoReal #Privacidade #18Mais #CasaisBrasil #ConexõesReais`,
  },
  {
    id: 'stories_reels_tiktok',
    platform: 'Stories, Reels, TikTok & YouTube Shorts',
    format: 'Imagem 9:16 (v2)',
    text: `CENA 1 (2s): Cansado de perfil fake? Aqui o selo azul é de verdade.
CENA 2 (3s): Verificação facial ao vivo + prova de vida direto no seu aparelho.
CENA 3 (2s): Alta compatibilidade aprova na hora sem guardar sua selfie.
CENA 4 (2s): Beta grátis · Baixe no celular -> ${SITE_URL}

Legenda:
Menos fake. Mais sigilo e verificação real entre adultos consensuais no Brasil (+18). Instale direto pelo site no link da bio.
#TrisalBrasil #SeloAzul #Discrição #Privacidade #ConexõesReais`,
  },
  {
    id: 'x_twitter',
    platform: 'X (Twitter)',
    format: 'Banner 16:9 ou Feed 1:1 (v2)',
    text: `No Trisal Brasil, a verificação facial é híbrida e discreta: alta compatibilidade + prova de vida liberam o selo azul na hora sem salvar sua selfie; casos duvidosos passam por revisão humana privada.

· Beta 100% gratuito · 10 min livres para testar
· App instalável direto no celular
· Modo Discreto + e-mail privado + LGPD

Exclusivo 18+ Brasil: ${SITE_URL}`,
  },
  {
    id: 'whatsapp_telegram',
    platform: 'WhatsApp & Telegram',
    format: 'Imagem 1:1 (v2) + texto',
    text: `*Trisal Brasil · Verificação facial híbrida e sigilosa (18+)*

Comunidade brasileira (Beta gratuito) para casais, singles e trisais:
- Selo azul automático para alta compatibilidade + prova de vida (sem guardar sua selfie!)
- Casos duvidosos passam por revisão humana privada
- Filtro por estado e distância para ver só quem está perto
- Botão *Baixar app* direto no celular (iPhone e Android)
- Modo Discreto, e-mail privado e exclusão total (LGPD)

Acesse agora: ${SITE_URL}`,
  },
  {
    id: 'google_meta_ads',
    platform: 'Google Ads / Anúncio Pago',
    format: 'Banner 16:9 (v2) + títulos curtos',
    text: `Títulos (até 30 caracteres):
- Trisal Brasil | Beta Gratuito
- Verificação Facial e Sigilo
- Baixe o App no Seu Celular

Descrições:
- Selo azul com verificação facial ao vivo, sem guardar sua selfie na aprovação automática. Modo Discreto e LGPD.
- Filtre pessoas perto de você. Beta 100% gratuito para maiores de 18 anos no Brasil.

URL final: ${SITE_URL}`,
  },
];

export const CampaignKit: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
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
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2200);
  };

  return (
    <div className="space-y-8">
      {/* Official Flaming Heart Brand & Instagram Identity Kit */}
      <div className="rounded-2xl bg-[#12141A] border border-[#FF6B2B]/40 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFB02E]">
              <Flame className="w-4 h-4 shrink-0" />
              <span>Novo · Símbolo Oficial Coração em Chamas (App + Instagram)</span>
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Foto de perfil, capa Story/Reels e chama animada ao vivo
            </h2>
            <p className="text-xs text-zinc-400">
              Use a arte 1:1 como foto de perfil do Instagram (@trisalbrasil) e a 9:16 em Stories, Reels e Destaques.
            </p>
          </div>
          <a
            href={flamingHeartProfileImg}
            download="trisal-brasil-coracao-chamas-perfil.jpg"
            className="min-h-[42px] px-4 py-2 rounded-xl tria-gradient text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
          >
            <Download className="w-4 h-4" />
            <span>Baixar foto de perfil</span>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {/* 1: Instagram Circular Profile Avatar Preview */}
          <div className="rounded-2xl bg-[#090A0D] border border-white/[0.08] p-5 flex flex-col items-center justify-between gap-4 text-center">
            <div className="space-y-1">
              <p className="font-display text-sm font-bold text-white">Foto de Perfil · Instagram</p>
              <p className="text-[11px] text-zinc-400">Recorte circular fiel · 1:1</p>
            </div>
            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#FD297B] via-[#FF6A1A] to-[#FACC15] blur-xl opacity-35 animate-tria-heart-glow" />
              <div className="relative p-1 rounded-full bg-gradient-to-tr from-[#FD297B] via-[#FF6A1A] to-[#FACC15]">
                <div className="p-0.5 rounded-full bg-[#090A0D]">
                  <img
                    src={flamingHeartProfileImg}
                    alt="Foto de perfil oficial Trisal Brasil com coração em chamas"
                    className="w-36 h-36 sm:w-40 sm:h-40 rounded-full object-cover"
                  />
                </div>
              </div>
            </div>
            <a
              href={flamingHeartProfileImg}
              download="trisal-brasil-coracao-chamas-perfil.jpg"
              className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-[#181B23] hover:bg-[#FF5864] text-zinc-100 hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar 1:1 (Perfil)</span>
            </a>
          </div>

          {/* 2: Live Animated App Logo Showcase */}
          <div className="rounded-2xl bg-[#090A0D] border border-white/[0.08] p-5 flex flex-col items-center justify-between gap-4 text-center">
            <div className="space-y-1">
              <p className="font-display text-sm font-bold text-white">Logo Animado no App</p>
              <p className="text-[11px] text-zinc-400">Chama viva em movimento (SVG)</p>
            </div>
            <div className="flex flex-col items-center justify-center gap-2 py-2">
              <FlamingHeartLogo size="lg" ignoreDisguise decorative={false} />
              <span className="font-display text-xl font-extrabold tracking-tight tria-gradient-text">
                Trisal Brasil
              </span>
              <p className="text-[11px] text-zinc-400 max-w-[220px] leading-relaxed">
                Ativo no topo do app, na barra lateral e na tela de entrada (oculto automaticamente no Ícone Camuflado).
              </p>
            </div>
            <div className="w-full rounded-xl bg-[#12141A] border border-white/[0.07] px-3 py-2.5 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-zinc-200">Bio pronta pro @trisalbrasil</span>
                <button
                  type="button"
                  onClick={() => void handleCopy('insta_bio_flaming', INSTA_PROFILE_BIO)}
                  className="text-[11px] font-semibold text-[#FFB02E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === 'insta_bio_flaming' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copiada</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[10px] text-zinc-400 whitespace-pre-line leading-relaxed">
                {INSTA_PROFILE_BIO}
              </p>
            </div>
          </div>

          {/* 3: 9:16 Story / Reels / Highlight Cover */}
          <div className="rounded-2xl bg-[#090A0D] border border-white/[0.08] p-5 flex flex-col items-center justify-between gap-4 text-center">
            <div className="space-y-1">
              <p className="font-display text-sm font-bold text-white">Capa Story / Reels · 9:16</p>
              <p className="text-[11px] text-zinc-400">Espaço livre embaixo para link e texto</p>
            </div>
            <a
              href={flamingHeartStoryImg}
              download="trisal-brasil-coracao-chamas-story.jpg"
              title="Baixar capa vertical 9:16"
              className="block rounded-xl overflow-hidden border border-white/10"
            >
              <img
                src={flamingHeartStoryImg}
                alt="Capa vertical 9:16 Trisal Brasil coração em chamas para Story e Reels"
                className="w-32 sm:w-36 aspect-[9/16] object-cover hover:scale-[1.02] transition-transform"
              />
            </a>
            <a
              href={flamingHeartStoryImg}
              download="trisal-brasil-coracao-chamas-story.jpg"
              className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-[#181B23] hover:bg-[#FF5864] text-zinc-100 hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar 9:16 (Story / Reels)</span>
            </a>
          </div>
        </div>
      </div>

      {/* NEW: Ready Instagram Reels MP4 + 6 Vertical Slides + Caption + Script */}
      <div className="rounded-2xl bg-[#12141A] border border-[#FF5864]/35 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF655B]">
              <Film className="w-4 h-4 shrink-0" />
              <span>Novo · Kit Instagram Reels & Stories (9:16 · 1080×1920)</span>
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Vídeo pronto + 6 imagens + legenda e roteiro
            </h2>
            <p className="text-xs text-zinc-400">
              Vídeo sem áudio (34s) para colocar música em alta no Instagram ou narrar com o roteiro abaixo.
            </p>
          </div>
          <a
            href={INSTA_REEL_VIDEO_URL}
            download="trisal_brasil_insta_reel.mp4"
            className="min-h-[42px] px-4 py-2 rounded-xl tria-gradient text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
          >
            <Download className="w-4 h-4" />
            <span>Baixar vídeo MP4</span>
          </a>
        </div>

        {/* Video player + Caption & Script side-by-side */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 rounded-2xl overflow-hidden bg-[#090A0D] border border-white/10 p-3 space-y-2.5">
            <video
              controls
              playsInline
              preload="metadata"
              poster={INSTA_REEL_POSTER_URL}
              className="w-full max-w-[260px] mx-auto aspect-[9/16] rounded-xl bg-black object-cover"
            >
              <source src={INSTA_REEL_VIDEO_URL} type="video/mp4" />
              Seu navegador não suporta reprodução de vídeo MP4.
            </video>
            <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-zinc-400">
              <span>1080×1920 · 34s · H.264</span>
              <a
                href={INSTA_REEL_VIDEO_URL}
                download="trisal_brasil_insta_reel.mp4"
                className="text-[#FF655B] font-semibold hover:underline"
              >
                Salvar vídeo
              </a>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {/* Caption */}
            <div className="rounded-xl bg-[#090A0D] border border-white/[0.08] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#FF655B]" />
                  <span>Legenda pronta pro Instagram</span>
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopy('insta_launch_caption', INSTA_LAUNCH_CAPTION)}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-white/10 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === 'insta_launch_caption' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#FF655B]" />
                      <span>Copiar legenda</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-zinc-300 leading-relaxed max-h-48 overflow-y-auto pr-1">
                {INSTA_LAUNCH_CAPTION}
              </pre>
            </div>

            {/* Recording script */}
            <div className="rounded-xl bg-[#090A0D] border border-white/[0.08] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#38BDF8]" />
                  <span>Roteiro para gravar a tela / narrar (~80s)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopy('insta_recording_script', INSTA_RECORDING_SCRIPT)}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-white/10 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === 'insta_recording_script' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Copiar roteiro</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-zinc-300 leading-relaxed max-h-56 overflow-y-auto pr-1">
                {INSTA_RECORDING_SCRIPT}
              </pre>
            </div>
          </div>
        </div>

        {/* 6 Downloadable PNG Slides */}
        <div className="space-y-3 pt-2 border-t border-white/[0.07]">
          <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-amber-400" />
            <span>6 imagens 1080×1920 (Carrossel / Stories)</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {INSTA_SLIDES.map((slide) => (
              <div
                key={slide.id}
                className="rounded-xl bg-[#090A0D] border border-white/[0.08] overflow-hidden flex flex-col justify-between"
              >
                <a
                  href={slide.src}
                  download={slide.filename}
                  title={`Baixar ${slide.title}`}
                  className="block p-1.5"
                >
                  <img
                    src={slide.src}
                    alt={slide.title}
                    className="w-full aspect-[9/16] object-cover rounded-lg"
                  />
                </a>
                <div className="p-2 border-t border-white/[0.07] space-y-1.5">
                  <p className="text-[10px] font-semibold text-zinc-200 leading-tight line-clamp-2">
                    {slide.title}
                  </p>
                  <a
                    href={slide.src}
                    download={slide.filename}
                    className="w-full min-h-[30px] px-2 py-1 rounded-lg bg-[#181B23] hover:bg-[#FF453A] text-zinc-100 hover:text-white text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>Baixar</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Updated Hero Banner inside Founder Panel */}
      <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#090A0D]">
        <div className="relative h-48 sm:h-64 lg:h-72 w-full">
          <img
            src={bannerImage}
            alt="Banner oficial atualizado Trisal Brasil — Verificação facial e discrição real"
            className="w-full h-full object-cover object-right opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-[#090A0D] via-[#090A0D]/75 to-transparent" />
        </div>
        <div className="relative sm:absolute sm:inset-0 p-5 sm:p-8 flex flex-col justify-center max-w-xl space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8]">
            <BadgeCheck className="w-4 h-4 shrink-0" />
            <span>Campanha v2 · Verificação facial + Selo azul + App instalável</span>
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
            Kit oficial de divulgação atualizado
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Novas artes escuras com destaque de verificação e textos atualizados para todas as
            plataformas. Evite termos explícitos em anúncios pagos e segmente{' '}
            <strong className="text-white">18+</strong> no <strong className="text-white">Brasil</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={bannerImage}
              download="tria-brasil-verificado-banner-16x9.jpg"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar banner principal</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopy('site_url', SITE_URL)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#181B23]/90 hover:bg-[#222634] border border-white/15 text-xs font-semibold text-zinc-100 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'site_url' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Link copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Copiar link do site</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Downloadable visual assets */}
      <div className="space-y-3">
        <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-[#FF453A]" />
          <span>Artes v2 prontas para download</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CAMPAIGN_ASSETS.map((asset) => (
            <div
              key={asset.id}
              className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden flex flex-col justify-between"
            >
              <div className="bg-[#090A0D] p-3">
                <img
                  src={asset.src}
                  alt={`Arte de campanha Trisal Brasil v2 - ${asset.title}`}
                  className={`w-full ${asset.aspectClass} object-cover rounded-xl`}
                />
              </div>
              <div className="p-4 flex items-center justify-between gap-3 border-t border-white/[0.07]">
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-white">{asset.title}</p>
                  <p className="text-[11px] text-zinc-400 truncate">{asset.platforms}</p>
                </div>
                <a
                  href={asset.src}
                  download={asset.filename}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Platform copy blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {PLATFORM_COPY.map((item) => {
          const isCopied = copiedId === item.id;
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-5 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-white">{item.platform}</h3>
                  <p className="text-[11px] text-zinc-400">{item.format}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(item.id, item.text)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#181B23] hover:bg-[#232836] border border-white/10 text-xs font-semibold text-zinc-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#FF453A]" />
                      <span>Copiar texto</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-zinc-300 leading-relaxed bg-[#090A0D] border border-white/[0.06] rounded-xl p-4">
                {item.text}
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
};
