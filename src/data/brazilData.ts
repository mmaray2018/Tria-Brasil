import { Profile, SafetyReview } from '../types';

export interface BrazilCity {
  city: string;
  state: string;
  ddd: string;
}

export const BRAZIL_CITIES: BrazilCity[] = [
  { city: 'São Paulo', state: 'SP', ddd: '11' },
  { city: 'Campinas', state: 'SP', ddd: '19' },
  { city: 'Rio de Janeiro', state: 'RJ', ddd: '21' },
  { city: 'Belo Horizonte', state: 'MG', ddd: '31' },
  { city: 'Curitiba', state: 'PR', ddd: '41' },
  { city: 'Florianópolis', state: 'SC', ddd: '48' },
  { city: 'Porto Alegre', state: 'RS', ddd: '51' },
  { city: 'Brasília', state: 'DF', ddd: '61' },
  { city: 'Salvador', state: 'BA', ddd: '71' },
  { city: 'Recife', state: 'PE', ddd: '81' },
  { city: 'Fortaleza', state: 'CE', ddd: '85' },
  { city: 'Goiânia', state: 'GO', ddd: '62' },
];

export const DYNAMIC_OPTIONS: string[] = [
  'Menage Feminino (H+M+M)',
  'Menage Masculino (H+M+H)',
  'Trisal Contínuo',
  'Encontros Casuais Diretos',
  'Experiência para Iniciantes',
  'Troca & Swing Consensual',
];

export const SAFETY_HIGHLIGHT_OPTIONS: string[] = [
  'Limites 100% respeitados',
  'Fotos fiéis ao encontro',
  'Discrição absoluta',
  'Comunicação direta e clara',
  'Pontualidade e higiene',
  'Ambiente seguro e confortável',
];

export const HERO_IMAGE_URL = '/src/assets/images/hero_tria_editorial_1797608659531.jpg';

// Nenhum perfil falso é exibido por padrão para preservar a credibilidade real do app.
export const INITIAL_PROFILES: Profile[] = [];
export const INITIAL_REVIEWS: SafetyReview[] = [];

// Único perfil de exemplo exibido APENAS quando o usuário clica em "Ver perfil de exemplo".
export const EXAMPLE_PROFILE: Profile = {
  id: 'example_preview_01',
  name: 'Camila & Rafael',
  ages: '28 e 31',
  type: 'Casal H+M',
  city: 'São Paulo',
  state: 'SP',
  ddd: '11',
  distanceKm: 4,
  imageUrl: '/src/assets/images/profile_casal_sp_1797608662333.jpg',
  discreetMode: false,
  verifiedPhone: true,
  verifiedSelfie: true,
  verifiedAge18: true,
  headline: 'Pinheiros · Química real, drinks antes e liberdade total',
  bio: 'Este é apenas um perfil ilustrativo para mostrar como cada casal, single ou trisal aparece com bio direta, limites claros e índice de segurança real no Trisal Brasil.',
  lookingFor: ['Mulher Single', 'Pessoa Não-Binária'],
  dynamics: ['Menage Feminino (H+M+M)', 'Encontros Casuais Diretos', 'Trisal Contínuo'],
  boundaries: 'Somente com preservativo, zero fotos no encontro e comunicação franca antes.',
  hosting: 'Apartamento próprio em Pinheiros ou suíte reservada',
  safety: {
    overall: 4.9,
    consent: 5.0,
    photoAccuracy: 4.9,
    discretion: 4.9,
    totalReviews: 1,
  },
  likesYou: false,
  isExample: true,
};

export const EXAMPLE_REVIEW: SafetyReview = {
  id: 'example_rev_01',
  targetProfileId: 'example_preview_01',
  targetName: 'Camila & Rafael',
  authorName: 'Exemplo da Comunidade',
  authorType: 'Mulher Single',
  authorCity: 'São Paulo, SP',
  createdAt: 'exemplo',
  consentScore: 5,
  photoAccuracyScore: 5,
  discretionScore: 5,
  comment: 'Exemplo de avaliação verificada: após um encontro real, cada participante pode registrar notas de consentimento, fidelidade às fotos e discrição.',
  highlights: ['Limites 100% respeitados', 'Fotos fiéis ao encontro', 'Discrição absoluta'],
  verifiedInteraction: true,
};

export function getSmartReply(profile: Profile, userText: string): string {
  const lower = userText.toLowerCase();
  if (lower.includes('limite') || lower.includes('combinar') || lower.includes('acordo')) {
    return `Ótimo ponto! Aqui somos bem diretos: ${profile.boundaries} O que é indispensável para você ficar 100% à vontade?`;
  }
  if (lower.includes('local') || lower.includes('onde') || lower.includes('hotel') || lower.includes('motel')) {
    return `Sobre local: ${profile.hosting}. Se preferir, podemos tomar um drink rápido em local neutro antes para sentir a química.`;
  }
  if (lower.includes('foto') || lower.includes('discreto') || lower.includes('verific')) {
    return `Sem problemas! Nossa verificação +55 e selfie estão ativas e respeitamos sigilo total. Posso liberar mais detalhes por aqui mesmo.`;
  }
  return `Adoramos a conexão! Estamos por ${profile.city} (${profile.ddd}) essa semana. Como você prefere conduzir a primeira conversa?`;
}
