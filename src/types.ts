export type ProfileType =
  | 'Casal H+M'
  | 'Casal M+M'
  | 'Casal H+H'
  | 'Mulher Single'
  | 'Homem Single'
  | 'Pessoa Não-Binária'
  | 'Trisal';

export type IdentityLabel =
  | 'Lésbica'
  | 'Gay'
  | 'Bi'
  | 'Pan'
  | 'Trans'
  | 'Não-binário'
  | 'Hétero'
  | 'Prefiro não dizer';

export type AuthMethod = 'google' | 'phone';

export type AppTab =
  | 'discover'
  | 'explore'
  | 'likes'
  | 'matches'
  | 'reviews'
  | 'plans'
  | 'profile'
  | 'admin';

export type UserRole = 'member' | 'founder';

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

export type PresenceMode = 'hidden' | 'active_today' | 'open_now';

export interface ProfilePromptItem {
  id: string;
  question: string;
  answer: string;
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
  photos?: string[];
  photoCaptions?: Record<number, string>;
  profilePrompts?: ProfilePromptItem[];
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
  lastActiveAt?: string | null;
  presenceMode?: PresenceMode;
  dailyNote?: string | null;
  dailyNoteAt?: string | null;
  identityLabel?: IdentityLabel | '';
  pronouns?: string;
  showPrideBadge?: boolean;
  isFounderVip?: boolean;
  founderVipNumber?: number | null;
  founderVipExpiresAt?: string | null;
  founderVipPhrase?: string | null;
}

export type SelfieStatus = 'none' | 'pending' | 'approved' | 'rejected';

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
  imageUrl?: string | null;
  photos?: string[];
  bio: string;
  lookingFor: string[];
  dynamics: string[];
  boundaries: string;
  hosting: string;
  discreetMode: boolean;
  verifiedPhone: boolean;
  verifiedSelfie: boolean;
  selfieStatus?: SelfieStatus;
  faceMatchScore?: number | null;
  faceLivenessOk?: boolean;
  selfieSubmittedAt?: string | null;
  verifiedAge18: boolean;
  onlySameState: boolean;
  requireVerifiedChat: boolean;
  notifyRegionalNew?: boolean;
  planTier?: PlanTier;
  priorityCredits?: number;
  boostCredits?: number;
  role?: UserRole;
  presenceMode?: PresenceMode;
  dailyNote?: string | null;
  dailyNoteAt?: string | null;
  gpsVerified?: boolean;
  gpsInBrazil?: boolean;
  gpsState?: string | null;
  gpsCity?: string | null;
  gpsApproxLat?: number | null;
  gpsApproxLng?: number | null;
  gpsUpdatedAt?: string | null;
  photoCaptions?: Record<number, string>;
  profilePrompts?: ProfilePromptItem[];
  identityLabel?: IdentityLabel | '';
  pronouns?: string;
  showPrideBadge?: boolean;
  isFounderVip?: boolean;
  founderVipNumber?: number | null;
  founderVipExpiresAt?: string | null;
  founderVipPhrase?: string | null;
  founderVipSeenAt?: string | null;
  lastLogoutAt?: string | null;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them' | 'system';
  text: string;
  timestamp: string;
  liked?: boolean;
  readAt?: string | null;
}

export interface MatchRecord {
  profileId: string;
  matchedAt: string;
  isSuper: boolean;
  photoUnlocked: boolean;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface IncomingLikeRecord {
  profileId: string;
  direction: 'right' | 'super';
  createdAt: string;
}

export interface OutgoingLikeRecord {
  profileId: string;
  direction: 'right' | 'super';
  createdAt: string;
}

export interface DiscoveryFilters {
  state: string; // 'ALL' or UF
  profileTypes: ProfileType[];
  maxDistanceKm: number;
  onlyVerified: boolean;
  discreetOnly?: boolean;
  minRating: number;
}

export interface AdminAuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  provider: string;
  createdAt: string;
  lastSignInAt: string | null;
}

export interface AdminProfileRow {
  id: string;
  authUserId: string | null;
  email: string | null;
  name: string;
  ages: string;
  type: ProfileType;
  city: string;
  state: string;
  ddd: string;
  role: UserRole;
  planTier: PlanTier;
  priorityCredits: number;
  boostCredits: number;
  discreetMode: boolean;
  verifiedPhone: boolean;
  verifiedSelfie: boolean;
  imageUrl?: string | null;
  selfiePath?: string | null;
  selfieStatus?: SelfieStatus;
  faceMatchScore?: number | null;
  faceLivenessOk?: boolean;
  selfieSubmittedAt?: string | null;
  isFounderVip?: boolean;
  founderVipNumber?: number | null;
  founderVipExpiresAt?: string | null;
  founderVipPhrase?: string | null;
  founderVipSeenAt?: string | null;
  lastLogoutAt?: string | null;
  createdAt: string;
}

export interface AdminSwipeRow {
  id: string;
  swiperId: string;
  targetId: string;
  direction: 'left' | 'right' | 'super';
  createdAt: string;
}

export interface AdminMatchRow {
  id: string;
  userA: string;
  userB: string;
  isSuper: boolean;
  photoUnlocked: boolean;
  createdAt: string;
}

export interface AdminMessageRow {
  id: string;
  matchId: string;
  senderId: string;
  content: string;
  createdAt: string;
}

export interface AdminReviewRow {
  id: string;
  targetProfileId: string;
  authorProfileId: string;
  authorName: string;
  authorType: string;
  authorCity: string;
  consentScore: number;
  photoAccuracyScore: number;
  discretionScore: number;
  comment: string;
  createdAt: string;
}

export interface AdminBlockRow {
  id: string;
  blockerId: string;
  blockedId: string;
  reason: string | null;
  createdAt: string;
}

export type SecurityEventSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface AdminSecurityEventRow {
  id: string;
  eventType: string;
  severity: SecurityEventSeverity;
  actorAuthId: string | null;
  actorProfileId: string | null;
  details: string;
  actionTaken: string;
  resolved: boolean;
  createdAt: string;
}

export interface AdminBlockedAccountRow {
  id: string;
  authUserId: string | null;
  profileId: string | null;
  reason: string;
  severity: SecurityEventSeverity;
  autoBlocked: boolean;
  active: boolean;
  blockedAt: string;
  unblockedAt: string | null;
}

export interface AdminSiteVisitRow {
  id: string;
  sessionKey: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  os: string;
  browser: string;
  language: string;
  timezone: string;
  pagePath: string;
  referrer: string;
  authUserId: string | null;
  profileId: string | null;
  isSignup: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface FounderDashboardData {
  authUsers: AdminAuthUser[];
  profiles: AdminProfileRow[];
  swipes: AdminSwipeRow[];
  matches: AdminMatchRow[];
  messages: AdminMessageRow[];
  reviews: AdminReviewRow[];
  blocks: AdminBlockRow[];
  orders: OrderRecord[];
  securityEvents: AdminSecurityEventRow[];
  blockedAccounts: AdminBlockedAccountRow[];
  siteVisits: AdminSiteVisitRow[];
  authRpcAvailable: boolean;
  ordersAvailable: boolean;
  securityAvailable: boolean;
  visitsAvailable: boolean;
  authRpcError?: string | null;
  ordersError?: string | null;
  securityError?: string | null;
  visitsError?: string | null;
}

