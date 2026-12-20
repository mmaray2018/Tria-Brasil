import React, { useState } from 'react';
import { BadgeCheck, Check, Copy, Download, Megaphone } from 'lucide-react';
import feedImage from '../assets/images/tria_v2_feed_1797728641913.jpg';
import storiesImage from '../assets/images/tria_v2_stories_1797728643077.jpg';
import bannerImage from '../assets/images/tria_v2_banner_1797728642711.jpg';

const SITE_URL = 'https://tria-brasil2.vercel.app/';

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
    text: `Verificação facial ao vivo. Aprovação humana. Selo azul de verdade.

No TRÍA Brasil, o selo azul Verificado não é enfeite e não sai no automático — ele só aparece depois de:
· Verificação facial pela câmera com prova de vida
· Compatibilidade real com a foto de perfil no próprio aparelho
· Revisão humana da equipe TRÍA

Você ainda tem 10 minutos livres para conhecer a plataforma antes de verificar, pode instalar o app direto na tela do celular e mantém Modo Discreto, e-mail privado e exclusão total dos dados (LGPD).

Exclusivo 18+ no Brasil. Acesse: ${SITE_URL}

#TRIABrasil #PerfilVerificado #DiscriçãoReal #Privacidade #18Mais #CasaisBrasil #ConexõesReais`,
  },
  {
    id: 'stories_reels_tiktok',
    platform: 'Stories, Reels, TikTok & YouTube Shorts',
    format: 'Imagem 9:16 (v2)',
    text: `CENA 1 (2s): Cansado de perfil fake? Aqui o selo azul não sai no automático.
CENA 2 (3s): Verificação facial ao vivo + prova de vida + aprovação humana.
CENA 3 (2s): 10 minutos livres para conhecer. Modo Discreto. Baixe direto no celular.
CENA 4 (2s): TRÍA Brasil 18+ -> ${SITE_URL}

Legenda:
Menos fake. Mais discrição e verificação real entre adultos consensuais no Brasil (+18). Instale direto pelo site no link da bio.
#TRIABrasil #SeloAzul #Discrição #Privacidade #ConexõesReais`,
  },
  {
    id: 'x_twitter',
    platform: 'X (Twitter)',
    format: 'Banner 16:9 ou Feed 1:1 (v2)',
    text: `No TRÍA Brasil, o selo azul Verificado só sai após verificação facial ao vivo, prova de vida e aprovação humana.

· 10 minutos livres para conhecer o app
· App instalável direto no celular (sem loja pública)
· Modo Discreto + e-mail privado + exclusão real (LGPD)

Exclusivo 18+ Brasil: ${SITE_URL}`,
  },
  {
    id: 'whatsapp_telegram',
    platform: 'WhatsApp & Telegram',
    format: 'Imagem 1:1 (v2) + texto',
    text: `*TRÍA Brasil · Verificação facial + aprovação humana (18+)*

Comunidade brasileira para casais, singles e trisais que levam segurança e discrição a sério:
- Selo azul Verificado só depois de verificação facial com prova de vida + revisão humana
- 10 minutos para explorar antes de verificar
- Botão *Baixar app* direto no celular (iPhone e Android)
- Modo Discreto, e-mail privado e exclusão total dos dados (LGPD)

Acesse agora: ${SITE_URL}`,
  },
  {
    id: 'google_meta_ads',
    platform: 'Google Ads / Anúncio Pago',
    format: 'Banner 16:9 (v2) + títulos curtos',
    text: `Títulos (até 30 caracteres):
- TRÍA Brasil | Selo Azul 18+
- Verificação Facial e Sigilo
- Baixe o App no Seu Celular

Descrições:
- Verificação facial ao vivo com prova de vida e aprovação humana. Modo Discreto e LGPD.
- Teste por 10 minutos e instale direto no celular. Exclusivo para adultos 18+ no Brasil.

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
    <div className="space-y-6">
      {/* Updated Hero Banner inside Founder Panel */}
      <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#090A0D]">
        <div className="relative h-48 sm:h-64 lg:h-72 w-full">
          <img
            src={bannerImage}
            alt="Banner oficial atualizado TRÍA Brasil — Verificação facial e discrição real"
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
                  alt={`Arte de campanha TRÍA Brasil v2 - ${asset.title}`}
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
