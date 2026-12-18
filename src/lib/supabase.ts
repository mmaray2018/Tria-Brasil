import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  BoostOrder,
  MatchRecord,
  OrderRecord,
  Profile,
  SafetyReview,
  SubscriptionOrder,
  UserSession,
} from '../types';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseUrl = rawUrl
  ? rawUrl.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '')
  : undefined;
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
)?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('seu-projeto') &&
    !supabaseUrl.includes('YOUR_SUPABASE')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function signInWithGoogleSupabase(): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Login com Google não está disponível no momento.' };
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/`,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  return { error: error ? error.message : null };
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Graceful cleanup
  }
}

export async function fetchMyProfileByAuthUserId(
  authUserId: string,
  fallbackEmail?: string
): Promise<UserSession | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('auth_user_id', authUserId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: String(data.id),
      name: String(data.name),
      ages: String(data.ages),
      authMethod: data.verified_phone ? 'phone' : 'google',
      email: fallbackEmail,
      type: data.type,
      city: String(data.city),
      state: String(data.state),
      ddd: String(data.ddd),
      bio: String(data.bio ?? ''),
      lookingFor: Array.isArray(data.looking_for) ? data.looking_for : [],
      dynamics: Array.isArray(data.dynamics) ? data.dynamics : [],
      boundaries: String(data.boundaries ?? ''),
      hosting: String(data.hosting ?? ''),
      discreetMode: Boolean(data.discreet_mode),
      verifiedPhone: Boolean(data.verified_phone),
      verifiedSelfie: Boolean(data.verified_selfie),
      verifiedAge18: Boolean(data.verified_age_18),
      onlySameState: Boolean(data.only_same_state),
      requireVerifiedChat: Boolean(data.require_verified_chat),
      planTier: (data.plan_tier as UserSession['planTier']) ?? 'free',
      priorityCredits: Number(data.priority_credits ?? 0),
      boostCredits: Number(data.boost_credits ?? 0),
      createdAt: String(data.created_at ?? new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export async function sendPhoneOtpSupabase(
  phoneE164: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Configuração ausente.' };
  const { error } = await supabase.auth.signInWithOtp({
    phone: phoneE164,
  });
  return { error: error ? error.message : null };
}

export async function verifyPhoneOtpSupabase(
  phoneE164: string,
  token: string
): Promise<{ userId: string | null; error: string | null }> {
  if (!supabase) return { userId: null, error: 'Configuração ausente.' };
  const { data, error } = await supabase.auth.verifyOtp({
    phone: phoneE164,
    token,
    type: 'sms',
  });
  return {
    userId: data.user?.id ?? null,
    error: error ? error.message : null,
  };
}

export async function upsertProfileToSupabase(
  session: UserSession,
  authUserId?: string
): Promise<void> {
  if (!supabase) return;
  try {
    const authRes = authUserId ? { userId: authUserId } : await supabase.auth.getUser().then((r) => ({ userId: r.data.user?.id }));
    await supabase.from('profiles').upsert({
      id: session.id,
      auth_user_id: authRes.userId ?? null,
      name: session.name,
      ages: session.ages,
      type: session.type,
      city: session.city,
      state: session.state,
      ddd: session.ddd,
      discreet_mode: session.discreetMode,
      verified_phone: session.verifiedPhone,
      verified_selfie: session.verifiedSelfie,
      verified_age_18: session.verifiedAge18,
      only_same_state: session.onlySameState,
      require_verified_chat: session.requireVerifiedChat,
      bio: session.bio,
      looking_for: session.lookingFor,
      dynamics: session.dynamics,
      boundaries: session.boundaries,
      hosting: session.hosting,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Graceful local fallback if RLS/schema is pending
  }
}

export async function fetchProfilesFromSupabase(): Promise<Profile[] | null> {
  if (!supabase) return null;
  try {
    const [{ data, error }, { data: scoresData }] = await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('profile_safety_scores').select('*'),
    ]);

    if (error || !data) return null;
    if (data.length === 0) return [];

    const scoreMap = new Map<
      string,
      { overall: number; consent: number; photoAccuracy: number; discretion: number; totalReviews: number }
    >();
    if (Array.isArray(scoresData)) {
      for (const s of scoresData) {
        scoreMap.set(String(s.profile_id), {
          overall: Number(s.overall_score ?? 5.0),
          consent: Number(s.consent_score ?? 5.0),
          photoAccuracy: Number(s.photo_accuracy_score ?? 5.0),
          discretion: Number(s.discretion_score ?? 5.0),
          totalReviews: Number(s.total_reviews ?? 0),
        });
      }
    }

    return data.map((row) => {
      const id = String(row.id);
      const safety = scoreMap.get(id) ?? {
        overall: 0,
        consent: 0,
        photoAccuracy: 0,
        discretion: 0,
        totalReviews: 0,
      };
      return {
        id,
        name: String(row.name),
        ages: String(row.ages),
        type: row.type,
        city: String(row.city),
        state: String(row.state),
        ddd: String(row.ddd),
        distanceKm: Number(row.distance_km ?? 8),
        imageUrl: row.image_url ? String(row.image_url) : null,
        discreetMode: Boolean(row.discreet_mode),
        verifiedPhone: Boolean(row.verified_phone),
        verifiedSelfie: Boolean(row.verified_selfie),
        verifiedAge18: Boolean(row.verified_age_18),
        headline: String(row.headline ?? ''),
        bio: String(row.bio ?? ''),
        lookingFor: Array.isArray(row.looking_for) ? row.looking_for : [],
        dynamics: Array.isArray(row.dynamics) ? row.dynamics : [],
        boundaries: String(row.boundaries ?? ''),
        hosting: String(row.hosting ?? ''),
        safety,
        likesYou: Boolean(row.likes_you),
      };
    });
  } catch {
    return null;
  }
}

export async function fetchReviewsFromSupabase(): Promise<SafetyReview[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('safety_reviews')
      .select('*, profiles:target_profile_id(name)')
      .order('created_at', { ascending: false })
      .limit(60);

    if (error || !data) return null;
    if (data.length === 0) return [];

    return data.map((row) => {
      const targetName =
        row.profiles && typeof row.profiles === 'object' && 'name' in row.profiles
          ? String((row.profiles as { name: string }).name)
          : String(row.target_profile_id);

      return {
        id: String(row.id),
        targetProfileId: String(row.target_profile_id),
        targetName,
        authorName: String(row.author_name),
        authorType: row.author_type,
        authorCity: String(row.author_city),
        createdAt: 'verificado',
        consentScore: Number(row.consent_score),
        photoAccuracyScore: Number(row.photo_accuracy_score),
        discretionScore: Number(row.discretion_score),
        comment: String(row.comment),
        highlights: Array.isArray(row.highlights) ? row.highlights : [],
        verifiedInteraction: Boolean(row.verified_interaction),
      };
    });
  } catch {
    return null;
  }
}

export async function recordSwipeInSupabase(
  swiperId: string,
  targetId: string,
  direction: 'left' | 'right' | 'super'
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('swipes').upsert({
      swiper_id: swiperId,
      target_id: targetId,
      direction,
    });
  } catch {
    // Graceful fallback
  }
}

export async function createMatchInSupabase(
  userId: string,
  match: MatchRecord
): Promise<void> {
  if (!supabase) return;
  try {
    const matchId = [userId, match.profileId].sort().join('__');
    await supabase.from('matches').upsert({
      id: matchId,
      user_a: userId,
      user_b: match.profileId,
      is_super: match.isSuper,
      photo_unlocked: match.photoUnlocked,
    });
  } catch {
    // Graceful fallback
  }
}

export async function sendMessageInSupabase(
  userId: string,
  targetProfileId: string,
  content: string
): Promise<void> {
  if (!supabase) return;
  try {
    const matchId = [userId, targetProfileId].sort().join('__');
    await supabase.from('messages').insert({
      match_id: matchId,
      sender_id: userId,
      content,
    });
  } catch {
    // Graceful fallback
  }
}

export async function recordBlockInSupabase(
  blockerId: string,
  blockedId: string
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('blocks').upsert({
      blocker_id: blockerId,
      blocked_id: blockedId,
    });
  } catch {
    // Graceful fallback
  }
}

export async function createReviewInSupabase(
  authorProfileId: string,
  review: Omit<SafetyReview, 'id' | 'createdAt'>
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('safety_reviews').insert({
      target_profile_id: review.targetProfileId,
      author_profile_id: authorProfileId,
      author_name: review.authorName,
      author_type: review.authorType,
      author_city: review.authorCity,
      consent_score: review.consentScore,
      photo_accuracy_score: review.photoAccuracyScore,
      discretion_score: review.discretionScore,
      comment: review.comment,
      highlights: review.highlights,
      verified_interaction: review.verifiedInteraction,
    });
  } catch {
    // Graceful fallback
  }
}

const CYCLE_LABEL: Record<string, string> = {
  monthly: 'Mensal',
  quarterly: 'Trimestral',
  yearly: 'Anual',
};

const BOOST_LABEL: Record<string, string> = {
  priority_pack: '5 Conexões Prioritárias',
  local_boost: 'Destaque Local 24h',
  verification_fast_track: 'Verificação Prioritária',
};

export async function createSubscriptionOrderInSupabase(
  order: SubscriptionOrder
): Promise<void> {
  if (!supabase) return;
  try {
    const { data: authData } = await supabase.auth.getUser();
    await supabase.from('subscriptions').insert({
      profile_id: order.profileId,
      auth_user_id: authData.user?.id ?? null,
      plan_tier: order.planTier,
      billing_cycle: order.billingCycle,
      amount_brl: order.amountBrl,
      payment_method: order.paymentMethod,
      status: 'pending_payment',
      external_reference: order.externalReference,
    });
  } catch {
    // Graceful local fallback if Tab 6 SQL or auth session is pending
  }
}

export async function createBoostOrderInSupabase(
  order: BoostOrder
): Promise<void> {
  if (!supabase) return;
  try {
    const { data: authData } = await supabase.auth.getUser();
    await supabase.from('boost_orders').insert({
      profile_id: order.profileId,
      auth_user_id: authData.user?.id ?? null,
      item_type: order.itemType,
      quantity: order.quantity,
      amount_brl: order.amountBrl,
      payment_method: order.paymentMethod,
      status: 'pending_payment',
      external_reference: order.externalReference,
    });
  } catch {
    // Graceful local fallback if Tab 6 SQL or auth session is pending
  }
}

export async function fetchMyOrdersFromSupabase(
  profileId: string
): Promise<OrderRecord[] | null> {
  if (!supabase) return null;
  try {
    const [subsRes, boostsRes] = await Promise.all([
      supabase
        .from('subscriptions')
        .select('*')
        .eq('profile_id', profileId)
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('boost_orders')
        .select('*')
        .eq('profile_id', profileId)
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

    if (subsRes.error || boostsRes.error) return null;

    const subs: SubscriptionOrder[] = (subsRes.data ?? []).map((row) => ({
      id: String(row.id),
      profileId: String(row.profile_id),
      kind: 'subscription',
      planTier: row.plan_tier,
      billingCycle: row.billing_cycle,
      label: `${row.plan_tier === 'black' ? 'TRÍA Black' : 'TRÍA Plus'} · ${
        CYCLE_LABEL[String(row.billing_cycle)] ?? String(row.billing_cycle)
      }`,
      amountBrl: Number(row.amount_brl),
      paymentMethod: row.payment_method,
      status: row.status,
      externalReference: String(row.external_reference),
      createdAt: String(row.created_at),
    }));

    const boosts: BoostOrder[] = (boostsRes.data ?? []).map((row) => ({
      id: String(row.id),
      profileId: String(row.profile_id),
      kind: 'boost',
      itemType: row.item_type,
      quantity: Number(row.quantity ?? 1),
      label: BOOST_LABEL[String(row.item_type)] ?? 'Crédito avulso',
      amountBrl: Number(row.amount_brl),
      paymentMethod: row.payment_method,
      status: row.status,
      externalReference: String(row.external_reference),
      createdAt: String(row.created_at),
    }));

    return [...subs, ...boosts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return null;
  }
}

