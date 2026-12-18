export type ProfileType =
  | 'Casal H+M'
  | 'Casal M+M'
  | 'Casal H+H'
  | 'Mulher Single'
  | 'Homem Single'
  | 'Pessoa Não-Binária'
  | 'Trisal';

export type AuthMethod = 'google' | 'phone';

export type AppTab = 'discover' | 'matches' | 'reviews' | 'plans' | 'profile';

export type PlanTier = 'free' | 'plus' | 'black';

export type BillingCycle = 'monthly' | 'quarterly' | 'yearly';

export type PaymentMethod = 'pix' | 'card';

export type OrderStatus = 'pending_payment' | 'active' | 'cancelled';

export interface SubscriptionOrder {
  id: string;
  profileId: string;
  kind: 'subscription';
  planTier: PlanTier;
  billingCycle: BillingCycle;
  label: string;
  amountBrl: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  externalReference: string;
  createdAt: string;
}

export interface BoostOrder {
  id: string;
  profileId: string;
  kind: 'boost';
  itemType: 'priority_pack' | 'local_boost' | 'verification_fast_track';
  quantity: number;
  label: string;
  amountBrl: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  externalReference: string;
  createdAt: string;
}

export type OrderRecord = SubscriptionOrder | BoostOrder;

export interface SafetyMetrics {
  overall: number;
  consent: number;
  photoAccuracy: number;
  discretion: number;
  totalReviews: number;
}

export interface SafetyReview {
  id: string;
  targetProfileId: string;
  targetName: string;
  authorName: string;
  authorType: ProfileType;
  authorCity: string;
  createdAt: string;
  consentScore: number;
  photoAccuracyScore: number;
  discretionScore: number;
  comment: string;
  highlights: string[];
  verifiedInteraction: boolean;
}

export interface Profile {
  id: string;
  name: string;
  ages: string;
  type: ProfileType;
  city: string;
  state: string;
  ddd: string;
  distanceKm: number;
  imageUrl: string | null;
  discreetMode: boolean;
  verifiedPhone: boolean;
  verifiedSelfie: boolean;
  verifiedAge18: boolean;
  headline: string;
  bio: string;
  lookingFor: string[];
  dynamics: string[];
  boundaries: string;
  hosting: string;
  safety: SafetyMetrics;
  likesYou: boolean;
  isExample?: boolean;
}

export interface UserSession {
  id: string;
  name: string;
  ages: string;
  authMethod: AuthMethod;
  email?: string;
  phone?: string;
  type: ProfileType;
  city: string;
  state: string;
  ddd: string;
  bio: string;
  lookingFor: string[];
  dynamics: string[];
  boundaries: string;
  hosting: string;
  discreetMode: boolean;
  verifiedPhone: boolean;
  verifiedSelfie: boolean;
  verifiedAge18: boolean;
  onlySameState: boolean;
  requireVerifiedChat: boolean;
  planTier?: PlanTier;
  priorityCredits?: number;
  boostCredits?: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them' | 'system';
  text: string;
  timestamp: string;
}

export interface MatchRecord {
  profileId: string;
  matchedAt: string;
  isSuper: boolean;
  photoUnlocked: boolean;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface DiscoveryFilters {
  state: string; // 'ALL' or UF
  profileTypes: ProfileType[];
  maxDistanceKm: number;
  onlyVerified: boolean;
  minRating: number;
}
