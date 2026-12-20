import React, { useState } from 'react';
import { Check, Copy, Download, Megaphone } from 'lucide-react';
import feedImage from '../assets/images/tria_campanha_feed_1797726331365.jpg';
import storiesImage from '../assets/images/tria_campanha_stories_1797726332012.jpg';
import bannerImage from '../assets/images/tria_campanha_banner_1797726331753.jpg';

const SITE_URL = 'https://tria-brasil2.vercel.app/';

const CAMPAIGN_ASSETS = [
  {
    id: 'feed',
    title: 'Feed 1:1',
    platforms: 'Instagram Feed · Facebook · X · WhatsApp',
    filename: 'tria-brasil-feed-1x1.jpg',
    aspectClass: 'aspect-square',
    src: feedImage,
  },
  {
    id: 'stories',
    title: 'Vertical 9:16',
    platforms: 'Stories · Reels · TikTok · YouTube Shorts',
    filename: 'tria-brasil-stories-9x16.jpg',
    aspectClass: 'aspect-[9/16] max-h-[340px] mx-auto',
    src: storiesImage,
  },
  {
    id: 'banner',
    title: 'Banner 16:9',
    platforms: 'YouTube · Capa do X · Google Display',
    filename: 'tria-brasil-banner-16x9.jpg',
    aspectClass: 'aspect-video',
    src: bannerImage,
  },
];

const PLATFORM_COPY = [
  {
    id: 'instagram_feed',
    platform: 'Instagram Feed & Facebook',
    format: 'Imagem 1:1',
    text: `Discrição real. Pessoas reais. Zero exposição.

O TRÍA Brasil foi feito para casais, singles e trisais (18+) que buscam conexões consensuais com calma, clareza e privacidade de verdade.

· Modo Discreto: fotos protegidas até o match mútuo
· E-mail e celular nunca ficam expostos no perfil
· Avaliações reais de respeito e discrição
· Exclusão direta dos seus dados pela LGPD

Entre em 1 clique pelo link da bio ou em: ${SITE_URL}

#TRIABrasil #Privacidade #EncontrosConsensuais #Discrição #18Mais #CasaisBrasil #ConexõesReais`,
  },
  {
    id: 'stories_reels_tiktok',
    platform: 'Stories, Reels, TikTok & YouTube Shorts',
    format: 'Imagem 9:16',
    text: `CENA 1 (2s): Sua privacidade não é recurso extra. É a regra.
CENA 2 (3s): Modo Discreto. Avaliações reais. Exclusivo 18+ Brasil.
CENA 3 (3s): Entre em silêncio. Conecte com confiança. -> ${SITE_URL}

Legenda:
Menos ruído. Mais discrição e respeito entre adultos consensuais no Brasil (+18). Link na bio.
#TRIABrasil #Privacidade #Discrição #ConexõesAdultas`,
  },
  {
    id: 'x_twitter',
    platform: 'X (Twitter)',
    format: 'Imagem 16:9 ou 1:1',
    text: `Privacidade não é um recurso pago. É a regra.

Conheça o TRÍA Brasil — comunidade adulta consensual (+18) para casais, singles e trisais com Modo Discreto, e-mail fora da vitrine e avaliações de respeito.

Acesse: ${SITE_URL}`,
  },
  {
    id: 'whatsapp_telegram',
    platform: 'WhatsApp & Telegram',
    format: 'Imagem 1:1 + texto',
    text: `*TRÍA Brasil · Conexões adultas consensuais (18+)*

Plataforma brasileira para casais, singles e trisais com foco em discrição real:
- Fotos protegidas no Modo Discreto até o match
- E-mail e celular privados fora do perfil público
- Avaliações de respeito e bloqueio rápido
- Controle total dos seus dados (LGPD)

Acesse agora: ${SITE_URL}`,
  },
  {
    id: 'google_meta_ads',
    platform: 'Google Ads / Anúncio Pago',
    format: 'Banner 16:9 + títulos curtos',
    text: `Títulos (até 30 caracteres):
- TRÍA Brasil | Privacidade 18+
- Conexões com Discrição Real
- Casais e Singles no Brasil

Descrições:
- Comunidade adulta consensual com Modo Discreto, e-mail privado e avaliações de respeito.
- Entre em 1 clique com Google. Exclusivo para maiores de 18 anos no Brasil (LGPD).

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
      {/* Intro */}
      <div className="rounded-2xl bg-[#12141A] border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#FF453A]" />
            <span>Kit oficial de divulgação (todas as plataformas)</span>
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Baixe as artes oficiais e copie os textos prontos. Dica para anúncios pagos: evite
            termos explícitos e marque sempre público <strong className="text-zinc-200">18+</strong>{' '}
            no <strong className="text-zinc-200">Brasil</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy('site_url', SITE_URL)}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-xs font-semibold text-zinc-100 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedId === 'site_url' ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Link copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#FF453A]" />
              <span>Copiar link do site</span>
            </>
          )}
        </button>
      </div>

      {/* Downloadable visual assets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {CAMPAIGN_ASSETS.map((asset) => (
          <div
            key={asset.id}
            className="rounded-2xl bg-[#12141A] border border-white/[0.08] overflow-hidden flex flex-col justify-between"
          >
            <div className="bg-[#090A0D] p-3">
              <img
                src={asset.src}
                alt={`Arte de campanha TRÍA Brasil - ${asset.title}`}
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
