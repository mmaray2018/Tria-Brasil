import coupleImg from '../assets/images/tria_banner_couple_1797835417597.jpg';
import throupleImg from '../assets/images/tria_banner_throuple_1797835417714.jpg';
import singlesImg from '../assets/images/tria_banner_singles_1797835417942.jpg';
import spImg from '../assets/images/tria_banner_sp_1797835416648.jpg';

export type BannerStatus = 'aguardando' | 'aprovado' | 'rejeitado' | 'postado';

export type BannerThemeKey =
  | 'curiosidade'
  | 'sp'
  | 'casal_solteiro'
  | 'dor_outros_apps'
  | 'seguranca_selo_azul'
  | 'modo_discreto';

export type BannerArtKey = 'couple' | 'throuple' | 'singles' | 'sp';

export interface AgentBannerRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD
  themeKey: BannerThemeKey;
  themeLabel: string;
  artKey: BannerArtKey;
  headline: string;
  options: string[];
  promptCta: string;
  includeBlueBadge: boolean;
  caption: string;
  originalCaption: string;
  edited: boolean;
  canalSpNotice: string;
  status: BannerStatus;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  postedAt?: string | null;
  newBlueByState: Record<string, number>;
}

export const BANNER_ART_MAP: Record<BannerArtKey, string> = {
  couple: coupleImg,
  throuple: throupleImg,
  singles: singlesImg,
  sp: spImg,
};

export const THEME_LABELS: Record<BannerThemeKey, string> = {
  curiosidade: 'Curiosidade',
  sp: 'São Paulo (SP)',
  casal_solteiro: 'Casal ou Solteiro',
  dor_outros_apps: 'Dor nos outros apps',
  seguranca_selo_azul: 'Segurança e Selo Azul',
  modo_discreto: 'Modo Discreto',
};

interface BannerTemplate {
  themeKey: BannerThemeKey;
  artKey: BannerArtKey;
  headline: string;
  options: string[];
  promptCta: string;
  includeBlueBadge: boolean;
  caption: string;
}

const BANNER_TEMPLATES: BannerTemplate[] = [
  {
    themeKey: 'sp',
    artKey: 'sp',
    headline: 'EM SÃO PAULO, QUAL É O MAIOR DESAFIO HOJE?',
    options: [
      '1 · Achar perfil real sem fake',
      '2 · Ter discrição de verdade',
      '3 · Respeito aos limites',
      '4 · Não virar terra sem lei',
    ],
    promptCta: 'COMENTA 1, 2, 3 OU 4',
    includeBlueBadge: true,
    caption: `Quem é de São Paulo sabe como é difícil filtrar gente séria hoje.

Qual desses pesa mais pra você? Comenta 1, 2, 3 ou 4 aqui embaixo!
Segue a página para acompanhar as novidades de SP e a chegada de novos perfis verificados.

O link clicável do TRÍA Brasil (Beta Gratuito · 18+) está na bio.`,
  },
  {
    themeKey: 'curiosidade',
    artKey: 'couple',
    headline: 'VOCÊ CONVERSA COM QUEM NÃO TEM SELO AZUL?',
    options: ['SIM · Dou chance e vejo no papo', 'NÃO · Só com perfil verificado'],
    promptCta: 'COMENTA SIM OU NÃO',
    includeBlueBadge: true,
    caption: `Pergunta sincera para quem busca conexão adulta com segurança:

Você dá match com quem ainda não verificou o rosto ou prefere só perfil com Selo Azul?
Comenta SIM ou NÃO e conta rapidinho o porquê!
Segue a página para mais enquetes e dicas de discrição.

Quer testar o Beta Gratuito? O link clicável fica na bio.`,
  },
  {
    themeKey: 'casal_solteiro',
    artKey: 'throuple',
    headline: 'QUAL É A SUA VIBE HOJE NO TRÍA BRASIL?',
    options: ['A · Casal', 'B · Mulher solteira', 'C · Homem solteiro', 'D · Trisal'],
    promptCta: 'COMENTA A, B, C OU D + SUA CIDADE',
    includeBlueBadge: false,
    caption: `Queremos saber quem já está acompanhando o TRÍA por aqui!

Comenta A, B, C ou D e a sua cidade (sem colocar telefone nem dados pessoais nos comentários).
Segue a página para saber quando movimentar a sua região.

O acesso Beta Gratuito (18+) está no link clicável da bio.`,
  },
  {
    themeKey: 'dor_outros_apps',
    artKey: 'singles',
    headline: 'O QUE MAIS TE CANSA EM OUTROS APPS ADULTOS?',
    options: [
      'A · Perfil fake e golpe',
      'B · Print e falta de sigilo',
      'C · Cobrança absurda logo na entrada',
    ],
    promptCta: 'COMENTA A, B OU C',
    includeBlueBadge: true,
    caption: `A gente criou o TRÍA Brasil ouvindo justamente quem cansou da bagunça de outros apps.

Qual desses te faz desistir primeiro? Comenta A, B ou C!
Segue a página para acompanhar o crescimento com respeito e consentimento.

Link clicável na bio (Beta Gratuito · 18+).`,
  },
  {
    themeKey: 'seguranca_selo_azul',
    artKey: 'couple',
    headline: 'VERIFICAÇÃO SEM PEDIR RG OU CNH FAZ DIFERENÇA?',
    options: ['SIM · Muito mais tranquilo', 'NÃO · Tanto faz pra mim'],
    promptCta: 'COMENTA SIM OU NÃO',
    includeBlueBadge: true,
    caption: `Muita gente desiste de verificar o perfil por medo de mandar foto de documento.

No TRÍA Brasil, o Selo Azul usa verificação facial ao vivo com prova de vida — sem pedir RG/CNH e sem guardar sua selfie após a aprovação.

Você prefere assim? Comenta SIM ou NÃO e segue a página!
Link clicável na bio.`,
  },
  {
    themeKey: 'modo_discreto',
    artKey: 'singles',
    headline: 'FOTO ABERTA NO FEED OU MODO DISCRETO ATÉ O MATCH?',
    options: ['1 · Foto aberta normal', '2 · Foto protegida até o match'],
    promptCta: 'COMENTA 1 OU 2',
    includeBlueBadge: false,
    caption: `Discrição muda tudo quando a gente busca conexões reais no Brasil.

Você prefere mostrar foto logo de cara ou liberar só depois do match mútuo?
Comenta 1 ou 2 aqui embaixo e segue a página para acompanhar o TRÍA Brasil.

O link clicável do app (Beta Gratuito · 18+) está na bio.`,
  },
  {
    themeKey: 'sp',
    artKey: 'sp',
    headline: 'QUAL REGIÃO DE SÃO PAULO NÃO PODE FALTAR?',
    options: [
      '1 · Zona Sul / Paulista',
      '2 · Zona Oeste / Centro',
      '3 · Zona Norte / Leste',
      '4 · ABC / Campinas / Interior',
    ],
    promptCta: 'COMENTA 1, 2, 3 OU 4',
    includeBlueBadge: false,
    caption: `São Paulo inteira está se organizando aos poucos com foco em segurança e respeito.

De onde você acompanha a gente? Comenta 1, 2, 3 ou 4 (ou sua cidade se for de outro estado)!
Segue a página para receber os próximos avisos regionais.

O link clicável do Beta Gratuito está na bio.`,
  },
  {
    themeKey: 'casal_solteiro',
    artKey: 'throuple',
    headline: 'VOCÊ PREFERE CONVERSA RÁPIDA OU ALINHAR TUDO ANTES?',
    options: ['SIM · Alinhar limites antes', 'NÃO · Prefiro decidir na hora'],
    promptCta: 'COMENTA SIM OU NÃO',
    includeBlueBadge: true,
    caption: `Quando todo mundo deixa os limites claros logo no chat, o clima fica muito mais leve e seguro.

Você é do time que combina tudo antes de sair? Comenta SIM ou NÃO!
Segue a página para acompanhar o TRÍA Brasil (18+).

Link clicável na bio (Beta Gratuito).`,
  },
];

const LOCAL_STORAGE_KEY = 'tria_founder_banner_agent_v1';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDatePtBr(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function generateCanalSpNotice(newBlueByState: Record<string, number>): string {
  const spCount = newBlueByState.SP ?? 0;
  const totalCount = Object.values(newBlueByState).reduce((a, b) => a + b, 0);

  if (spCount > 0) {
    const plural = spCount === 1 ? 'novo perfil verificado' : 'novos perfis verificados';
    return `TRÍA Brasil · Aviso SP: hoje entrou ${spCount} ${plural} com Selo Azul em São Paulo. Abra o app e ative o filtro "Só SP" para conferir com discrição.`;
  }
  if (totalCount > 0) {
    return `TRÍA Brasil · Aviso SP: entraram ${totalCount} novos perfis com Selo Azul no Brasil hoje. Se você é de São Paulo, entre no app pelo filtro "Só SP" e ative o aviso discreto para ser avisado assim que chegarem novos perfis da sua região.`;
  }
  return `TRÍA Brasil · Aviso SP: estamos reunindo os primeiros perfis com Selo Azul em São Paulo. Ative o aviso discreto dentro do app (filtro "Só SP") para saber assim que entrarem novos perfis verificados.`;
}

export function loadLocalBanners(): AgentBannerRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AgentBannerRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalBanners(items: AgentBannerRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
}

export function buildBannerFromTemplate(
  index: number,
  dateKey: string,
  newBlueByState: Record<string, number>
): AgentBannerRecord {
  const tpl = BANNER_TEMPLATES[((index % BANNER_TEMPLATES.length) + BANNER_TEMPLATES.length) % BANNER_TEMPLATES.length];
  const nowIso = new Date().toISOString();
  return {
    id: `bnr_${dateKey}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    dateKey,
    themeKey: tpl.themeKey,
    themeLabel: THEME_LABELS[tpl.themeKey],
    artKey: tpl.artKey,
    headline: tpl.headline,
    options: [...tpl.options],
    promptCta: tpl.promptCta,
    includeBlueBadge: tpl.includeBlueBadge,
    caption: tpl.caption,
    originalCaption: tpl.caption,
    edited: false,
    canalSpNotice: generateCanalSpNotice(newBlueByState),
    status: 'aguardando',
    createdAt: nowIso,
    updatedAt: nowIso,
    approvedAt: null,
    rejectedAt: null,
    postedAt: null,
    newBlueByState: { ...newBlueByState },
  };
}

export function pickNextTemplateIndex(existing: AgentBannerRecord[], dateKey: string): number {
  const dateSeed = Number(dateKey.replace(/-/g, '')) || 0;
  const lastHeadline = existing[0]?.headline;
  let candidate = (dateSeed + existing.length) % BANNER_TEMPLATES.length;
  if (BANNER_TEMPLATES[candidate].headline === lastHeadline) {
    candidate = (candidate + 1) % BANNER_TEMPLATES.length;
  }
  return candidate;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Renders an exact Instagram 4:5 (1080×1350) high-definition JPG entirely on the client
 * at R$ 0 cost per banner, with crisp Portuguese typography and zero nudity/user photos.
 */
export async function renderBannerToJpgBlob(record: AgentBannerRecord): Promise<Blob> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível gerar a imagem neste navegador.');
  }

  // Wait for custom fonts if already loaded
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  // Background base
  ctx.fillStyle = '#090A0D';
  ctx.fillRect(0, 0, width, height);

  // Draw base editorial art with cover crop
  const artSrc = BANNER_ART_MAP[record.artKey] || BANNER_ART_MAP.sp;
  try {
    const img = await loadImage(artSrc);
    const scale = Math.max(width / img.width, height / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) * 0.25;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } catch {
    // Fallback moody gradient if image fails to load
    const fallbackGrad = ctx.createLinearGradient(0, 0, width, height);
    fallbackGrad.addColorStop(0, '#2B1142');
    fallbackGrad.addColorStop(0.5, '#090A0D');
    fallbackGrad.addColorStop(1, '#3D0F1E');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Atmospheric neon purple / pink / red glow washes
  const topScrim = ctx.createLinearGradient(0, 0, 0, 320);
  topScrim.addColorStop(0, 'rgba(9, 10, 13, 0.88)');
  topScrim.addColorStop(1, 'rgba(9, 10, 13, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, width, 320);

  const violetGlow = ctx.createRadialGradient(140, 180, 20, 140, 180, 520);
  violetGlow.addColorStop(0, 'rgba(168, 85, 247, 0.30)');
  violetGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = violetGlow;
  ctx.fillRect(0, 0, width, height);

  const pinkGlow = ctx.createRadialGradient(width - 100, height - 380, 30, width - 100, height - 380, 560);
  pinkGlow.addColorStop(0, 'rgba(236, 72, 153, 0.26)');
  pinkGlow.addColorStop(1, 'rgba(236, 72, 153, 0)');
  ctx.fillStyle = pinkGlow;
  ctx.fillRect(0, 0, width, height);

  // Heavy lower readability scrim
  const bottomScrim = ctx.createLinearGradient(0, 500, 0, height);
  bottomScrim.addColorStop(0, 'rgba(9, 10, 13, 0)');
  bottomScrim.addColorStop(0.32, 'rgba(9, 10, 13, 0.72)');
  bottomScrim.addColorStop(0.62, 'rgba(9, 10, 13, 0.92)');
  bottomScrim.addColorStop(1, 'rgba(9, 10, 13, 0.98)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, 500, width, height - 500);

  // Subtle neon accent border frame
  const frameGrad = ctx.createLinearGradient(0, 0, width, height);
  frameGrad.addColorStop(0, 'rgba(192, 132, 252, 0.55)');
  frameGrad.addColorStop(0.5, 'rgba(236, 72, 153, 0.45)');
  frameGrad.addColorStop(1, 'rgba(255, 69, 58, 0.65)');
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Top Brand Mark
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Plus Jakarta Sans", "DM Sans", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('TRÍA', 72, 68);
  const triaWidth = ctx.measureText('TRÍA ').width;
  ctx.fillStyle = '#FF453A';
  ctx.font = '700 30px "DM Sans", sans-serif';
  ctx.fillText('BRASIL · 18+', 72 + triaWidth, 79);

  // Top right theme label
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244, 244, 245, 0.82)';
  ctx.font = '600 24px "DM Sans", sans-serif';
  ctx.fillText(record.themeLabel.toUpperCase(), width - 72, 82);
  ctx.textAlign = 'left';

  // Calculate layout bottom-up so nothing ever clips or overlaps
  const sidePad = 76;
  const maxTextW = width - sidePad * 2;
  const footerY = height - 92;

  // Draw Footer divider & text
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sidePad, footerY - 26);
  ctx.lineTo(width - sidePad, footerY - 26);
  ctx.stroke();

  ctx.fillStyle = '#F4F4F5';
  ctx.font = '700 27px "DM Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Beta Gratuito · Link na bio', sidePad, footerY + 10);

  if (record.includeBlueBadge) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 26px "DM Sans", sans-serif';
    ctx.fillText('✓ Selo Azul', width - sidePad, footerY + 10);
    ctx.textAlign = 'left';
  }

  // Prompt CTA Pill
  const ctaHeight = 68;
  const ctaY = footerY - 56 - ctaHeight;
  const ctaGrad = ctx.createLinearGradient(sidePad, ctaY, width - sidePad, ctaY);
  ctaGrad.addColorStop(0, '#9333EA');
  ctaGrad.addColorStop(0.5, '#EC4899');
  ctaGrad.addColorStop(1, '#FF453A');
  drawRoundedRect(ctx, sidePad, ctaY, maxTextW, ctaHeight, 18);
  ctx.fillStyle = ctaGrad;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px "Plus Jakarta Sans", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(record.promptCta, width / 2, ctaY + ctaHeight / 2 + 1);
  ctx.textAlign = 'left';

  // Options rows (clean dark translucent cards)
  const opts = record.options.slice(0, 4);
  const optH = opts.length <= 2 ? 70 : 60;
  const optGap = 14;
  const totalOptsH = opts.length * optH + Math.max(0, opts.length - 1) * optGap;
  let optY = ctaY - 30 - totalOptsH;

  for (const opt of opts) {
    drawRoundedRect(ctx, sidePad, optY, maxTextW, optH, 14);
    ctx.fillStyle = 'rgba(18, 20, 26, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '700 27px "DM Sans", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(opt, sidePad + 28, optY + optH / 2 + 1);
    optY += optH + optGap;
  }

  // Headline above options
  ctx.font = '800 58px "Plus Jakarta Sans", "DM Sans", sans-serif';
  const lines = wrapCanvasText(ctx, record.headline, maxTextW);
  const lineH = 68;
  const totalHeadlineH = lines.length * lineH;
  const headlineStartY = ctaY - 30 - totalOptsH - 30 - totalHeadlineH;

  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(168, 85, 247, 0.45)';
  ctx.shadowBlur = 18;
  lines.forEach((line, idx) => {
    ctx.fillText(line, sidePad, headlineStartY + idx * lineH);
  });
  ctx.shadowBlur = 0;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao exportar JPG.'));
      },
      'image/jpeg',
      0.92
    );
  });
}

export async function downloadBannerJpg(record: AgentBannerRecord): Promise<void> {
  const blob = await renderBannerToJpgBlob(record);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tria-sp-${record.dateKey}-${record.themeKey}.jpg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
