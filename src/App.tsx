import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Loader2, ShieldCheck } from 'lucide-react';
import { AboutPage } from './components/AboutPage';
import { AuthEntry, PendingGoogleAuth } from './components/AuthEntry';
import { Header } from './components/Header';
import { LocationGate } from './components/LocationGate';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SwipeDeck } from './components/SwipeDeck';
import { TinderSidebar } from './components/TinderSidebar';
import { VerifiedBadge } from './components/VerifiedBadge';

import type { AdminSection } from './components/AdminPanel';
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const FounderNotificationsCenter = lazy(() =>
  import('./components/FounderNotificationsCenter').then((m) => ({
    default: m.FounderNotificationsCenter,
  }))
);
const ExploreHub = lazy(() =>
  import('./components/ExploreHub').then((m) => ({ default: m.ExploreHub }))
);
const FaceVerificationModal = lazy(() =>
  import('./components/FaceVerificationModal').then((m) => ({ default: m.FaceVerificationModal }))
);
const FilterModal = lazy(() =>
  import('./components/FilterModal').then((m) => ({ default: m.FilterModal }))
);
const FounderVipModal = lazy(() =>
  import('./components/FounderVipModal').then((m) => ({ default: m.FounderVipModal }))
);
const LikesYouView = lazy(() =>
  import('./components/LikesYouView').then((m) => ({ default: m.LikesYouView }))
);
const MatchesChat = lazy(() =>
  import('./components/MatchesChat').then((m) => ({ default: m.MatchesChat }))
);
const MatchModal = lazy(() =>
  import('./components/MatchModal').then((m) => ({ default: m.MatchModal }))
);
const MyProfile = lazy(() =>
  import('./components/MyProfile').then((m) => ({ default: m.MyProfile }))
);
const PlansView = lazy(() =>
  import('./components/PlansView').then((m) => ({ default: m.PlansView }))
);
const SafetyReviews = lazy(() =>
  import('./components/SafetyReviews').then((m) => ({ default: m.SafetyReviews }))
);

function isMatchEligibleForReview(match: MatchRecord, blockedIds: string[] = []): boolean {
  if (blockedIds.includes(match.profileId)) return false;
  return match.messages.some((m) => m.sender === 'me') && match.messages.some((m) => m.sender === 'them');
}

const TabLoadingFallback = () => (
  <div className="min-h-[260px] flex items-center justify-center p-8 text-xs text-zinc-400 gap-2">
    <Loader2 className="w-4 h-4 animate-spin text-[#FF5864]" />
    <span>Carregando...</span>
  </div>
);
import {
  EXAMPLE_PROFILE,
  EXAMPLE_REVIEW,
  getSmartReply,
  INITIAL_PROFILES,
  INITIAL_REVIEWS,
} from './data/brazilData';
import { recordSiteVisit } from './lib/analytics';
import {
  isGpsRecordFresh,
  loadLocalGpsRecord,
  LocalGpsRecord,
  requestBrowserGpsLocation,
  saveLocalGpsRecord,
} from './lib/geo';
import {
  getNotificationPrefs,
  requestNotificationPermission,
  saveNotificationPrefs,
  showSystemNotification,
} from './lib/notifications';
import {
  hasSeenFounderVipModalLocally,
  isFounderVipActive,
  markFounderVipModalSeenLocally,
} from './lib/founderVip';
import {
  checkMatchExistsInSupabase,
  createBoostOrderInSupabase,
  createMatchInSupabase,
  createReviewInSupabase,
  createSubscriptionOrderInSupabase,
  deleteMyAccountSupabase,
  fetchIncomingLikesFromSupabase,
  fetchMatchesAndMessagesFromSupabase,
  fetchMyOrdersFromSupabase,
  fetchMyOutgoingLikesFromSupabase,
  fetchMyProfileByAuthUserId,
  fetchMySwipedIdsFromSupabase,
  fetchProfilesFromSupabase,
  fetchReviewsFromSupabase,
  insertAgentAuditLog,
  isFounderEmail,
  isSupabaseConfigured,
  markFounderVipSeenInSupabase,
  markMatchMessagesReadInSupabase,
  recordBlockInSupabase,
  recordMyLogoutInSupabase,
  recordSwipeInSupabase,
  saveApproxLocationInSupabase,
  saveIdentitySettingsInSupabase,
  savePhotoCaptionsAndPromptsInSupabase,
  savePresenceAndNoteInSupabase,
  saveRegionalAlertPrefInSupabase,
  sendMessageInSupabase,
  signOutSupabase,
  supabase,
  toggleMessageLikeInSupabase,
  unmatchInSupabase,
  updateMatchPhotoUnlockedInSupabase,
  upsertProfileToSupabase,
} from './lib/supabase';
import {
  appendAgentAuditLog,
  canShowRegionalAlertToday,
  detectContactAttemptInChat,
  hasSeenBlueWelcome,
  markBlueWelcomeSeen,
  markRegionalAlertShownToday,
} from './lib/triaRulesAgent';
import {
  AppTab,
  DiscoveryFilters,
  IncomingLikeRecord,
  MatchRecord,
  OrderRecord,
  OutgoingLikeRecord,
  PresenceMode,
  Profile,
  SafetyReview,
  UserSession,
} from './types';

const STORAGE_KEYS = {
  session: 'tria_br_session_v1',
  swiped: 'tria_br_swiped_v2',
  blocked: 'tria_br_blocked_v2',
  matches: 'tria_br_matches_v2',
  outgoingLikes: 'tria_br_outgoing_likes_v1',
  reviews: 'tria_br_reviews_v2',
  filters: 'tria_br_filters_v1',
  orders: 'tria_br_orders_v1',
};

const DEFAULT_FILTERS: DiscoveryFilters = {
  state: 'ALL',
  profileTypes: [],
  maxDistanceKm: 200,
  onlyVerified: false,
  discreetOnly: false,
  minRating: 0,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() =>
    readStorage<UserSession | null>(STORAGE_KEYS.session, null)
  );
  const [activeTab, setActiveTab] = useState<AppTab>('discover');
  const [adminTargetSection, setAdminTargetSection] = useState<AdminSection | null>(null);
  const [adminTargetSection, setAdminTargetSection] = useState<AdminSection | null>(null);
  const [swipedIds, setSwipedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.swiped, [])
  );
  const [blockedIds, setBlockedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.blocked, [])
  );
  const [matches, setMatches] = useState<MatchRecord[]>(() =>
    readStorage<MatchRecord[]>(STORAGE_KEYS.matches, [])
  );
  const [reviews, setReviews] = useState<SafetyReview[]>(() =>
    readStorage<SafetyReview[]>(STORAGE_KEYS.reviews, INITIAL_REVIEWS)
  );
  const [remoteProfiles, setRemoteProfiles] = useState<Profile[] | null>(null);
  const [gpsRecord, setGpsRecord] = useState<LocalGpsRecord | null>(null);
  const [filters, setFilters] = useState<DiscoveryFilters>(() => {
    const saved = readStorage<DiscoveryFilters>(STORAGE_KEYS.filters, DEFAULT_FILTERS);
    try {
      const paramState = new URLSearchParams(window.location.search)
        .get('estado')
        ?.trim()
        .toUpperCase();
      if (paramState && (paramState === 'ALL' || /^[A-Z]{2}$/.test(paramState))) {
        return { ...saved, state: paramState };
      }
    } catch {
      // Ignore URL parse error
    }
    return saved;
  });
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>(STORAGE_KEYS.orders, [])
  );

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [justMatchedProfile, setJustMatchedProfile] = useState<Profile | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);
  const [showExamplePreview, setShowExamplePreview] = useState(false);
  const [exampleNotice, setExampleNotice] = useState<string | null>(null);
  const [pendingGoogleAuth, setPendingGoogleAuth] = useState<PendingGoogleAuth | null>(
    null
  );
  const [isFounder, setIsFounder] = useState(false);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [graceFaceModalOpen, setGraceFaceModalOpen] = useState(false);
  const [founderVipModalOpen, setFounderVipModalOpen] = useState(false);
  const [showAboutPage, setShowAboutPage] = useState<boolean>(
    () => typeof window !== 'undefined' && /^\/sobre\/?$/i.test(window.location.pathname)
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!session || isFounder || session.role === 'founder') return;
    if (!isFounderVipActive(session)) return;
    if (session.founderVipSeenAt) return;
    if (hasSeenFounderVipModalLocally(session.id)) return;
    setFounderVipModalOpen(true);
  }, [session, isFounder]);

  const handleCloseFounderVipModal = useCallback(() => {
    setFounderVipModalOpen(false);
    if (!session) return;
    const seenAt = new Date().toISOString();
    markFounderVipModalSeenLocally(session.id);
    setSession((prev) => (prev ? { ...prev, founderVipSeenAt: seenAt } : prev));
    if (isSupabaseConfigured) {
      void markFounderVipSeenInSupabase(session.id);
    }
  }, [session]);

  useEffect(() => {
    const onPopState = () => {
      setShowAboutPage(/^\/sobre\/?$/i.test(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenAbout = useCallback(() => {
    try {
      window.history.pushState({}, '', '/sobre');
    } catch {
      // Ignore history error
    }
    setShowAboutPage(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCloseAbout = useCallback(() => {
    try {
      window.history.pushState({}, '', '/');
    } catch {
      // Ignore history error
    }
    setShowAboutPage(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  const [incomingLikes, setIncomingLikes] = useState<IncomingLikeRecord[]>([]);
  const [outgoingLikes, setOutgoingLikes] = useState<OutgoingLikeRecord[]>(() =>
    readStorage<OutgoingLikeRecord[]>(STORAGE_KEYS.outgoingLikes, [])
  );
  const [partnerTypingIds, setPartnerTypingIds] = useState<string[]>([]);

  const seenRemoteMatchesRef = useRef<Set<string> | null>(null);
  const seenRemoteLikesRef = useRef<Set<string> | null>(null);
  const selectedChatIdRef = useRef<string | null>(selectedChatId);
  useEffect(() => {
    selectedChatIdRef.current = selectedChatId;
  }, [selectedChatId]);

  const GRACE_PERIOD_MS = 10 * 60 * 1000;

  useEffect(() => {
    if (!session || isFounder || session.verifiedSelfie) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [session?.id, session?.verifiedSelfie, isFounder]);

  const verificationRemainingMs = useMemo(() => {
    if (!session || isFounder || session.verifiedSelfie) return GRACE_PERIOD_MS;
    const createdTs = new Date(session.createdAt).getTime();
    if (Number.isNaN(createdTs)) return GRACE_PERIOD_MS;
    return Math.max(0, createdTs + GRACE_PERIOD_MS - nowMs);
  }, [session, isFounder, nowMs]);

  const isVerificationLocked = Boolean(
    session && !isFounder && !session.verifiedSelfie && verificationRemainingMs <= 0
  );

  const formatCountdown = (ms: number) => {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  }, [session]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      window.localStorage.setItem(STORAGE_KEYS.swiped, JSON.stringify(swipedIds));
    }, 250);
    return () => window.clearTimeout(t);
  }, [swipedIds]);

  const blockedIdsRef = useRef<string[]>(blockedIds);
  useEffect(() => {
    blockedIdsRef.current = blockedIds;
    window.localStorage.setItem(STORAGE_KEYS.blocked, JSON.stringify(blockedIds));
  }, [blockedIds]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      window.localStorage.setItem(STORAGE_KEYS.matches, JSON.stringify(matches));
    }, 250);
    return () => window.clearTimeout(t);
  }, [matches]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      window.localStorage.setItem(STORAGE_KEYS.outgoingLikes, JSON.stringify(outgoingLikes));
    }, 250);
    return () => window.clearTimeout(t);
  }, [outgoingLikes]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
    }, 250);
    return () => window.clearTimeout(t);
  }, [reviews]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.filters, JSON.stringify(filters));
  }, [filters]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
  }, [orders]);

  const refreshPublicData = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const [dbProfiles, dbReviews] = await Promise.all([
      fetchProfilesFromSupabase(),
      fetchReviewsFromSupabase(),
    ]);
    if (dbProfiles !== null) setRemoteProfiles(dbProfiles);
    if (dbReviews !== null) setReviews(dbReviews);
  }, []);

  const refreshMySession = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return;
    const fresh = await fetchMyProfileByAuthUserId(user.id, user.email);
    if (fresh) {
      setSession((prev) => {
        if (prev && !prev.verifiedSelfie && fresh.verifiedSelfie) {
          const alreadyWelcomed = hasSeenBlueWelcome(fresh.id);
          if (!alreadyWelcomed) {
            markBlueWelcomeSeen(fresh.id);
            const welcomeEntry = {
              kind: 'welcome' as const,
              action: 'Boas-vindas Selo Azul',
              details: `Mensagem automática de boas-vindas exibida após aprovação em ${fresh.state}.`,
            };
            appendAgentAuditLog(welcomeEntry);
            void insertAgentAuditLog(welcomeEntry);
          }
          setExampleNotice(
            alreadyWelcomed
              ? 'Verificação aprovada! Seu selo azul está ativo.'
              : `Bem-vindo(a) ao Trisal Brasil com Selo Azul! Todo o Brasil está liberado — use Filtros se quiser ajustar raio ou região.`
          );
          window.setTimeout(() => setExampleNotice(null), 5500);
          void showSystemNotification({
            title: 'Trisal · Selo azul aprovado!',
            body: 'Dica: use o filtro por estado ou cidade na Descoberta para ver perfis verificados da sua região.',
            discreetTitle: 'Trisal',
            discreetBody: 'Sua conta recebeu uma atualização importante.',
            tag: 'tria-verified',
            onClick: () => setActiveTab('discover'),
          });
        }
        return fresh;
      });
    }
  }, []);

  // Poll gently while user waits for founder review of their live selfie
  useEffect(() => {
    if (!isSupabaseConfigured || !session || isFounder) return;
    if (session.verifiedSelfie || session.selfieStatus !== 'pending') return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void refreshMySession();
    }, 45000);
    return () => window.clearInterval(timer);
  }, [isSupabaseConfigured, session?.id, session?.verifiedSelfie, session?.selfieStatus, isFounder, refreshMySession]);

  // Founder background alerts for new pending selfies and open security events
  const founderAlertCountsRef = useRef<{ selfies: number; security: number } | null>(null);
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !isFounder) {
      founderAlertCountsRef.current = null;
      return;
    }

    let cancelled = false;
    const checkFounderAlerts = async () => {
      try {
        const [selfiesRes, secRes] = await Promise.all([
          supabase!
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .eq('selfie_status', 'pending'),
          supabase!
            .from('security_events')
            .select('id', { count: 'exact', head: true })
            .eq('resolved', false),
        ]);

        if (cancelled) return;
        const pendingSelfies = selfiesRes.count ?? 0;
        const openSecurity = secRes.count ?? 0;
        const prev = founderAlertCountsRef.current;

        if (prev) {
          if (pendingSelfies > prev.selfies) {
            void showSystemNotification({
              title: 'Trisal Painel · Nova selfie para revisar',
              body: `Há ${pendingSelfies} verificação(ões) aguardando aprovação humana.`,
              discreetTitle: 'Trisal Painel',
              discreetBody: 'Nova verificação pendente no painel.',
              tag: 'tria-admin-selfie',
              onClick: () => setActiveTab('admin'),
            });
          }
          if (openSecurity > prev.security) {
            void showSystemNotification({
              title: 'Trisal Painel · Alerta de segurança',
              body: `Novo evento registrado (${openSecurity} em aberto).`,
              discreetTitle: 'Trisal Painel',
              discreetBody: 'Novo alerta no painel de segurança.',
              tag: 'tria-admin-sec',
              onClick: () => setActiveTab('admin'),
            });
          }
        }

        founderAlertCountsRef.current = { selfies: pendingSelfies, security: openSecurity };
      } catch {
        // Ignore transient poll errors
      }
    };

    void checkFounderAlerts();
    const id = window.setInterval(() => {
      if (!document.hidden) void checkFounderAlerts();
    }, 45000);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isFounder]);

  const didInitialPublicFetchRef = useRef(false);
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    didInitialPublicFetchRef.current = true;
    void refreshPublicData();
    void recordSiteVisit();
  }, [refreshPublicData]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    if (!didInitialPublicFetchRef.current) return;
    if (activeTab === 'explore') {
      void refreshPublicData();
    }
  }, [activeTab, refreshPublicData]);

  useEffect(() => {
    if (!session?.id) {
      setGpsRecord(null);
      return;
    }
    setGpsRecord(loadLocalGpsRecord(session.id));
  }, [session?.id]);

  const handleRequestGps = useCallback(async () => {
    const res = await requestBrowserGpsLocation();
    if (res.ok && res.record && session?.id) {
      setGpsRecord(res.record);
      saveLocalGpsRecord(session.id, res.record);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              gpsVerified: res.record!.verified,
              gpsInBrazil: res.record!.inBrazil,
              gpsState: res.record!.detectedState,
              gpsCity: res.record!.detectedCity,
              gpsApproxLat: res.record!.approxLat,
              gpsApproxLng: res.record!.approxLng,
              gpsUpdatedAt: res.record!.updatedAt,
            }
          : prev
      );
      if (isSupabaseConfigured) {
        void saveApproxLocationInSupabase(session.id, res.record);
      }
    }
    return {
      ok: res.ok,
      errorKind: res.errorKind,
      errorMessage: res.errorMessage,
    };
  }, [session?.id]);

  // Resolve real Supabase Google OAuth callbacks and existing sessions
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;
    let active = true;

    const handleAuthUser = async (authUser: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      const founderVerified = isFounderEmail(authUser.email);
      setIsFounder(founderVerified);
      setAuthEmail(authUser.email ?? null);

      const existing = await fetchMyProfileByAuthUserId(authUser.id, authUser.email);
      if (!active) return;

      if (existing) {
        setSession(existing);
        setPendingGoogleAuth(null);
        setActiveTab((prev) => (prev === 'admin' && founderVerified ? 'admin' : 'discover'));
        void recordSiteVisit({ profileId: existing.id });
      } else {
        setSession((current) => {
          if (current && current.id === authUser.id) return current;
          return null;
        });
        const metaName =
          (typeof authUser.user_metadata?.full_name === 'string' &&
            authUser.user_metadata.full_name) ||
          (typeof authUser.user_metadata?.name === 'string' &&
            authUser.user_metadata.name) ||
          '';
        setPendingGoogleAuth({
          authUserId: authUser.id,
          email: authUser.email ?? '',
          name: metaName,
        });
      }

      if (
        window.location.hash.includes('access_token=') ||
        window.location.search.includes('code=')
      ) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };

    void client.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session?.user) {
        void handleAuthUser(data.session.user);
      } else {
        setIsFounder(false);
        setAuthEmail(null);
      }
    });

    const { data: listener } = client.auth.onAuthStateChange((event, authSession) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && authSession?.user) {
        void handleAuthUser(authSession.user);
      } else if (event === 'SIGNED_OUT') {
        setIsFounder(false);
        setAuthEmail(null);
        setActiveTab((prev) => (prev === 'admin' ? 'discover' : prev));
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !session) return;
    let active = true;
    void (async () => {
      const dbOrders = await fetchMyOrdersFromSupabase(session.id);
      if (!active || dbOrders === null) return;
      if (dbOrders.length > 0) setOrders(dbOrders);
    })();
    return () => {
      active = false;
    };
  }, [session?.id]);

  // Compute live safety metrics per profile by blending initial baseline with newly added reviews
  const enrichedProfiles = useMemo(() => {
    const baseProfiles = remoteProfiles ?? INITIAL_PROFILES;
    return baseProfiles.map((prof) => {
      const initialForProf = INITIAL_REVIEWS.filter(
        (r) => r.targetProfileId === prof.id
      );
      const addedForProf = reviews.filter(
        (r) =>
          r.targetProfileId === prof.id &&
          !initialForProf.some((base) => base.id === r.id)
      );

      if (addedForProf.length === 0) return prof;

      const baseCount = prof.safety.totalReviews;
      const totalCount = baseCount + addedForProf.length;

      const sumConsent =
        prof.safety.consent * baseCount +
        addedForProf.reduce((acc, r) => acc + r.consentScore, 0);
      const sumPhoto =
        prof.safety.photoAccuracy * baseCount +
        addedForProf.reduce((acc, r) => acc + r.photoAccuracyScore, 0);
      const sumDiscretion =
        prof.safety.discretion * baseCount +
        addedForProf.reduce((acc, r) => acc + r.discretionScore, 0);

      const consent = Number((sumConsent / totalCount).toFixed(1));
      const photoAccuracy = Number((sumPhoto / totalCount).toFixed(1));
      const discretion = Number((sumDiscretion / totalCount).toFixed(1));
      const overall = Number(((consent + photoAccuracy + discretion) / 3).toFixed(1));

      return {
        ...prof,
        safety: {
          overall,
          consent,
          photoAccuracy,
          discretion,
          totalReviews: totalCount,
        },
      };
    });
  }, [reviews]);

  const deckProfiles = useMemo(() => {
    return enrichedProfiles.filter((p) => {
      if (session && p.id === session.id) return false;
      if (swipedIds.includes(p.id) || blockedIds.includes(p.id)) return false;
      if (filters.state !== 'ALL' && p.state !== filters.state) return false;
      if (
        filters.profileTypes.length > 0 &&
        !filters.profileTypes.includes(p.type)
      ) {
        return false;
      }
      if (p.distanceKm > filters.maxDistanceKm) return false;
      if (filters.onlyVerified && !p.verifiedSelfie) return false;
      if (filters.discreetOnly && !p.discreetMode) return false;
      if (p.safety.overall < filters.minRating) return false;
      return true;
    });
  }, [enrichedProfiles, session, swipedIds, blockedIds, filters]);

  const activeDeckProfiles =
    deckProfiles.length > 0
      ? deckProfiles
      : showExamplePreview
        ? [EXAMPLE_PROFILE]
        : [];
  const activeDeckReviews =
    deckProfiles.length > 0 || !showExamplePreview ? reviews : [EXAMPLE_REVIEW];
  const hasRealProfiles = enrichedProfiles.some((p) => !session || p.id !== session.id);

  // Discreet in-app regional alert (strictly capped at 1x per day per member)
  useEffect(() => {
    if (!session || !session.notifyRegionalNew) return;
    if (!canShowRegionalAlertToday(session.id)) return;

    const regionalVerifiedCount = enrichedProfiles.filter(
      (p) =>
        p.id !== session.id &&
        !blockedIds.includes(p.id) &&
        p.verifiedSelfie &&
        p.state.toUpperCase() === session.state.toUpperCase()
    ).length;

    if (regionalVerifiedCount <= 0) return;

    markRegionalAlertShownToday(session.id);
    const noun =
      regionalVerifiedCount === 1
        ? '1 perfil verificado'
        : `${regionalVerifiedCount} perfis verificados`;
    setExampleNotice(
      `Há ${noun} em ${session.state} no Trisal Brasil. Toque em Só ${session.state} na Descoberta para conferir.`
    );
    window.setTimeout(() => setExampleNotice(null), 5000);
    void showSystemNotification({
      title: `Trisal · Novos perfis em ${session.state}`,
      body: `Há ${noun} disponíveis na sua região.`,
      discreetTitle: 'Trisal',
      discreetBody: 'Há novidades discretas na sua região.',
      tag: 'tria-regional-daily',
      onClick: () => {
        setFilters((prev) => ({ ...prev, state: session.state.toUpperCase() }));
        setActiveTab('discover');
      },
    });
  }, [session?.id, session?.notifyRegionalNew, session?.state, enrichedProfiles, blockedIds]);

  const syncSocialStateFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.id) return;
    const myId = session.id;
    const [remoteSwiped, remoteLikes, remoteOutgoing, remoteMatches] = await Promise.all([
      fetchMySwipedIdsFromSupabase(myId),
      fetchIncomingLikesFromSupabase(),
      fetchMyOutgoingLikesFromSupabase(myId),
      fetchMatchesAndMessagesFromSupabase(myId),
    ]);

    if (remoteSwiped !== null && remoteSwiped.length > 0) {
      setSwipedIds((prev) => Array.from(new Set([...prev, ...remoteSwiped])));
    }

    if (remoteOutgoing !== null) {
      const matchedIds = new Set((remoteMatches ?? []).map((m) => m.profileId));
      const cleanRemote = remoteOutgoing.filter(
        (o) => !blockedIdsRef.current.includes(o.profileId) && !matchedIds.has(o.profileId)
      );
      setOutgoingLikes((prev) => {
        const remoteMap = new Map(cleanRemote.map((o) => [o.profileId, o]));
        const recentThresholdMs = Date.now() - 15000;
        const freshLocalOnly = prev.filter((o) => {
          if (remoteMap.has(o.profileId)) return false;
          if (blockedIdsRef.current.includes(o.profileId)) return false;
          if (matchedIds.has(o.profileId)) return false;
          const ts = new Date(o.createdAt).getTime();
          return !Number.isNaN(ts) && ts > recentThresholdMs;
        });
        return [...freshLocalOnly, ...cleanRemote];
      });
    }

    if (remoteLikes !== null) {
      const cleanLikes = remoteLikes.filter((l) => !blockedIdsRef.current.includes(l.profileId));
      const prevSeen = seenRemoteLikesRef.current;
      if (prevSeen) {
        const brandNew = cleanLikes.filter((l) => !prevSeen.has(l.profileId));
        if (brandNew.length > 0) {
          void refreshPublicData();
          void showSystemNotification({
            title: 'Trisal · Alguém curtiu você!',
            body:
              brandNew.length === 1
                ? 'Abra Matches para ver a curtida borrada e curtir de volta.'
                : `${brandNew.length} pessoas curtiram você. Abra Matches para conferir.`,
            discreetTitle: 'Trisal',
            discreetBody: 'Você recebeu uma nova interação discreta.',
            tag: 'tria-incoming-like',
            onClick: () => setActiveTab('matches'),
          });
        }
      }
      seenRemoteLikesRef.current = new Set(cleanLikes.map((l) => l.profileId));
      setIncomingLikes(cleanLikes);
    }

    if (remoteMatches !== null) {
      const filteredRemote = remoteMatches.filter(
        (m) => !blockedIdsRef.current.includes(m.profileId)
      );
      const prevMatchIds = seenRemoteMatchesRef.current;
      if (prevMatchIds) {
        const brandNewMatches = filteredRemote.filter((m) => !prevMatchIds.has(m.profileId));
        if (brandNewMatches.length > 0) {
          void refreshPublicData();
          const latest = brandNewMatches[0];
          setExampleNotice('Deu match mútuo! Abra a aba Matches para conversar.');
          window.setTimeout(() => setExampleNotice(null), 5000);
          void showSystemNotification({
            title: 'Trisal · Deu Match mútuo!',
            body: 'Você tem um novo match confirmado. Abra o chat para conversar.',
            discreetTitle: 'Trisal',
            discreetBody: 'Você tem uma nova atualização no app.',
            tag: `tria-match-${latest.profileId}`,
            onClick: () => {
              setSelectedChatId(latest.profileId);
              setActiveTab('matches');
            },
          });
        }
      }
      seenRemoteMatchesRef.current = new Set(filteredRemote.map((m) => m.profileId));

      setMatches((prev) => {
        const prevMap = new Map(prev.map((m) => [m.profileId, m]));
        const remoteMap = new Map(filteredRemote.map((m) => [m.profileId, m]));

        const mergedRemote = filteredRemote.map((rm) => {
          const existing = prevMap.get(rm.profileId);
          if (!existing) {
            return {
              ...rm,
              unreadCount:
                rm.messages.some((msg) => msg.sender === 'them') &&
                selectedChatIdRef.current !== rm.profileId
                  ? 1
                  : 0,
            };
          }
          const prevRealCount = existing.messages.filter((msg) => msg.sender !== 'system').length;
          const nextRealCount = rm.messages.filter((msg) => msg.sender !== 'system').length;
          const gotNewThemMsg =
            nextRealCount > prevRealCount &&
            rm.messages[rm.messages.length - 1]?.sender === 'them' &&
            selectedChatIdRef.current !== rm.profileId;

          return {
            ...rm,
            photoUnlocked: rm.photoUnlocked || existing.photoUnlocked,
            unreadCount: gotNewThemMsg ? existing.unreadCount + 1 : existing.unreadCount,
          };
        });

        // Keep any purely local match that hasn't reached the DB yet
        const localOnly = prev.filter(
          (lm) => !remoteMap.has(lm.profileId) && !blockedIdsRef.current.includes(lm.profileId)
        );
        return [...mergedRemote, ...localOnly];
      });
    }
  }, [session?.id, refreshPublicData]);

  // Keep likes, matches, and chat synced across devices (Realtime + 20s fallback polling)
  useEffect(() => {
    if (!isSupabaseConfigured || !session?.id) {
      seenRemoteMatchesRef.current = null;
      seenRemoteLikesRef.current = null;
      return;
    }

    void syncSocialStateFromSupabase();
    const timer = window.setInterval(() => {
      if (!document.hidden) void syncSocialStateFromSupabase();
    }, 25000);

    const client = supabase;
    const channel = client
      ? client
          .channel(`tria-social-${session.id}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'matches' },
            () => {
              void syncSocialStateFromSupabase();
            }
          )
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'messages' },
            () => {
              void syncSocialStateFromSupabase();
            }
          )
          .subscribe()
      : null;

    return () => {
      window.clearInterval(timer);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [session?.id, syncSocialStateFromSupabase]);

  const pendingIncomingLikesCount = useMemo(
    () =>
      incomingLikes.filter(
        (l) =>
          !blockedIds.includes(l.profileId) &&
          !matches.some((m) => m.profileId === l.profileId)
      ).length,
    [incomingLikes, blockedIds, matches]
  );

  const unreadMatchesCount = useMemo(() => {
    return matches.reduce((sum, m) => sum + m.unreadCount, 0);
  }, [matches]);

  const handleCompleteLogin = (nextSession: UserSession, authUserId?: string) => {
    setSession(nextSession);
    setPendingGoogleAuth(null);
    setActiveTab('discover');
    if (isSupabaseConfigured) {
      void (async () => {
        await upsertProfileToSupabase(nextSession, authUserId);
        await recordSiteVisit({ profileId: nextSession.id, isSignup: true });
      })();
    }
  };

  const handleSwipe = (profile: Profile, direction: 'left' | 'right' | 'super') => {
    if (profile.isExample) {
      setShowExamplePreview(false);
      setExampleNotice(
        direction === 'left'
          ? 'Exemplo fechado. Assim que perfis reais entrarem, aparecerão aqui.'
          : 'É assim que funciona um match real — quando houver perfis na sua região, o chat abrirá aqui.'
      );
      window.setTimeout(() => setExampleNotice(null), 4200);
      return;
    }

    setSwipedIds((prev) => (prev.includes(profile.id) ? prev : [...prev, profile.id]));
    const wasIncomingLike = incomingLikes.some((l) => l.profileId === profile.id);
    if (wasIncomingLike) {
      setIncomingLikes((prev) => prev.filter((l) => l.profileId !== profile.id));
    }

    const triggerLocalMatch = (isSuperMatch: boolean) => {
      setOutgoingLikes((prev) => prev.filter((o) => o.profileId !== profile.id));
      const alreadyMatched = matches.some((m) => m.profileId === profile.id);
      if (alreadyMatched) return;

      const nowTime = new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const isRealAccount = Boolean(remoteProfiles?.some((p) => p.id === profile.id));
      const newMatch: MatchRecord = {
        profileId: profile.id,
        matchedAt: new Date().toISOString(),
        isSuper: isSuperMatch,
        photoUnlocked: !profile.discreetMode,
        unreadCount: 1,
        messages: isRealAccount
          ? [
              {
                id: `sys_${Date.now()}`,
                sender: 'system',
                text: isSuperMatch
                  ? `Conexão Prioritária confirmada em ${profile.city}, ${profile.state} — mande a primeira mensagem!`
                  : `Match mútuo confirmado em ${profile.city}, ${profile.state} — mande a primeira mensagem!`,
                timestamp: nowTime,
              },
            ]
          : [
              {
                id: `sys_${Date.now()}`,
                sender: 'system',
                text: `Match confirmado em ${profile.city}, ${profile.state}`,
                timestamp: nowTime,
              },
              {
                id: `msg_${Date.now() + 1}`,
                sender: 'them',
                text: isSuperMatch
                  ? `Conexão Prioritária aceita! Curtimos muito o perfil de vocês. Como estão por ${profile.city}?`
                  : `Oi! Deu match por aqui. Gostamos da vibe direta de vocês — o que estão buscando hoje?`,
                timestamp: nowTime,
              },
            ],
      };

      setMatches((prev) => {
        if (prev.some((m) => m.profileId === profile.id)) return prev;
        return [newMatch, ...prev];
      });
      seenRemoteMatchesRef.current?.add(profile.id);
      setJustMatchedProfile(profile);
      void showSystemNotification({
        title: `Trisal · Deu Match com ${profile.name}!`,
        body: `Vocês se curtiram em ${profile.city}, ${profile.state}.`,
        discreetTitle: 'Trisal',
        discreetBody: 'Você tem uma nova atualização no app.',
        tag: `tria-match-${profile.id}`,
        onClick: () => {
          setJustMatchedProfile(null);
          setSelectedChatId(profile.id);
          setActiveTab('matches');
        },
      });
      if (isSupabaseConfigured && session) {
        void createMatchInSupabase(session.id, newMatch);
      }
    };

    if (direction === 'left') {
      setOutgoingLikes((prev) => prev.filter((o) => o.profileId !== profile.id));
    } else if (
      !wasIncomingLike &&
      !profile.likesYou &&
      direction === 'right' &&
      !matches.some((m) => m.profileId === profile.id)
    ) {
      setOutgoingLikes((prev) => {
        if (prev.some((o) => o.profileId === profile.id)) return prev;
        return [
          { profileId: profile.id, direction: 'right', createdAt: new Date().toISOString() },
          ...prev,
        ];
      });
    }

    if (isSupabaseConfigured && session) {
      void (async () => {
        await recordSwipeInSupabase(session.id, profile.id, direction);
        if (direction === 'right' || direction === 'super') {
          const matchedInDb = await checkMatchExistsInSupabase(session.id, profile.id);
          if (matchedInDb || wasIncomingLike || profile.likesYou || direction === 'super') {
            triggerLocalMatch(direction === 'super');
          }
          void syncSocialStateFromSupabase();
        }
      })();
      if (wasIncomingLike || profile.likesYou || direction === 'super') {
        triggerLocalMatch(direction === 'super');
      }
      return;
    }

    if ((direction === 'right' || direction === 'super') && (wasIncomingLike || profile.likesYou || direction === 'super')) {
      triggerLocalMatch(direction === 'super');
    }
  };

  const handleUndo = () => {
    if (swipedIds.length === 0) return;
    const lastId = swipedIds[swipedIds.length - 1];
    setSwipedIds((prev) => prev.slice(0, -1));
    setOutgoingLikes((prev) => prev.filter((o) => o.profileId !== lastId));
    setMatches((prev) => prev.filter((m) => m.profileId !== lastId));
  };

  const handleResetDeck = () => {
    setSwipedIds([]);
  };

  const handleBlockProfile = (profileId: string, reason?: string) => {
    setBlockedIds((prev) => (prev.includes(profileId) ? prev : [...prev, profileId]));
    setOutgoingLikes((prev) => prev.filter((o) => o.profileId !== profileId));
    setMatches((prev) => prev.filter((m) => m.profileId !== profileId));
    setSelectedChatId((prev) => (prev === profileId ? null : prev));
    if (isSupabaseConfigured && session) {
      void recordBlockInSupabase(session.id, profileId, reason);
    }
    setExampleNotice(
      reason
        ? 'Denúncia registrada e perfil bloqueado. Ele não aparecerá mais para você.'
        : 'Perfil bloqueado. Ele não aparecerá mais para você.'
    );
    window.setTimeout(() => setExampleNotice(null), 4000);
  };

  const handleEnableRegionalAlerts = async () => {
    if (!session) return;
    const perm = await requestNotificationPermission();
    const currentPrefs = getNotificationPrefs();
    if (perm === 'granted') {
      saveNotificationPrefs({
        enabled: true,
        discreetCopy: currentPrefs.discreetCopy ?? true,
      });
    }
    setSession((prev) => (prev ? { ...prev, notifyRegionalNew: true } : prev));
    if (isSupabaseConfigured) {
      void saveRegionalAlertPrefInSupabase(session.id, true);
    }
    setExampleNotice(
      perm === 'granted'
        ? 'Aviso discreto ativado! Vamos avisar quando entrarem novos perfis verificados da sua região.'
        : 'Preferência salva no seu perfil! Libere notificações no navegador quando quiser alertas na barra.'
    );
    window.setTimeout(() => setExampleNotice(null), 4500);
  };

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    if (tab !== 'reviews') {
      setReviewTargetId(null);
    }
  };

  const handleSelectMatch = (profileId: string) => {
    if (profileId && blockedIdsRef.current.includes(profileId)) return;
    setSelectedChatId(profileId || null);
    if (profileId) {
      setMatches((prev) =>
        prev.map((m) =>
          m.profileId === profileId ? { ...m, unreadCount: 0 } : m
        )
      );
      if (isSupabaseConfigured && session) {
        void markMatchMessagesReadInSupabase(session.id, profileId);
      }
    }
  };

  const handleToggleMessageLike = (profileId: string, messageId: string) => {
    let nextLiked = false;
    setMatches((prev) =>
      prev.map((m) => {
        if (m.profileId !== profileId) return m;
        return {
          ...m,
          messages: m.messages.map((msg) => {
            if (msg.id !== messageId) return msg;
            nextLiked = !msg.liked;
            return { ...msg, liked: nextLiked };
          }),
        };
      })
    );
    if (isSupabaseConfigured) {
      void toggleMessageLikeInSupabase(messageId, nextLiked);
    }
  };

  const handleUnmatchProfile = (profileId: string) => {
    setMatches((prev) => prev.filter((m) => m.profileId !== profileId));
    setSelectedChatId((prev) => (prev === profileId ? null : prev));
    if (isSupabaseConfigured && session) {
      void unmatchInSupabase(session.id, profileId);
    }
    setExampleNotice('Match desfeito. A conversa foi removida.');
    window.setTimeout(() => setExampleNotice(null), 3500);
  };

  const handleUpdateDailyNote = (note: string | null) => {
    if (!session) return;
    const clean = note?.trim() ? note.trim().slice(0, 60) : null;
    const nextAt = clean ? new Date().toISOString() : null;
    setSession((prev) =>
      prev ? { ...prev, dailyNote: clean, dailyNoteAt: nextAt } : prev
    );
    if (isSupabaseConfigured) {
      void savePresenceAndNoteInSupabase(session.id, {
        dailyNote: clean,
        dailyNoteAt: nextAt,
      });
    }
    setExampleNotice(
      clean ? 'Nota publicada! Ela fica visível por 24 horas.' : 'Nota removida.'
    );
    window.setTimeout(() => setExampleNotice(null), 3200);
  };

  const handleUpdatePresenceMode = (mode: PresenceMode) => {
    if (!session) return;
    setSession((prev) => (prev ? { ...prev, presenceMode: mode } : prev));
    if (isSupabaseConfigured) {
      void savePresenceAndNoteInSupabase(session.id, { presenceMode: mode });
    }
    setExampleNotice(
      mode === 'hidden'
        ? 'Status ocultado (modo recíproco ativo).'
        : mode === 'open_now'
          ? 'Status atualizado: Aberto a conversar.'
          : 'Status atualizado: Ativo hoje.'
    );
    window.setTimeout(() => setExampleNotice(null), 3000);
  };

  const handleSendMessage = (profileId: string, text: string) => {
    if (blockedIdsRef.current.includes(profileId)) return;
    const profile = enrichedProfiles.find((p) => p.id === profileId);
    if (!profile) return;

    const nowTime = new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsgId = `me_${Date.now()}`;
    setMatches((prev) =>
      prev.map((m) =>
        m.profileId === profileId
          ? {
              ...m,
              unreadCount: 0,
              messages: [
                ...m.messages,
                { id: userMsgId, sender: 'me', text, timestamp: nowTime },
              ],
            }
          : m
      )
    );
    if (isSupabaseConfigured && session) {
      void sendMessageInSupabase(session.id, profileId, text).then((realId) => {
        if (!realId) return;
        setMatches((prev) =>
          prev.map((m) =>
            m.profileId === profileId
              ? {
                  ...m,
                  messages: m.messages.map((msg) =>
                    msg.id === userMsgId ? { ...msg, id: realId } : msg
                  ),
                }
              : m
          )
        );
      });
    }

    // Rule-based audit flag for contact sharing (non-blocking, raw number never stored)
    const contactCheck = detectContactAttemptInChat(text);
    if (contactCheck.flagged) {
      const alertEntry = {
        kind: 'alert' as const,
        action:
          contactCheck.kind === 'whatsapp'
            ? 'Menção a WhatsApp no chat'
            : 'Possível telefone no chat',
        details: 'Sinalizado por regra automática (número oculto). Revisar no painel — sem banimento automático.',
      };
      appendAgentAuditLog(alertEntry);
      if (isFounder) {
        void insertAgentAuditLog(alertEntry);
      }
    }

    // For real Supabase profiles, never fake a bot reply — wait for the real person!
    const isRealRemoteProfile = Boolean(
      isSupabaseConfigured && remoteProfiles?.some((p) => p.id === profileId)
    );
    if (isRealRemoteProfile) {
      return;
    }

    setPartnerTypingIds((prev) => (prev.includes(profileId) ? prev : [...prev, profileId]));
    window.setTimeout(() => {
      setPartnerTypingIds((prev) => prev.filter((id) => id !== profileId));
      if (blockedIdsRef.current.includes(profileId)) return;
      const replyTime = new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const replyText = getSmartReply(profile, text);
      setMatches((prev) =>
        prev.map((m) =>
          m.profileId === profileId
            ? {
                ...m,
                messages: [
                  ...m.messages,
                  {
                    id: `them_${Date.now()}`,
                    sender: 'them',
                    text: replyText,
                    timestamp: replyTime,
                  },
                ],
              }
            : m
        )
      );
      void showSystemNotification({
        title: `Trisal · Nova mensagem de ${profile.name}`,
        body: replyText.slice(0, 90),
        discreetTitle: 'Trisal',
        discreetBody: 'Você tem uma nova mensagem.',
        tag: `tria-msg-${profile.id}`,
        onClick: () => {
          setSelectedChatId(profile.id);
          setActiveTab('matches');
        },
      });
    }, 1250);
  };

  const handleTogglePhotoUnlock = (profileId: string) => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.profileId !== profileId) return m;
        const nextUnlocked = !m.photoUnlocked;
        if (isSupabaseConfigured && session) {
          void updateMatchPhotoUnlockedInSupabase(session.id, profileId, nextUnlocked);
        }
        return { ...m, photoUnlocked: nextUnlocked };
      })
    );
  };

  const handleAddReview = (reviewData: Omit<SafetyReview, 'id' | 'createdAt'>) => {
    const match = matches.find((m) => m.profileId === reviewData.targetProfileId);
    if (!match || !isMatchEligibleForReview(match, blockedIdsRef.current)) {
      setExampleNotice(
        'Só é possível avaliar perfis com quem você deu match mútuo e conversou no chat.'
      );
      window.setTimeout(() => setExampleNotice(null), 4000);
      return;
    }

    const newReview: SafetyReview = {
      ...reviewData,
      id: `rev_${Date.now()}`,
      createdAt: 'agora mesmo',
    };
    setReviews((prev) => [newReview, ...prev]);
    if (isSupabaseConfigured && session) {
      void createReviewInSupabase(session.id, reviewData);
    }
  };

  const handleCreateOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    if (isSupabaseConfigured) {
      if (order.kind === 'subscription') {
        void createSubscriptionOrderInSupabase(order);
      } else {
        void createBoostOrderInSupabase(order);
      }
    }
  };

  const handleLogout = () => {
    const leavingProfileId = session?.id;
    setSession(null);
    setPendingGoogleAuth(null);
    setIsFounder(false);
    setAuthEmail(null);
    setIncomingLikes([]);
    setOutgoingLikes([]);
    setActiveTab('discover');
    if (leavingProfileId && isSupabaseConfigured) {
      void recordMyLogoutInSupabase(leavingProfileId).finally(() => {
        void signOutSupabase();
      });
    } else {
      void signOutSupabase();
    }
  };

  const handleResetApp = () => {
    setSwipedIds([]);
    setBlockedIds([]);
    setMatches([]);
    setOutgoingLikes([]);
    setReviews(INITIAL_REVIEWS);
    setFilters(DEFAULT_FILTERS);
  };

  const handleDeleteAccount = async (): Promise<{ error: string | null }> => {
    if (isSupabaseConfigured) {
      const res = await deleteMyAccountSupabase();
      if (res.error) return { error: res.error };
    }

    Object.values(STORAGE_KEYS).forEach((key) => {
      window.localStorage.removeItem(key);
    });
    setSession(null);
    setPendingGoogleAuth(null);
    setIsFounder(false);
    setAuthEmail(null);
    setSwipedIds([]);
    setBlockedIds([]);
    setMatches([]);
    setIncomingLikes([]);
    setOutgoingLikes([]);
    setOrders([]);
    setFilters(DEFAULT_FILTERS);
    setActiveTab('discover');
    await signOutSupabase();
    void refreshPublicData();
    setExampleNotice('Sua conta e seus dados foram removidos.');
    window.setTimeout(() => setExampleNotice(null), 4500);
    return { error: null };
  };

  if (showAboutPage) {
    return <AboutPage onBackToApp={handleCloseAbout} isLoggedIn={Boolean(session)} />;
  }

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F4F4F5]">
      <Header
        session={session}
        activeTab={activeTab}
        isFounder={isFounder}
        onSelectTab={handleSelectTab}
        onOpenFilters={() => setFilterModalOpen(true)}
        onScrollToEntry={() => {
          document.getElementById('entrar')?.scrollIntoView({ behavior: 'smooth' });
        }}
        unreadMatchesCount={unreadMatchesCount}
        incomingLikesCount={pendingIncomingLikesCount}
      />

      {!session ? (
        <AuthEntry
          pendingGoogleAuth={pendingGoogleAuth}
          onCancelPendingAuth={handleLogout}
          onCompleteLogin={handleCompleteLogin}
          onOpenAbout={handleOpenAbout}
        />
      ) : (
        <main>
          {(activeTab === 'discover' ||
            activeTab === 'explore' ||
            activeTab === 'likes' ||
            activeTab === 'matches') && (
            <div className="lg:flex lg:min-h-screen">
              <TinderSidebar
                session={session}
                activeTab={activeTab}
                isFounder={isFounder}
                matches={matches}
                profiles={enrichedProfiles}
                incomingLikes={incomingLikes}
                outgoingLikes={outgoingLikes}
                blockedIds={blockedIds}
                selectedChatId={selectedChatId}
                onOpenProfile={() => setActiveTab('profile')}
                onOpenDiscover={() => setActiveTab('discover')}
                onOpenExplore={() => setActiveTab('explore')}
                onOpenLikes={() => setActiveTab('likes')}
                onOpenReviews={() => setActiveTab('reviews')}
                onOpenAdmin={() => setActiveTab('admin')}
                onOpenFilters={() => setFilterModalOpen(true)}
                onSelectMatch={(profileId) => {
                  handleSelectMatch(profileId);
                  setActiveTab('matches');
                }}
                onLikeBack={(prof) => handleSwipe(prof, 'right')}
                onPassLike={(prof) => handleSwipe(prof, 'left')}
                onUpdateDailyNote={handleUpdateDailyNote}
                onUpdatePresenceMode={handleUpdatePresenceMode}
              />

              <div className="flex-1 min-w-0">
                {!isFounder &&
                  !session.verifiedSelfie &&
                  !isVerificationLocked &&
                  session.selfieStatus !== 'pending' && (
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-3">
                      <div className="px-4 py-2.5 rounded-xl bg-[#12141A] border border-[#38BDF8]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 text-zinc-200">
                          <Clock className="w-4 h-4 text-[#38BDF8] shrink-0" />
                          <span>
                            Acesso inicial liberado por{' '}
                            <strong className="font-mono-num text-[#38BDF8]">
                              {formatCountdown(verificationRemainingMs)}
                            </strong>{' '}
                            — faça sua verificação facial para continuar usando e receber o selo azul.
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setGraceFaceModalOpen(true)}
                          className="px-3 py-1.5 rounded-lg bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D] font-bold whitespace-nowrap cursor-pointer"
                        >
                          Verificar agora
                        </button>
                      </div>
                    </div>
                  )}

                {!isFounder && (!gpsRecord || !isGpsRecordFresh(gpsRecord) || !gpsRecord.inBrazil) ? (
                  <LocationGate
                    mode={
                      gpsRecord && isGpsRecordFresh(gpsRecord) && !gpsRecord.inBrazil
                        ? 'outside_brazil'
                        : 'required'
                    }
                    currentRecord={gpsRecord}
                    onRequestLocation={handleRequestGps}
                    onLogout={handleLogout}
                  />
                ) : isVerificationLocked ? (
                  <section className="max-w-xl mx-auto px-4 py-16 sm:py-24">
                    <div className="p-7 rounded-2xl bg-[#12141A] border border-white/10 text-center space-y-5 shadow-2xl">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-[#38BDF8]/10 border border-[#38BDF8]/30 flex items-center justify-center">
                        <ShieldCheck className="w-7 h-7 text-[#38BDF8]" />
                      </div>

                      {session.selfieStatus === 'pending' ? (
                        <>
                          <div className="space-y-2">
                            <h1 className="font-display text-2xl font-bold text-white">
                              Verificação em análise humana
                            </h1>
                            <p className="text-sm text-zinc-400 leading-relaxed">
                              Recebemos sua selfie privada. Assim que nossa equipe confirmar que o rosto
                              corresponde à foto de perfil, seu acesso e o selo azul{' '}
                              <VerifiedBadge label="Verificado" size="sm" className="align-middle" />{' '}
                              serão liberados automaticamente.
                            </p>
                            {typeof session.faceMatchScore === 'number' && (
                              <p className="font-mono-num text-xs text-[#38BDF8] font-semibold pt-1">
                                Compatibilidade facial registrada: {session.faceMatchScore}%
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
                            <button
                              type="button"
                              onClick={() => void refreshMySession()}
                              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-100 text-xs font-semibold cursor-pointer"
                            >
                              Atualizar status
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab('profile')}
                              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs font-semibold cursor-pointer"
                            >
                              Ver meu perfil
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <h1 className="font-display text-2xl font-bold text-white">
                              {session.selfieStatus === 'rejected'
                                ? 'Refaça sua verificação facial'
                                : 'Hora de verificar seu perfil'}
                            </h1>
                            <p className="text-sm text-zinc-400 leading-relaxed">
                              {session.selfieStatus === 'rejected'
                                ? 'Não conseguimos confirmar sua identidade na tentativa anterior. Tire uma nova selfie em local bem iluminado para liberar seu acesso e o selo azul.'
                                : 'Seu período inicial de 10 minutos terminou. Para manter o Trisal Brasil livre de perfis falsos, faça a verificação facial ao vivo (leva menos de 1 minuto).'}
                            </p>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
                            <button
                              type="button"
                              onClick={() => setGraceFaceModalOpen(true)}
                              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D] text-xs font-bold cursor-pointer"
                            >
                              Iniciar verificação facial
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab('profile')}
                              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
                            >
                              Ir para Meu Perfil
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </section>
                ) : activeTab === 'explore' ? (
                  <Suspense fallback={<TabLoadingFallback />}>
                    <ExploreHub
                      profiles={enrichedProfiles}
                      blockedIds={blockedIds}
                      swipedIds={swipedIds}
                      myProfileId={session.id}
                      userState={session.state}
                      isLoadingProfiles={isSupabaseConfigured && remoteProfiles === null}
                      onRetryLoad={() => void refreshPublicData()}
                      onSelectCategory={(nextFilters) => {
                        setFilters(nextFilters);
                        setActiveTab('discover');
                      }}
                    />
                  </Suspense>
                ) : activeTab === 'likes' ? (
                  <Suspense fallback={<TabLoadingFallback />}>
                    <LikesYouView
                      incomingLikes={incomingLikes}
                      matches={matches}
                      profiles={enrichedProfiles}
                      blockedIds={blockedIds}
                      onLikeBack={(prof) => handleSwipe(prof, 'right')}
                      onPassLike={(prof) => handleSwipe(prof, 'left')}
                      onGoToDiscover={() => setActiveTab('discover')}
                    />
                  </Suspense>
                ) : activeTab === 'discover' ? (
                  <SwipeDeck
                    profiles={activeDeckProfiles}
                    reviews={activeDeckReviews}
                    hasRealProfiles={hasRealProfiles}
                    showingExample={deckProfiles.length === 0 && showExamplePreview}
                    filters={filters}
                    userName={session.name}
                    userPhotoUrl={(Array.isArray(session.photos) && session.photos[0]) || session.imageUrl}
                    userCity={session.city}
                    userState={session.state}
                    notifyRegionalNew={Boolean(session.notifyRegionalNew)}
                    viewerPresenceMode={session.presenceMode ?? 'active_today'}
                    onChangeStateFilter={(stateCode) =>
                      setFilters((prev) => ({ ...prev, state: stateCode }))
                    }
                    onChangeProfileTypes={(profileTypes) =>
                      setFilters((prev) => ({ ...prev, profileTypes }))
                    }
                    onEnableRegionalAlerts={handleEnableRegionalAlerts}
                    onToggleExample={setShowExamplePreview}
                    canUndo={swipedIds.length > 0}
                    onSwipe={handleSwipe}
                    onUndo={handleUndo}
                    onResetDeck={handleResetDeck}
                    onBoostClick={() => {
                      setExampleNotice(
                        'No Beta Gratuito todos os perfis já recebem alcance máximo. Boost de destaque chega após o Beta!'
                      );
                      window.setTimeout(() => setExampleNotice(null), 4200);
                    }}
                    onBlockProfile={handleBlockProfile}
                    onOpenReviewsTab={(profileId) => {
                      setReviewTargetId(profileId);
                      setActiveTab('reviews');
                    }}
                    onOpenFilters={() => setFilterModalOpen(true)}
                  />
                ) : (
                  <Suspense fallback={<TabLoadingFallback />}>
                    <MatchesChat
                      session={session}
                      matches={matches}
                      profiles={enrichedProfiles}
                      incomingLikes={incomingLikes}
                      outgoingLikes={outgoingLikes}
                      blockedIds={blockedIds}
                      partnerTypingIds={partnerTypingIds}
                      selectedProfileId={selectedChatId}
                      onSelectMatch={handleSelectMatch}
                      onLikeBack={(prof) => handleSwipe(prof, 'right')}
                      onPassLike={(prof) => handleSwipe(prof, 'left')}
                      onSendMessage={handleSendMessage}
                      onToggleMessageLike={handleToggleMessageLike}
                      onTogglePhotoUnlock={handleTogglePhotoUnlock}
                      onUnmatchProfile={handleUnmatchProfile}
                      onBlockProfile={handleBlockProfile}
                      onOpenReviewForProfile={(profileId) => {
                        setReviewTargetId(profileId);
                        setActiveTab('reviews');
                      }}
                      onUpdateDailyNote={handleUpdateDailyNote}
                      onUpdatePresenceMode={handleUpdatePresenceMode}
                      onGoToDiscover={() => setActiveTab('discover')}
                      compactDesktopSidebar
                    />
                  </Suspense>
                )}
              </div>
            </div>
          )}

          {activeTab === 'reviews' &&
            (!isFounder && (!gpsRecord || !isGpsRecordFresh(gpsRecord) || !gpsRecord.inBrazil) ? (
              <LocationGate
                mode={
                  gpsRecord && isGpsRecordFresh(gpsRecord) && !gpsRecord.inBrazil
                    ? 'outside_brazil'
                    : 'required'
                }
                currentRecord={gpsRecord}
                onRequestLocation={handleRequestGps}
                onLogout={handleLogout}
              />
            ) : (
              <Suspense fallback={<TabLoadingFallback />}>
                <SafetyReviews
                  profiles={enrichedProfiles}
                  matches={matches}
                  blockedIds={blockedIds}
                  reviews={reviews}
                  session={session}
                  initialTargetProfileId={reviewTargetId}
                  onAddReview={handleAddReview}
                />
              </Suspense>
            ))}

          {activeTab === 'plans' && (
            <Suspense fallback={<TabLoadingFallback />}>
              <PlansView
                session={session}
                orders={orders}
                onCreateOrder={handleCreateOrder}
              />
            </Suspense>
          )}

          {activeTab === 'profile' && (
            <Suspense fallback={<TabLoadingFallback />}>
              <MyProfile
                session={session}
                isFounder={isFounder}
                authEmail={authEmail}
                gpsRecord={gpsRecord}
                onRequestGps={handleRequestGps}
                onUpdateSession={(nextSession) => {
                  setSession(nextSession);
                  if (isSupabaseConfigured) {
                    void upsertProfileToSupabase(nextSession);
                    if (nextSession.presenceMode !== undefined) {
                      void savePresenceAndNoteInSupabase(nextSession.id, {
                        presenceMode: nextSession.presenceMode,
                      });
                    }
                    if (
                      nextSession.photoCaptions !== undefined ||
                      nextSession.profilePrompts !== undefined
                    ) {
                      void savePhotoCaptionsAndPromptsInSupabase(nextSession.id, {
                        photoCaptions: nextSession.photoCaptions,
                        profilePrompts: nextSession.profilePrompts,
                      });
                    }
                    if (
                      nextSession.identityLabel !== undefined ||
                      nextSession.pronouns !== undefined ||
                      nextSession.showPrideBadge !== undefined
                    ) {
                      void saveIdentitySettingsInSupabase(nextSession.id, {
                        identityLabel: nextSession.identityLabel,
                        pronouns: nextSession.pronouns,
                        showPrideBadge: nextSession.showPrideBadge,
                      });
                    }
                  }
                }}
                onOpenPlans={() => setActiveTab('plans')}
                onOpenReviews={() => setActiveTab('reviews')}
                onOpenAdmin={() => setActiveTab('admin')}
                onOpenFounderVip={() => setFounderVipModalOpen(true)}
                onLogout={handleLogout}
                onResetApp={handleResetApp}
                onDeleteAccount={handleDeleteAccount}
              />
            </Suspense>
          )}

          {activeTab === 'admin' && (
            <Suspense fallback={<TabLoadingFallback />}>
              <AdminPanel
                isFounder={isFounder}
                externalSection={adminTargetSection}
                onExternalSectionConsumed={() => setAdminTargetSection(null)}
                onRefreshPublicData={() => void refreshPublicData()}
              />
            </Suspense>
          )}
        </main>
      )}

      {exampleNotice && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] p-3.5 rounded-xl bg-[#181B23] border border-white/15 text-xs text-zinc-100 text-center shadow-2xl"
        >
          {exampleNotice}
        </div>
      )}

      <OfflineIndicator />

      {filterModalOpen && (
        <Suspense fallback={null}>
          <FilterModal
            isOpen={filterModalOpen}
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(DEFAULT_FILTERS)}
            onClose={() => setFilterModalOpen(false)}
          />
        </Suspense>
      )}

      {justMatchedProfile && (
        <Suspense fallback={null}>
          <MatchModal
            profile={justMatchedProfile}
            myName={session?.name}
            myPhotoUrl={(session && Array.isArray(session.photos) && session.photos[0]) || session?.imageUrl}
            onStartChat={(profileId) => {
              setJustMatchedProfile(null);
              handleSelectMatch(profileId);
              setActiveTab('matches');
            }}
            onSendFirstMessage={(profileId, text) => {
              handleSendMessage(profileId, text);
              setJustMatchedProfile(null);
              handleSelectMatch(profileId);
              setActiveTab('matches');
            }}
            onClose={() => setJustMatchedProfile(null)}
          />
        </Suspense>
      )}

      {session && graceFaceModalOpen && (
        <Suspense fallback={null}>
          <FaceVerificationModal
            isOpen={graceFaceModalOpen}
            profileId={session.id}
            profileImageUrl={session.imageUrl}
            onClose={() => setGraceFaceModalOpen(false)}
            onGoToUploadPhoto={() => setActiveTab('profile')}
            onSubmitted={(result) => {
              setSession((prev) =>
                prev
                  ? {
                      ...prev,
                      selfieStatus: result.autoApproved ? 'approved' : 'pending',
                      verifiedSelfie: result.autoApproved,
                      faceMatchScore: result.faceMatchScore,
                      faceLivenessOk: result.faceLivenessOk,
                      selfieSubmittedAt: result.submittedAt,
                    }
                  : prev
              );
              if (result.autoApproved) {
                const alreadyWelcomed = hasSeenBlueWelcome(session.id);
                if (!alreadyWelcomed) {
                  markBlueWelcomeSeen(session.id);
                  const welcomeEntry = {
                    kind: 'welcome' as const,
                    action: 'Boas-vindas Selo Azul',
                    details: `Auto-aprovação concluída (${result.faceMatchScore ?? 0}%). Mensagem de boas-vindas com filtro exibida.`,
                  };
                  appendAgentAuditLog(welcomeEntry);
                  if (isFounder) {
                    void insertAgentAuditLog(welcomeEntry);
                  }
                }
                void showSystemNotification({
                  title: 'Trisal · Selo azul ativado!',
                  body: 'Identidade confirmada automaticamente. Use o filtro por cidade ou estado para começar.',
                  discreetTitle: 'Trisal',
                  discreetBody: 'Sua verificação foi concluída.',
                  tag: 'tria-verified',
                  onClick: () => setActiveTab('discover'),
                });
                setExampleNotice(
                  alreadyWelcomed
                    ? `Selo azul ativado (${result.faceMatchScore}% de compatibilidade)! Sua selfie não ficou salva.`
                    : `Selo azul ativado (${result.faceMatchScore}% de compatibilidade)! Todo o Brasil está liberado — use Filtros se quiser ajustar raio ou região.`
                );
              } else {
                setExampleNotice(
                  result.faceMatchScore !== null
                    ? `Selfie enviada para revisão humana (${result.faceMatchScore}% de compatibilidade).`
                    : 'Selfie enviada para revisão humana. O selo azul será liberado após aprovação.'
                );
              }
              window.setTimeout(() => setExampleNotice(null), 5000);
            }}
          />
        </Suspense>
      )}
      {session && founderVipModalOpen && isFounderVipActive(session) && (
        <Suspense fallback={null}>
          <FounderVipModal
            isOpen={founderVipModalOpen}
            name={session.name}
            vipNumber={session.founderVipNumber}
            expiresAt={session.founderVipExpiresAt}
            phrase={session.founderVipPhrase}
            onClose={handleCloseFounderVipModal}
          />
        </Suspense>
      )}
      {session && isFounder && (
        <Suspense fallback={null}>
          <FounderNotificationsCenter
            isFounder={isFounder}
            onOpenAdminSection={(target) => {
              setAdminTargetSection(target);
              setActiveTab('admin');
            }}
          />
        </Suspense>
      )}
      {session && isFounder && (
        <Suspense fallback={null}>
          <FounderNotificationsCenter
            isFounder={isFounder}
            onOpenAdminSection={(target) => {
              setAdminTargetSection(target);
              setActiveTab('admin');
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
