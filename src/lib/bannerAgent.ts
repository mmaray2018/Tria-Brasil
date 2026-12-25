import coupleImg from '../assets/images/tria_banner_couple_1797835417597.jpg';
import throupleImg from '../assets/images/tria_banner_throuple_1797835417714.jpg';
import singlesImg from '../assets/images/tria_banner_singles_1797835417942.jpg';
import spImg from '../assets/images/tria_banner_sp_1797835416648.jpg';
import { buildExactCanalSpDraft, getLocalDateKey } from './triaRulesAgent';

export type BannerStatus = 'aguardando' | 'aprovado' | 'rejeitado' | 'postado';

export type BannerThemeKey =
  | 'curiosidade'
  | 'sp'
  | 'casal_solteiro'
  | 'dor_outros_apps'
  | 'seguranca_selo_azul'
  | 'modo_discreto'
  | 'relacionamento_aberto'
  | 'poliamor'
  | 'trisal'
  | 'consentimento'
  | 'inclusao'
  | 'radar';

export type BannerArtKey = 'couple' | 'throuple' | 'singles' | 'sp';

export interface BannerMetrics {
  comments: number;
  saves: number;
  clicks: number;
  updatedAt: string;
}

export interface AgentBannerRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD
  templateNumber?: number; // 1..20 for official daily rotation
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
  metrics?: BannerMetrics;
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
  relacionamento_aberto: 'Relacionamento Aberto',
  poliamor: 'Poliamor',
  trisal: 'Trisal',
  consentimento: 'Limites e Consentimento',
  inclusao: 'Todos os Gêneros',
  radar: 'Radar de Tendências',
};

export interface BannerTemplate {
  templateNumber: number;
  themeKey: BannerThemeKey;
  artKey: BannerArtKey;
  topicTag: string;
  headline: string;
  options: string[];
  promptCta: string;
  includeBlueBadge: boolean;
  caption: string;
}

/**
 * 20 official Instagram-safe themes (R$ 0 cost, zero nudity, diverse Brazilian adults).
 * No theme repeats within 20 days. Themes 6, 7, 8 and 13 focus on consent, respect and safety.
 */
export const BANNER_TEMPLATES: BannerTemplate[] = [
  {
    templateNumber: 1,
    themeKey: 'sp',
    artKey: 'sp',
    topicTag: 'São Paulo SP',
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
Segue a página para acompanhar os avisos de SP e a chegada de novos perfis verificados.

O link clicável do Trisal Brasil (Beta Gratuito · 18+) está na bio.`,
  },
  {
    templateNumber: 2,
    themeKey: 'seguranca_selo_azul',
    artKey: 'couple',
    topicTag: 'primeira vez',
    headline: 'VOCÊ CONVERSA COM QUEM NÃO TEM SELO AZUL?',
    options: ['SIM · Dou chance no papo', 'NÃO · Só perfil verificado'],
    promptCta: 'COMENTA SIM OU NÃO',
    includeBlueBadge: true,
    caption: `Pergunta sincera para quem busca conexão adulta com segurança:

Você dá match com quem ainda não verificou o rosto ou prefere só perfil com Selo Azul?
No Trisal Brasil a verificação facial é ao vivo com prova de vida, sem pedir RG/CNH.

Comenta SIM ou NÃO e segue a página! Link clicável na bio.`,
  },
  {
    templateNumber: 3,
    themeKey: 'casal_solteiro',
    artKey: 'throuple',
    topicTag: 'solteiros',
    headline: 'QUAL É A SUA VIBE HOJE NO TRISAL BRASIL?',
    options: ['A · Casal', 'B · Mulher solteira', 'C · Homem solteiro', 'D · Trisal'],
    promptCta: 'COMENTA A, B, C OU D + SUA CIDADE',
    includeBlueBadge: false,
    caption: `Queremos saber quem já está acompanhando o Trisal Brasil!

Comenta A, B, C ou D e a sua cidade (sem colocar telefone nem dados pessoais).
Aqui todos os gêneros e formatos têm espaço com respeito e discrição.

Acesso Beta Gratuito (18+) no link clicável da bio.`,
  },
  {
    templateNumber: 4,
    themeKey: 'dor_outros_apps',
    artKey: 'singles',
    topicTag: 'São Paulo SP',
    headline: 'O QUE MAIS TE CANSA EM OUTROS APPS?',
    options: [
      'A · Perfil fake e golpe',
      'B · Print e falta de sigilo',
      'C · Cobrança logo na entrada',
    ],
    promptCta: 'COMENTA A, B OU C',
    includeBlueBadge: true,
    caption: `O Trisal Brasil nasceu ouvindo quem cansou da bagunça em outros apps.

Qual desses te faz desistir primeiro? Comenta A, B ou C!
Segue a página para acompanhar o crescimento com consentimento e foco em segurança.

Link clicável na bio (Beta Gratuito · 18+).`,
  },
  {
    templateNumber: 5,
    themeKey: 'modo_discreto',
    artKey: 'singles',
    topicTag: 'acordo do casal',
    headline: 'FOTO ABERTA OU MODO DISCRETO ATÉ O MATCH?',
    options: ['1 · Foto aberta normal', '2 · Foto desfocada até o match'],
    promptCta: 'COMENTA 1 OU 2',
    includeBlueBadge: false,
    caption: `Discrição faz toda a diferença quando o assunto é conexão adulta no Brasil.

Você prefere foto aberta ou deixar desfocada até acontecer o match mútuo?
Comenta 1 ou 2 aqui embaixo e salva esse post!

Link clicável do Beta Gratuito (18+) está na bio.`,
  },
  {
    templateNumber: 6,
    themeKey: 'consentimento',
    artKey: 'couple',
    topicTag: 'swing Brasil',
    headline: 'SWING E VIDA LIBERAL: O QUE NÃO PODE FALTAR?',
    options: [
      '1 · Acordo claro antes',
      '2 · Não é não, sem insistir',
      '3 · Sigilo total sem print',
    ],
    promptCta: 'COMENTA 1, 2 OU 3',
    includeBlueBadge: true,
    caption: `No universo adulto consensual, respeito vem sempre antes de qualquer encontro.

Pra você, qual regra é inegociável? Comenta 1, 2 ou 3 aqui embaixo!
No Trisal Brasil, consentimento e privacidade são regras desde a entrada.

Link clicável na bio (18+ · Beta Gratuito).`,
  },
  {
    templateNumber: 7,
    themeKey: 'consentimento',
    artKey: 'couple',
    topicTag: 'casal liberal',
    headline: 'CASAL LIBERAL: CONVERSA RÁPIDA OU ALINHAR TUDO?',
    options: ['SIM · Alinho tudo antes', 'NÃO · Prefiro ir sentindo no papo'],
    promptCta: 'COMENTA SIM OU NÃO',
    includeBlueBadge: true,
    caption: `Quando todo mundo explica os limites com calma logo no começo, o clima fica leve e seguro.

Você prefere conversar e combinar cada detalhe antes de sair?
Comenta SIM ou NÃO e marca quem pensa igual (sem expor ninguém)!

Beta Gratuito (18+) no link clicável da bio.`,
  },
  {
    templateNumber: 8,
    themeKey: 'consentimento',
    artKey: 'throuple',
    topicTag: 'ménage',
    headline: 'QUAL É O MAIOR ERRO NA PRIMEIRA CONEXÃO?',
    options: [
      'A · Apressar o ritmo',
      'B · Não ouvir os limites do outro',
      'C · Pedir contato logo no oi',
    ],
    promptCta: 'COMENTA A, B OU C',
    includeBlueBadge: true,
    caption: `Respeito ao tempo de cada pessoa evita dor de cabeça para todo mundo.

Seja em casal, trisal ou conexão a três, alinhar expectativas e respeitar um "não" é o básico.
Qual erro você mais vê acontecer? Comenta A, B ou C!

Link clicável do Trisal Brasil (18+) na bio.`,
  },
  {
    templateNumber: 9,
    themeKey: 'trisal',
    artKey: 'throuple',
    topicTag: 'trisal',
    headline: 'TRISAL: QUAL É A PARTE MAIS DIFÍCIL DE ACHAR?',
    options: [
      '1 · Conexão real com os dois',
      '2 · Transparência nos acordos',
      '3 · Discrição sem julgamento',
    ],
    promptCta: 'COMENTA 1, 2 OU 3',
    includeBlueBadge: true,
    caption: `Muita gente tem curiosidade sobre trisal, mas esbarra na falta de diálogo e respeito.

Se você já viveu ou busca essa experiência, qual ponto mais pesa pra você?
Comenta 1, 2 ou 3 aqui embaixo e salva para lembrar!

Beta Gratuito (18+) no link clicável da bio.`,
  },
  {
    templateNumber: 10,
    themeKey: 'relacionamento_aberto',
    artKey: 'couple',
    topicTag: 'relacionamento aberto',
    headline: 'RELACIONAMENTO ABERTO PRECISA DE REGRA CLARA?',
    options: ['SIM · Acordo evita desgaste', 'DEPENDE · Cada casal combina o seu'],
    promptCta: 'COMENTA SIM OU DEPENDE',
    includeBlueBadge: false,
    caption: `Cada casal funciona de um jeito — e o diálogo honesto é o que sustenta a confiança.

Você acha que relacionamento aberto precisa de regras bem escritas desde o início?
Comenta SIM ou DEPENDE e conta sua visão com respeito!

Trisal Brasil (18+ · Beta Gratuito) no link da bio.`,
  },
  {
    templateNumber: 11,
    themeKey: 'poliamor',
    artKey: 'throuple',
    topicTag: 'poliamor',
    headline: 'POLIAMOR E CIÚMES: DÁ PARA CONVERSAR ABERTO?',
    options: ['1 · Sim, conversa resolve', '2 · Difícil, mas possível', '3 · Ainda estou aprendendo'],
    promptCta: 'COMENTA 1, 2 OU 3',
    includeBlueBadge: false,
    caption: `Sentir ciúme é humano. O que muda tudo é como as pessoas conversam sobre isso.

Você sente que consegue falar abertamente quando algo incomoda?
Comenta 1, 2 ou 3 e salva esse post para conversar sem pressa!

O link clicável do Trisal Brasil (18+) está na bio.`,
  },
  {
    templateNumber: 12,
    themeKey: 'seguranca_selo_azul',
    artKey: 'singles',
    topicTag: 'primeira vez',
    headline: 'SELO AZUL SEM RG OU CNH: VOCÊ APROVA?',
    options: ['SIM · Muito mais seguro', 'NÃO · Quero saber mais antes'],
    promptCta: 'COMENTA SIM OU NÃO',
    includeBlueBadge: true,
    caption: `Ninguém gosta de enviar foto de documento pessoal para aplicativo.

No Trisal Brasil, o Selo Azul usa verificação facial ao vivo com prova de vida no aparelho — sem pedir RG/CNH e sem guardar sua selfie após a aprovação.

Fez sentido pra você? Comenta SIM ou NÃO! Link na bio.`,
  },
  {
    templateNumber: 13,
    themeKey: 'consentimento',
    artKey: 'couple',
    topicTag: 'acordo do casal',
    headline: 'CIÚMES E LIMITES: QUEM DECIDE O RITMO?',
    options: [
      'A · Sempre os dois juntos',
      'B · Quem estiver mais cauteloso',
      'C · Combinamos antes de conversar',
    ],
    promptCta: 'COMENTA A, B OU C',
    includeBlueBadge: true,
    caption: `Respeitar o limite mais cauteloso protege a relação e mantém a confiança intacta.

Como vocês costumam combinar o ritmo antes de conhecer alguém novo?
Comenta A, B ou C e compartilha esse lembrete com quem importa!

Trisal Brasil (18+ · Beta Gratuito) no link da bio.`,
  },
  {
    templateNumber: 14,
    themeKey: 'inclusao',
    artKey: 'couple',
    topicTag: 'casal bi',
    headline: 'ESPAÇO ABERTO PARA CASAIS BI E MENTES LIVRES',
    options: ['1 · Sou casal bi', '2 · Curto conversar sem rótulo', '3 · Quero conhecer com calma'],
    promptCta: 'COMENTA 1, 2 OU 3',
    includeBlueBadge: false,
    caption: `Diversidade real faz parte do Trisal Brasil desde o primeiro dia.

Aqui casais H+M, M+M, H+H, solteiros, pessoas não-binárias e trisais convivem com respeito mútuo.
Qual opção combina mais com você hoje? Comenta 1, 2 ou 3!

Link clicável na bio (Beta Gratuito · 18+).`,
  },
  {
    templateNumber: 15,
    themeKey: 'inclusao',
    artKey: 'singles',
    topicTag: 'casal de mulheres',
    headline: 'CASAIS DE MULHERES: O QUE VOCÊS MAIS VALORIZAM?',
    options: ['A · Segurança verificada', 'B · Ambiente sem julgamento', 'C · Privacidade nas fotos'],
    promptCta: 'COMENTA A, B OU C',
    includeBlueBadge: true,
    caption: `Espaço adulto de verdade precisa fazer todo mundo se sentir seguro para ser quem é.

Para casais de mulheres e mulheres solteiras, qual filtro é prioridade absoluta?
Comenta A, B ou C aqui embaixo!

Trisal Brasil (18+ · Beta Gratuito) no link clicável da bio.`,
  },
  {
    templateNumber: 16,
    themeKey: 'inclusao',
    artKey: 'couple',
    topicTag: 'casal de homens',
    headline: 'CASAIS DE HOMENS: QUAL FILTRO AJUDA MAIS?',
    options: ['1 · Só perfis com Selo Azul', '2 · Filtro por estado/cidade', '3 · Modo Discreto ativado'],
    promptCta: 'COMENTA 1, 2 OU 3',
    includeBlueBadge: true,
    caption: `Encontrar gente real perto de você sem exposição desnecessária economiza tempo.

Qual recurso do Trisal Brasil você usaria primeiro? Comenta 1, 2 ou 3!
Segue a página para acompanhar os avisos regionais.

Link clicável na bio (Beta Gratuito · 18+).`,
  },
  {
    templateNumber: 17,
    themeKey: 'inclusao',
    artKey: 'singles',
    topicTag: 'não-binário',
    headline: 'TODOS OS GÊNEROS, SEM PRECONCEITO E COM RESPEITO',
    options: ['SIM · Ambiente inclusivo importa', 'COM CERTEZA · Quero fazer parte'],
    promptCta: 'COMENTA QUAL CIDADE VOCÊ É',
    includeBlueBadge: true,
    caption: `O Trisal Brasil foi feito para adultos 18+ de todos os gêneros, incluindo pessoas não-binárias.

Sem julgamento, sem exposição de telefone ou e-mail e com regras claras de consentimento.
Comenta só a sua cidade para sabermos onde movimentar primeiro!

Link clicável na bio (Beta Gratuito).`,
  },
  {
    templateNumber: 18,
    themeKey: 'curiosidade',
    artKey: 'couple',
    topicTag: 'ciúmes',
    headline: 'CIÚME É SINAL DE ALERTA OU DE CONVERSA?',
    options: ['1 · Sinal para pausar e conversar', '2 · Depende da situação', '3 · Preferimos combinar limites'],
    promptCta: 'COMENTA 1, 2 OU 3',
    includeBlueBadge: false,
    caption: `Falar sobre insegurança antes do encontro é muito mais maduro do que ignorar o incômodo.

Na sua experiência, como lidar com ciúme de forma leve e saudável?
Comenta 1, 2 ou 3 e salva esse post!

Trisal Brasil (18+ · Beta Gratuito) no link da bio.`,
  },
  {
    templateNumber: 19,
    themeKey: 'sp',
    artKey: 'sp',
    topicTag: 'Brasil inteiro',
    headline: 'QUAL REGIÃO DO BRASIL NÃO PODE FALTAR?',
    options: [
      '1 · Sudeste',
      '2 · Nordeste',
      '3 · Sul',
      '4 · Norte / Centro-Oeste',
    ],
    promptCta: 'COMENTA 1, 2, 3 OU 4',
    includeBlueBadge: true,
    caption: `O Trisal Brasil está reunindo pessoas reais de todos os estados, sem distinção.

De onde você acompanha a página? Comenta 1, 2, 3 ou 4 e conta sua cidade!
Todo o Brasil liberado no app com discrição e respeito.

Link clicável na bio (Beta Gratuito · 18+).`,
  },
  {
    templateNumber: 20,
    themeKey: 'curiosidade',
    artKey: 'throuple',
    topicTag: 'primeira vez',
    headline: 'PRIMEIRA VEZ NO APP: O QUE VOCÊ CHECA PRIMEIRO?',
    options: [
      'A · Se tem Selo Azul',
      'B · Se respeita privacidade',
      'C · Se tem gente da minha cidade',
    ],
    promptCta: 'COMENTA A, B OU C',
    includeBlueBadge: true,
    caption: `Quem entra pela primeira vez num app adulto quer clareza, sigilo e gente de verdade.

No Trisal Brasil você navega por estado, ativa Modo Discreto e avalia só depois de match real.
O que você olha primeiro? Comenta A, B ou C!

Beta Gratuito (18+) no link clicável da bio.`,
  },
];

const LOCAL_STORAGE_KEY = 'tria_founder_banner_agent_v1';

export function getTodayDateKey(): string {
  return getLocalDateKey();
}

export function formatDatePtBr(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function generateCanalSpNotice(newBlueByState: Record<string, number>): string {
  return buildExactCanalSpDraft(newBlueByState.SP ?? 0);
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
  const safeIdx = ((index % BANNER_TEMPLATES.length) + BANNER_TEMPLATES.length) % BANNER_TEMPLATES.length;
  const tpl = BANNER_TEMPLATES[safeIdx];
  const nowIso = new Date().toISOString();
  return {
    id: `bnr_${dateKey}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    dateKey,
    templateNumber: tpl.templateNumber,
    themeKey: tpl.themeKey,
    themeLabel: `${tpl.templateNumber}/20 · ${THEME_LABELS[tpl.themeKey]}`,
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

/**
 * Picks the next official banner template:
 * - Never repeats any of the 20 themes until all 20 have appeared.
 * - After all 20 are used, prioritizes the themes with the highest recorded Instagram comments.
 */
export function pickNextTemplateIndex(existing: AgentBannerRecord[], dateKey: string): number {
  const usedNumbers = new Set<number>();
  const bestCommentsByNum = new Map<number, number>();
  const lastHeadline = existing[0]?.headline;

  for (const item of existing) {
    let num = item.templateNumber;
    if (!num) {
      const matched = BANNER_TEMPLATES.find((t) => t.headline === item.headline);
      num = matched?.templateNumber;
    }
    if (num) {
      usedNumbers.add(num);
      const comments = item.metrics?.comments ?? 0;
      const prevBest = bestCommentsByNum.get(num) ?? -1;
      if (comments > prevBest) {
        bestCommentsByNum.set(num, comments);
      }
    }
  }

  // First pass: pick an unused theme out of the 20
  const unusedIndexes = BANNER_TEMPLATES
    .map((t, idx) => ({ t, idx }))
    .filter(({ t }) => !usedNumbers.has(t.templateNumber));

  if (unusedIndexes.length > 0) {
    const dateSeed = Number(dateKey.replace(/-/g, '')) || 0;
    const pick = unusedIndexes[(dateSeed + existing.length) % unusedIndexes.length];
    return pick.idx;
  }

  // After all 20 have cycled: prioritize highest comments, avoiding back-to-back repeat
  const ranked = BANNER_TEMPLATES
    .map((t, idx) => ({
      idx,
      headline: t.headline,
      comments: bestCommentsByNum.get(t.templateNumber) ?? 0,
    }))
    .sort((a, b) => b.comments - a.comments);

  const nonRepeating = ranked.find((r) => r.headline !== lastHeadline);
  return (nonRepeating ?? ranked[0]).idx;
}

/**
 * Creates an original Trisal banner draft straight from the founder's Trend Radar tab
 * (zero scraping, zero paid AI, strictly sent to 01's approval queue).
 */
export function buildCustomBannerFromTopic(
  topic: string,
  dateKey: string,
  newBlueByState: Record<string, number>
): AgentBannerRecord {
  const cleanTopic = topic.trim();
  const normalized = cleanTopic.toLowerCase();
  const matchingTemplate = BANNER_TEMPLATES.find(
    (t) => t.topicTag.toLowerCase() === normalized || t.headline.toLowerCase().includes(normalized)
  );

  let artKey: BannerArtKey = matchingTemplate?.artKey ?? 'couple';
  if (normalized.includes('são paulo') || normalized.includes('sp')) artKey = 'sp';
  else if (normalized.includes('trisal') || normalized.includes('poliamor') || normalized.includes('ménage')) artKey = 'throuple';
  else if (normalized.includes('solteir') || normalized.includes('não-binário') || normalized.includes('mulheres')) artKey = 'singles';

  const nowIso = new Date().toISOString();
  const headline = `${cleanTopic.toUpperCase()}: QUAL É O PONTO MAIS IMPORTANTE?`;
  const options = matchingTemplate?.options?.length
    ? [...matchingTemplate.options]
    : [
        '1 · Respeito e consentimento claro',
        '2 · Perfil real com Selo Azul',
        '3 · Discrição sem print ou exposição',
      ];
  const promptCta = matchingTemplate?.promptCta ?? 'COMENTA 1, 2 OU 3 + SUA CIDADE';
  const caption = matchingTemplate
    ? `Tema escolhido hoje pelo Radar Trisal: ${cleanTopic}.\n\n${matchingTemplate.caption}`
    : `Tema em alta na comunidade hoje: ${cleanTopic}.

Qual ponto mais pesa para você buscar conexão com tranquilidade?
Comenta 1, 2 ou 3 aqui embaixo (sem deixar telefone nem dados pessoais).

No Trisal Brasil (18+ · Beta Gratuito), o Selo Azul dispensa RG/CNH e seu contato fica sempre oculto.
Link clicável na bio.`;

  return {
    id: `bnr_radar_${dateKey}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    dateKey,
    templateNumber: matchingTemplate?.templateNumber,
    themeKey: 'radar',
    themeLabel: `Radar · ${cleanTopic}`,
    artKey,
    headline,
    options,
    promptCta,
    includeBlueBadge: true,
    caption,
    originalCaption: caption,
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

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  ctx.fillStyle = '#090A0D';
  ctx.fillRect(0, 0, width, height);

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
    const fallbackGrad = ctx.createLinearGradient(0, 0, width, height);
    fallbackGrad.addColorStop(0, '#2B1142');
    fallbackGrad.addColorStop(0.5, '#090A0D');
    fallbackGrad.addColorStop(1, '#3D0F1E');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, width, height);
  }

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

  const bottomScrim = ctx.createLinearGradient(0, 500, 0, height);
  bottomScrim.addColorStop(0, 'rgba(9, 10, 13, 0)');
  bottomScrim.addColorStop(0.32, 'rgba(9, 10, 13, 0.72)');
  bottomScrim.addColorStop(0.62, 'rgba(9, 10, 13, 0.92)');
  bottomScrim.addColorStop(1, 'rgba(9, 10, 13, 0.98)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, 500, width, height - 500);

  const frameGrad = ctx.createLinearGradient(0, 0, width, height);
  frameGrad.addColorStop(0, 'rgba(192, 132, 252, 0.55)');
  frameGrad.addColorStop(0.5, 'rgba(236, 72, 153, 0.45)');
  frameGrad.addColorStop(1, 'rgba(255, 69, 58, 0.65)');
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px "Plus Jakarta Sans", "DM Sans", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('TRISAL', 72, 68);
  const triaWidth = ctx.measureText('TRISAL ').width;
  ctx.fillStyle = '#FF453A';
  ctx.font = '700 30px "DM Sans", sans-serif';
  ctx.fillText('BRASIL · 18+', 72 + triaWidth, 79);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244, 244, 245, 0.82)';
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.fillText(record.themeLabel.toUpperCase().slice(0, 28), width - 72, 83);
  ctx.textAlign = 'left';

  const sidePad = 76;
  const maxTextW = width - sidePad * 2;
  const footerY = height - 92;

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

  ctx.font = '800 56px "Plus Jakarta Sans", "DM Sans", sans-serif';
  const lines = wrapCanvasText(ctx, record.headline, maxTextW);
  const lineH = 66;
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

export const DAILY_STORY_SAFE_LIMIT = 2;
const STORY_COUNT_STORAGE_KEY = 'tria_br_ig_stories_log_v1';

export interface StorySafetyCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface StorySafetyReport {
  ok: boolean;
  checks: StorySafetyCheckItem[];
  publishedToday: number;
}

const RISKY_META_TERMS = [
  'sexo explícito',
  'nudez',
  'porno',
  'pornô',
  'putaria',
  'garota de programa',
  'acompanhante',
  'onlyfans',
  'privacy',
  'pix garantido',
  'dinheiro fácil',
  'vitalício grátis',
];

export function getStoriesPublishedToday(todayKey = getTodayDateKey()): number {
  try {
    const raw = window.localStorage.getItem(STORY_COUNT_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Record<string, number>;
    const count = Number(parsed?.[todayKey] ?? 0);
    return Number.isFinite(count) && count > 0 ? count : 0;
  } catch {
    return 0;
  }
}

export function recordStoryPublishedToday(todayKey = getTodayDateKey()): number {
  try {
    const raw = window.localStorage.getItem(STORY_COUNT_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    const next = Math.max(0, Number(parsed[todayKey] ?? 0)) + 1;
    parsed[todayKey] = next;
    window.localStorage.setItem(STORY_COUNT_STORAGE_KEY, JSON.stringify(parsed));
    return next;
  } catch {
    return 1;
  }
}

export function checkInstagramStorySafety(
  record: AgentBannerRecord,
  todayKey = getTodayDateKey()
): StorySafetyReport {
  const combined = [record.headline, ...record.options, record.promptCta]
    .join(' ')
    .toLowerCase();
  const matchedRisk = RISKY_META_TERMS.filter((term) => combined.includes(term));
  const hasExcessExclamation = (combined.match(/!/g) || []).length > 3;
  const hasLooseUrl = /https?:\/\/\S+/i.test(combined);
  const publishedToday = getStoriesPublishedToday(todayKey);

  const checks: StorySafetyCheckItem[] = [
    {
      label: 'Linguagem segura e respeitosa (Diretrizes da Meta)',
      passed: matchedRisk.length === 0,
      detail:
        matchedRisk.length === 0
          ? 'Sem termos sensíveis ou explícitos que causam restrição.'
          : `Evite os termos: ${matchedRisk.join(', ')}.`,
    },
    {
      label: 'Sem cara de spam ou link suspeito na arte',
      passed: !hasExcessExclamation && !hasLooseUrl,
      detail:
        !hasExcessExclamation && !hasLooseUrl
          ? 'Texto limpo, direto e focado em confiança e diálogo.'
          : 'Remova URLs soltas ou excesso de exclamações da arte.',
    },
    {
      label: 'Formato oficial Story 9:16 com margens seguras',
      passed: true,
      detail: '1080×1920 px com área livre no topo e rodapé para não cobrir o texto.',
    },
    {
      label: `Ritmo saudável hoje (${publishedToday}/${DAILY_STORY_SAFE_LIMIT})`,
      passed: publishedToday < DAILY_STORY_SAFE_LIMIT,
      detail:
        publishedToday < DAILY_STORY_SAFE_LIMIT
          ? 'Dentro do ritmo recomendado para proteger o alcance da conta.'
          : 'Você já atingiu o limite seguro de 2 Stories hoje. Volte amanhã!',
    },
  ];

  return {
    ok: checks.every((c) => c.passed),
    checks,
    publishedToday,
  };
}

/**
 * Renders an exact Instagram Story 9:16 (1080×1920) high-definition JPG with safe margins
 * at top (230px) and bottom (260px) so Instagram's UI never covers the text or CTA.
 */
export async function renderStoryToJpgBlob(record: AgentBannerRecord): Promise<Blob> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível gerar o Story neste navegador.');
  }

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  ctx.fillStyle = '#090A0D';
  ctx.fillRect(0, 0, width, height);

  const artSrc = BANNER_ART_MAP[record.artKey] || BANNER_ART_MAP.sp;
  try {
    const img = await loadImage(artSrc);
    const scale = Math.max(width / img.width, height / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) * 0.2;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } catch {
    const fallbackGrad = ctx.createLinearGradient(0, 0, width, height);
    fallbackGrad.addColorStop(0, '#2B1142');
    fallbackGrad.addColorStop(0.5, '#090A0D');
    fallbackGrad.addColorStop(1, '#3D0F1E');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, width, height);
  }

  const topScrim = ctx.createLinearGradient(0, 0, 0, 480);
  topScrim.addColorStop(0, 'rgba(9, 10, 13, 0.90)');
  topScrim.addColorStop(1, 'rgba(9, 10, 13, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, width, 480);

  const violetGlow = ctx.createRadialGradient(160, 290, 20, 160, 290, 560);
  violetGlow.addColorStop(0, 'rgba(168, 85, 247, 0.30)');
  violetGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = violetGlow;
  ctx.fillRect(0, 0, width, height);

  const pinkGlow = ctx.createRadialGradient(width - 120, height - 560, 30, width - 120, height - 560, 620);
  pinkGlow.addColorStop(0, 'rgba(236, 72, 153, 0.26)');
  pinkGlow.addColorStop(1, 'rgba(236, 72, 153, 0)');
  ctx.fillStyle = pinkGlow;
  ctx.fillRect(0, 0, width, height);

  const bottomScrim = ctx.createLinearGradient(0, 680, 0, height);
  bottomScrim.addColorStop(0, 'rgba(9, 10, 13, 0)');
  bottomScrim.addColorStop(0.28, 'rgba(9, 10, 13, 0.72)');
  bottomScrim.addColorStop(0.58, 'rgba(9, 10, 13, 0.93)');
  bottomScrim.addColorStop(1, 'rgba(9, 10, 13, 0.99)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, 680, width, height - 680);

  // Subtle frame well inside Story safe zone
  const frameGrad = ctx.createLinearGradient(0, 0, width, height);
  frameGrad.addColorStop(0, 'rgba(192, 132, 252, 0.50)');
  frameGrad.addColorStop(0.5, 'rgba(236, 72, 153, 0.40)');
  frameGrad.addColorStop(1, 'rgba(255, 69, 58, 0.60)');
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Top branding inside safe area (below Instagram profile header)
  const topY = 230;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px "Plus Jakarta Sans", "DM Sans", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('TRISAL', 80, topY);
  const triaWidth = ctx.measureText('TRISAL ').width;
  ctx.fillStyle = '#FF5864';
  ctx.font = '700 32px "DM Sans", sans-serif';
  ctx.fillText('BRASIL · 18+', 80 + triaWidth, topY + 12);

  ctx.fillStyle = 'rgba(244, 244, 245, 0.85)';
  ctx.font = '600 24px "DM Sans", sans-serif';
  ctx.fillText(`${record.themeLabel.toUpperCase().slice(0, 28)} · STORY`, 80, topY + 66);

  const sidePad = 82;
  const maxTextW = width - sidePad * 2;
  // Keep bottom content safely above Instagram's reply/sticker area (~260px from bottom)
  const footerY = height - 295;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sidePad, footerY - 30);
  ctx.lineTo(width - sidePad, footerY - 30);
  ctx.stroke();

  ctx.fillStyle = '#F4F4F5';
  ctx.font = '700 30px "DM Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('trisalbrasil.com · 18+', sidePad, footerY + 14);

  if (record.includeBlueBadge) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 28px "DM Sans", sans-serif';
    ctx.fillText('✓ Selo Azul', width - sidePad, footerY + 14);
    ctx.textAlign = 'left';
  }

  const ctaHeight = 82;
  const ctaY = footerY - 64 - ctaHeight;
  const ctaGrad = ctx.createLinearGradient(sidePad, ctaY, width - sidePad, ctaY);
  ctaGrad.addColorStop(0, '#9333EA');
  ctaGrad.addColorStop(0.5, '#EC4899');
  ctaGrad.addColorStop(1, '#FF453A');
  drawRoundedRect(ctx, sidePad, ctaY, maxTextW, ctaHeight, 22);
  ctx.fillStyle = ctaGrad;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Plus Jakarta Sans", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Acesse trisalbrasil.com · Link na bio', width / 2, ctaY + ctaHeight / 2 + 1);
  ctx.textAlign = 'left';

  const opts = record.options.slice(0, 4);
  const optH = opts.length <= 2 ? 84 : 74;
  const optGap = 18;
  const totalOptsH = opts.length * optH + Math.max(0, opts.length - 1) * optGap;
  let optY = ctaY - 40 - totalOptsH;

  for (const opt of opts) {
    drawRoundedRect(ctx, sidePad, optY, maxTextW, optH, 16);
    ctx.fillStyle = 'rgba(18, 20, 26, 0.90)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '700 30px "DM Sans", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(opt, sidePad + 32, optY + optH / 2 + 1);
    optY += optH + optGap;
  }

  ctx.font = '800 66px "Plus Jakarta Sans", "DM Sans", sans-serif';
  const lines = wrapCanvasText(ctx, record.headline, maxTextW);
  const lineH = 78;
  const totalHeadlineH = lines.length * lineH;
  const headlineStartY = ctaY - 40 - totalOptsH - 42 - totalHeadlineH;

  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(168, 85, 247, 0.45)';
  ctx.shadowBlur = 20;
  lines.forEach((line, idx) => {
    ctx.fillText(line, sidePad, headlineStartY + idx * lineH);
  });
  ctx.shadowBlur = 0;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao exportar JPG do Story.'));
      },
      'image/jpeg',
      0.92
    );
  });
}

export async function downloadStoryJpg(record: AgentBannerRecord): Promise<void> {
  const blob = await renderStoryToJpgBlob(record);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trisal-story-${record.dateKey}-${record.themeKey}.jpg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

