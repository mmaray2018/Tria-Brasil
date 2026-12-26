import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AdminAuthUser,
  AdminBlockedAccountRow,
  AdminBlockRow,
  AdminMatchRow,
  AdminMessageRow,
  AdminProfileRow,
  AdminReviewRow,
  AdminSecurityEventRow,
  AdminSiteVisitRow,
  AdminSwipeRow,
  BoostOrder,
  ChatMessage,
  FounderDashboardData,
  IdentityLabel,
  IncomingLikeRecord,
  MatchRecord,
  OrderRecord,
  OrderStatus,
  OutgoingLikeRecord,
  PlanTier,
  PresenceMode,
  Profile,
  ProfilePromptItem,
  SafetyReview,
  SubscriptionOrder,
  UserRole,
  UserSession,
} from '../types';
import { sanitizeIdentityLabel, sanitizePronouns } from './inclusion';
import type { AgentBannerRecord, BannerMetrics } from './bannerAgent';
import type { AgentAuditEntry } from './triaRulesAgent';

export const FOUNDER_EMAIL = 'rosspowdark@gmail.com';

export function isFounderEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === FOUNDER_EMAIL);
}

function sanitizePhotoCaptions(raw: unknown): Record<number, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<number, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const idx = Number(k);
    if (!Number.isInteger(idx) || idx < 0 || idx > 5) continue;
    if (typeof v === 'string' && v.trim()) {
      out[idx] = v.trim().slice(0, 60);
    }
  }
  return out;
}

function sanitizeProfilePrompts(raw: unknown): ProfilePromptItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ProfilePromptItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const q = typeof rec.question === 'string' ? rec.question.trim() : '';
    const a = typeof rec.answer === 'string' ? rec.answer.trim().slice(0, 140) : '';
    if (!q || !a) continue;
    out.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id : `pr_${out.length}`,
      question: q.slice(0, 80),
      answer: a,
    });
    if (out.length >= 3) break;
  }
  return out;
}

function sanitizeImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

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

    const resolvedEmail = (data.email ? String(data.email) : fallbackEmail) ?? undefined;
    const resolvedRole: UserRole =
      data.role === 'founder' || isFounderEmail(resolvedEmail) ? 'founder' : 'member';

    return {
      id: String(data.id),
      name: String(data.name),
      ages: String(data.ages),
      authMethod: data.verified_phone ? 'phone' : 'google',
      email: resolvedEmail,
      type: data.type,
      city: String(data.city),
      state: String(data.state),
      ddd: String(data.ddd),
      imageUrl: sanitizeImageUrl(data.image_url),
      photos: (() => {
        const rawList = Array.isArray(data.photos)
          ? data.photos
              .map((item: unknown) => sanitizeImageUrl(item))
              .filter((u: string | null): u is string => Boolean(u))
          : [];
        if (rawList.length > 0) return rawList.slice(0, 6);
        const single = sanitizeImageUrl(data.image_url);
        return single ? [single] : [];
      })(),
      bio: String(data.bio ?? ''),
      lookingFor: Array.isArray(data.looking_for) ? data.looking_for : [],
      dynamics: Array.isArray(data.dynamics) ? data.dynamics : [],
      boundaries: String(data.boundaries ?? ''),
      hosting: String(data.hosting ?? ''),
      discreetMode: Boolean(data.discreet_mode),
      verifiedPhone: Boolean(data.verified_phone),
      verifiedSelfie: Boolean(data.verified_selfie),
      selfieStatus: (data.selfie_status as UserSession['selfieStatus']) ?? 'none',
      faceMatchScore:
        data.face_match_score !== null && data.face_match_score !== undefined
          ? Number(data.face_match_score)
          : null,
      faceLivenessOk: Boolean(data.face_liveness_ok),
      selfieSubmittedAt: data.selfie_submitted_at ? String(data.selfie_submitted_at) : null,
      verifiedAge18: Boolean(data.verified_age_18),
      onlySameState: Boolean(data.only_same_state),
      requireVerifiedChat: Boolean(data.require_verified_chat),
      notifyRegionalNew: Boolean(data.notify_regional_new),
      planTier: (data.plan_tier as UserSession['planTier']) ?? 'free',
      priorityCredits: Number(data.priority_credits ?? 0),
      boostCredits: Number(data.boost_credits ?? 0),
      role: resolvedRole,
      presenceMode:
        data.presence_mode === 'hidden' ||
        data.presence_mode === 'active_today' ||
        data.presence_mode === 'open_now'
          ? (data.presence_mode as PresenceMode)
          : 'active_today',
      dailyNote: data.daily_note ? String(data.daily_note) : null,
      dailyNoteAt: data.daily_note_at ? String(data.daily_note_at) : null,
      photoCaptions: sanitizePhotoCaptions(data.photo_captions),
      profilePrompts: sanitizeProfilePrompts(data.profile_prompts),
      identityLabel: sanitizeIdentityLabel(data.identity_label),
      pronouns: sanitizePronouns(data.pronouns),
      showPrideBadge: Boolean(data.show_pride_badge),
      isFounderVip: Boolean(data.is_founder_vip),
      founderVipNumber:
        data.founder_vip_number !== null && data.founder_vip_number !== undefined
          ? Number(data.founder_vip_number)
          : null,
      founderVipExpiresAt: data.founder_vip_expires_at ? String(data.founder_vip_expires_at) : null,
      founderVipPhrase: data.founder_vip_phrase ? String(data.founder_vip_phrase) : null,
      founderVipSeenAt: data.founder_vip_seen_at ? String(data.founder_vip_seen_at) : null,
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
    const authRes = authUserId
      ? { userId: authUserId }
      : await supabase.auth.getUser().then((r) => ({ userId: r.data.user?.id }));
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

export async function savePresenceAndNoteInSupabase(
  profileId: string,
  payload: {
    presenceMode?: PresenceMode;
    dailyNote?: string | null;
    dailyNoteAt?: string | null;
  }
): Promise<void> {
  if (!supabase) return;
  try {
    const updateBody: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (payload.presenceMode !== undefined) {
      updateBody.presence_mode = payload.presenceMode;
    }
    if (payload.dailyNote !== undefined) {
      updateBody.daily_note = payload.dailyNote;
    }
    if (payload.dailyNoteAt !== undefined) {
      updateBody.daily_note_at = payload.dailyNoteAt;
    }
    const { error } = await supabase.from('profiles').update(updateBody).eq('id', profileId);
    if (error) {
      // Touch updated_at gracefully if optional Aba 19 columns don't exist yet
      await supabase
        .from('profiles')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', profileId);
    }
  } catch {
    // Graceful non-blocking fallback
  }
}

export async function fetchProfilesFromSupabase(): Promise<Profile[] | null> {
  if (!supabase) return null;
  try {
    const baseSelect =
      'id, name, ages, type, city, state, ddd, distance_km, image_url, discreet_mode, verified_phone, verified_selfie, verified_age_18, headline, bio, looking_for, dynamics, boundaries, hosting, likes_you, created_at, updated_at';
    const [profilesRes, { data: scoresData }] = await Promise.all([
      supabase
        .from('profiles')
        .select(
          `${baseSelect}, photos, presence_mode, daily_note, daily_note_at, photo_captions, profile_prompts, identity_label, pronouns, show_pride_badge, is_founder_vip, founder_vip_number, founder_vip_expires_at, founder_vip_phrase`
        )
        .order('created_at', { ascending: false })
        .limit(50),
      supabase.from('profile_safety_scores').select('*'),
    ]);

    let data = profilesRes.data as Array<Record<string, unknown>> | null;
    let error = profilesRes.error;
    if (error) {
      // Fallback if Aba 23 (VIP Fundador) isn't executed yet
      const withAba22Res = await supabase
        .from('profiles')
        .select(
          `${baseSelect}, photos, presence_mode, daily_note, daily_note_at, photo_captions, profile_prompts, identity_label, pronouns, show_pride_badge`
        )
        .order('created_at', { ascending: false })
        .limit(50);
      data = withAba22Res.data as Array<Record<string, unknown>> | null;
      error = withAba22Res.error;
    }
    if (error) {
      // Fallback if Aba 22 (`identity_label`/`pronouns`/`show_pride_badge`) isn't executed yet
      const withAba21Res = await supabase
        .from('profiles')
        .select(
          `${baseSelect}, photos, presence_mode, daily_note, daily_note_at, photo_captions, profile_prompts`
        )
        .order('created_at', { ascending: false })
        .limit(50);
      data = withAba21Res.data as Array<Record<string, unknown>> | null;
      error = withAba21Res.error;
    }
    if (error) {
      // Fallback if Aba 21 (`photo_captions`/`profile_prompts`) isn't executed yet
      const withPresenceRes = await supabase
        .from('profiles')
        .select(`${baseSelect}, photos, presence_mode, daily_note, daily_note_at`)
        .order('created_at', { ascending: false })
        .limit(50);
      data = withPresenceRes.data as Array<Record<string, unknown>> | null;
      error = withPresenceRes.error;
    }
    if (error) {
      // Fallback if Aba 19 (`presence_mode`/`daily_note`) isn't executed yet
      const withPhotosRes = await supabase
        .from('profiles')
        .select(`${baseSelect}, photos`)
        .order('created_at', { ascending: false })
        .limit(50);
      data = withPhotosRes.data as Array<Record<string, unknown>> | null;
      error = withPhotosRes.error;
    }
    if (error) {
      // Graceful fallback if Aba 18 (`photos`) hasn't been executed yet
      const fallbackRes = await supabase
        .from('profiles')
        .select(baseSelect)
        .order('created_at', { ascending: false })
        .limit(50);
      data = fallbackRes.data as Array<Record<string, unknown>> | null;
      error = fallbackRes.error;
    }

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
        type: row.type as Profile['type'],
        city: String(row.city),
        state: String(row.state),
        ddd: String(row.ddd),
        distanceKm: Number(row.distance_km ?? 8),
        imageUrl: sanitizeImageUrl(row.image_url),
        photos: (() => {
          const rawList = Array.isArray(row.photos)
            ? row.photos
                .map((item: unknown) => sanitizeImageUrl(item))
                .filter((u: string | null): u is string => Boolean(u))
            : [];
          if (rawList.length > 0) return rawList.slice(0, 6);
          const single = sanitizeImageUrl(row.image_url);
          return single ? [single] : [];
        })(),
        discreetMode: Boolean(row.discreet_mode),
        verifiedPhone: Boolean(row.verified_phone),
        verifiedSelfie: Boolean(row.verified_selfie),
        verifiedAge18: Boolean(row.verified_age_18),
        headline: String(row.headline ?? ''),
        bio: String(row.bio ?? ''),
        lookingFor: Array.isArray(row.looking_for) ? row.looking_for.map(String) : [],
        dynamics: Array.isArray(row.dynamics) ? row.dynamics.map(String) : [],
        boundaries: String(row.boundaries ?? ''),
        hosting: String(row.hosting ?? ''),
        safety,
        likesYou: Boolean(row.likes_you),
        lastActiveAt: row.updated_at
          ? String(row.updated_at)
          : row.created_at
            ? String(row.created_at)
            : null,
        presenceMode:
          row.presence_mode === 'hidden' ||
          row.presence_mode === 'active_today' ||
          row.presence_mode === 'open_now'
            ? (row.presence_mode as PresenceMode)
            : 'active_today',
        dailyNote: row.daily_note ? String(row.daily_note) : null,
        dailyNoteAt: row.daily_note_at ? String(row.daily_note_at) : null,
        photoCaptions: sanitizePhotoCaptions(row.photo_captions),
        profilePrompts: sanitizeProfilePrompts(row.profile_prompts),
        identityLabel: sanitizeIdentityLabel(row.identity_label),
        pronouns: sanitizePronouns(row.pronouns),
        showPrideBadge: Boolean(row.show_pride_badge),
        isFounderVip: Boolean(row.is_founder_vip),
        founderVipNumber:
          row.founder_vip_number !== null && row.founder_vip_number !== undefined
            ? Number(row.founder_vip_number)
            : null,
        founderVipExpiresAt: row.founder_vip_expires_at ? String(row.founder_vip_expires_at) : null,
        founderVipPhrase: row.founder_vip_phrase ? String(row.founder_vip_phrase) : null,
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
): Promise<{ ok: boolean }> {
  if (!supabase) return { ok: false };
  try {
    const { error } = await supabase.from('swipes').upsert({
      swiper_id: swiperId,
      target_id: targetId,
      direction,
    });
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

export async function fetchMySwipedIdsFromSupabase(
  myProfileId: string
): Promise<string[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('swipes')
      .select('target_id')
      .eq('swiper_id', myProfileId)
      .limit(500);
    if (error || !data) return null;
    return data.map((row) => String(row.target_id));
  } catch {
    return null;
  }
}

export async function fetchMyOutgoingLikesFromSupabase(
  myProfileId: string
): Promise<OutgoingLikeRecord[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('swipes')
      .select('target_id, direction, created_at')
      .eq('swiper_id', myProfileId)
      .in('direction', ['right', 'super'])
      .order('created_at', { ascending: false })
      .limit(200);
    if (error || !data) return null;
    return data.map((row) => ({
      profileId: String(row.target_id),
      direction: row.direction === 'super' ? 'super' : 'right',
      createdAt: String(row.created_at ?? new Date().toISOString()),
    }));
  } catch {
    return null;
  }
}

export async function fetchIncomingLikesFromSupabase(): Promise<IncomingLikeRecord[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_incoming_likes');
    if (error || !Array.isArray(data)) return null;
    return data.map((row) => ({
      profileId: String(row.swiper_id),
      direction: row.direction === 'super' ? 'super' : 'right',
      createdAt: String(row.created_at ?? new Date().toISOString()),
    }));
  } catch {
    return null;
  }
}

export async function checkMatchExistsInSupabase(
  userId: string,
  targetProfileId: string
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const matchId = [userId, targetProfileId].sort().join('__');
    const { data, error } = await supabase
      .from('matches')
      .select('id')
      .eq('id', matchId)
      .maybeSingle();
    return !error && Boolean(data);
  } catch {
    return false;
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

export async function updateMatchPhotoUnlockedInSupabase(
  userId: string,
  targetProfileId: string,
  photoUnlocked: boolean
): Promise<void> {
  if (!supabase) return;
  try {
    const matchId = [userId, targetProfileId].sort().join('__');
    await supabase
      .from('matches')
      .update({ photo_unlocked: photoUnlocked })
      .eq('id', matchId);
  } catch {
    // Graceful fallback
  }
}

export async function fetchMatchesAndMessagesFromSupabase(
  myProfileId: string
): Promise<MatchRecord[] | null> {
  if (!supabase) return null;
  try {
    const { data: matchRows, error: matchErr } = await supabase
      .from('matches')
      .select('id, user_a, user_b, is_super, photo_unlocked, created_at')
      .or(`user_a.eq.${myProfileId},user_b.eq.${myProfileId}`)
      .order('created_at', { ascending: false })
      .limit(100);

    if (matchErr || !matchRows) return null;
    if (matchRows.length === 0) return [];

    const matchIds = matchRows.map((m) => String(m.id));
    let msgRows: Array<Record<string, unknown>> | null = null;
    const extMsgs = await supabase
      .from('messages')
      .select('id, match_id, sender_id, content, created_at, liked, read_at')
      .in('match_id', matchIds)
      .order('created_at', { ascending: true })
      .limit(1000);

    if (!extMsgs.error && extMsgs.data) {
      msgRows = extMsgs.data as Array<Record<string, unknown>>;
    } else {
      const baseMsgs = await supabase
        .from('messages')
        .select('id, match_id, sender_id, content, created_at')
        .in('match_id', matchIds)
        .order('created_at', { ascending: true })
        .limit(1000);
      msgRows = baseMsgs.data as Array<Record<string, unknown>> | null;
    }

    const msgsByMatch = new Map<string, ChatMessage[]>();
    if (Array.isArray(msgRows)) {
      for (const row of msgRows) {
        const mId = String(row.match_id);
        const list = msgsByMatch.get(mId) ?? [];
        const createdDate = new Date(String(row.created_at));
        const timeStr = Number.isNaN(createdDate.getTime())
          ? ''
          : createdDate.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            });
        const senderId = String(row.sender_id);
        list.push({
          id: String(row.id),
          sender: senderId === 'system' ? 'system' : senderId === myProfileId ? 'me' : 'them',
          text: String(row.content),
          timestamp: timeStr,
          liked: Boolean(row.liked),
          readAt: row.read_at ? String(row.read_at) : null,
        });
        msgsByMatch.set(mId, list);
      }
    }

    return matchRows.map((m) => {
      const mId = String(m.id);
      const userA = String(m.user_a);
      const userB = String(m.user_b);
      const partnerId = userA === myProfileId ? userB : userA;
      const createdIso = String(m.created_at ?? new Date().toISOString());
      const createdDate = new Date(createdIso);
      const timeStr = Number.isNaN(createdDate.getTime())
        ? ''
        : createdDate.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          });
      const dbMessages = msgsByMatch.get(mId) ?? [];
      const messages: ChatMessage[] =
        dbMessages.length > 0
          ? [
              {
                id: `sys_match_${mId}`,
                sender: 'system',
                text: m.is_super ? 'Conexão Prioritária confirmada' : 'Match mútuo confirmado',
                timestamp: timeStr,
              },
              ...dbMessages,
            ]
          : [
              {
                id: `sys_match_${mId}`,
                sender: 'system',
                text: m.is_super
                  ? 'Conexão Prioritária confirmada — mande a primeira mensagem!'
                  : 'Match mútuo confirmado — mande a primeira mensagem!',
                timestamp: timeStr,
              },
            ];

      return {
        profileId: partnerId,
        matchedAt: createdIso,
        isSuper: Boolean(m.is_super),
        photoUnlocked: Boolean(m.photo_unlocked),
        unreadCount: 0,
        messages,
      };
    });
  } catch {
    return null;
  }
}

export async function sendMessageInSupabase(
  userId: string,
  targetProfileId: string,
  content: string
): Promise<string | null> {
  if (!supabase) return null;
  try {
    const matchId = [userId, targetProfileId].sort().join('__');
    const { data, error } = await supabase
      .from('messages')
      .insert({
        match_id: matchId,
        sender_id: userId,
        content,
      })
      .select('id')
      .maybeSingle();
    if (error || !data) return null;
    return String(data.id);
  } catch {
    return null;
  }
}

export async function toggleMessageLikeInSupabase(
  messageId: string,
  liked: boolean
): Promise<void> {
  if (!supabase || messageId.startsWith('me_') || messageId.startsWith('them_') || messageId.startsWith('sys_')) {
    return;
  }
  try {
    await supabase.from('messages').update({ liked }).eq('id', messageId);
  } catch {
    // Graceful fallback if Aba 18 SQL hasn't been executed yet
  }
}

export async function markMatchMessagesReadInSupabase(
  userId: string,
  targetProfileId: string
): Promise<void> {
  if (!supabase) return;
  try {
    const matchId = [userId, targetProfileId].sort().join('__');
    await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('match_id', matchId)
      .neq('sender_id', userId)
      .is('read_at', null);
  } catch {
    // Graceful fallback if Aba 18 SQL hasn't been executed yet
  }
}

export async function unmatchInSupabase(
  userId: string,
  targetProfileId: string
): Promise<void> {
  if (!supabase) return;
  try {
    const matchId = [userId, targetProfileId].sort().join('__');
    await supabase.from('matches').delete().eq('id', matchId);
  } catch {
    // Graceful fallback if Aba 18 SQL hasn't been executed yet
  }
}

export async function saveRegionalAlertPrefInSupabase(
  profileId: string,
  enabled: boolean
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase
      .from('profiles')
      .update({ notify_regional_new: enabled, updated_at: new Date().toISOString() })
      .eq('id', profileId);
  } catch {
    // Graceful fallback if Aba 14 SQL has not been applied yet
  }
}

export async function recordBlockInSupabase(
  blockerId: string,
  blockedId: string,
  reason?: string
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('blocks').upsert(
      {
        blocker_id: blockerId,
        blocked_id: blockedId,
        reason: reason ? reason.slice(0, 360) : null,
      },
      { onConflict: 'blocker_id,blocked_id' }
    );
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
      label: `${row.plan_tier === 'black' ? 'Trisal Black' : 'Trisal Plus'} · ${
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

export async function fetchFounderDashboardData(): Promise<{
  data: FounderDashboardData | null;
  error: string | null;
}> {
  if (!supabase) {
    return { data: null, error: 'Conexão com o banco não está configurada.' };
  }

  const { data: userRes } = await supabase.auth.getUser();
  if (!isFounderEmail(userRes.user?.email)) {
    return { data: null, error: 'Acesso exclusivo do Criador e Fundador.' };
  }

  try {
    const [
      authUsersRes,
      profilesRes,
      swipesRes,
      matchesRes,
      messagesRes,
      reviewsRes,
      blocksRes,
      subsRes,
      boostsRes,
      secEventsRes,
      blockedAccRes,
      visitsRes,
    ] = await Promise.all([
      supabase.rpc('founder_list_auth_users'),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('swipes').select('*').order('created_at', { ascending: false }).limit(300),
      supabase.from('matches').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(300),
      supabase
        .from('safety_reviews')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase.from('blocks').select('*').order('created_at', { ascending: false }).limit(200),
      supabase
        .from('subscriptions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('boost_orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('security_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150),
      supabase
        .from('blocked_accounts')
        .select('*')
        .order('blocked_at', { ascending: false })
        .limit(150),
      supabase
        .from('site_visits')
        .select('*')
        .order('last_seen_at', { ascending: false })
        .limit(250),
    ]);

    const authUsers: AdminAuthUser[] =
      !authUsersRes.error && Array.isArray(authUsersRes.data)
        ? authUsersRes.data.map((u) => ({
            id: String(u.id),
            email: u.email ? String(u.email) : null,
            phone: u.phone ? String(u.phone) : null,
            provider: String(u.provider ?? 'email'),
            createdAt: String(u.created_at),
            lastSignInAt: u.last_sign_in_at ? String(u.last_sign_in_at) : null,
          }))
        : [];

    const authEmailById = new Map<string, string>();
    for (const u of authUsers) {
      if (u.email) authEmailById.set(u.id, u.email);
    }

    const profiles: AdminProfileRow[] = (profilesRes.data ?? []).map((row) => {
      const linkedAuthId = row.auth_user_id ? String(row.auth_user_id) : null;
      return {
        id: String(row.id),
        authUserId: linkedAuthId,
        email: linkedAuthId ? (authEmailById.get(linkedAuthId) ?? null) : null,
        name: String(row.name),
        ages: String(row.ages),
        type: row.type,
        city: String(row.city),
        state: String(row.state),
        ddd: String(row.ddd),
        role: row.role === 'founder' ? 'founder' : 'member',
        planTier: (row.plan_tier as PlanTier) ?? 'free',
        priorityCredits: Number(row.priority_credits ?? 0),
        boostCredits: Number(row.boost_credits ?? 0),
        discreetMode: Boolean(row.discreet_mode),
        verifiedPhone: Boolean(row.verified_phone),
        verifiedSelfie: Boolean(row.verified_selfie),
        imageUrl: sanitizeImageUrl(row.image_url),
        selfiePath: row.selfie_path ? String(row.selfie_path) : null,
        selfieStatus: (row.selfie_status as AdminProfileRow['selfieStatus']) ?? 'none',
        faceMatchScore:
          row.face_match_score !== null && row.face_match_score !== undefined
            ? Number(row.face_match_score)
            : null,
        faceLivenessOk: Boolean(row.face_liveness_ok),
        selfieSubmittedAt: row.selfie_submitted_at ? String(row.selfie_submitted_at) : null,
        isFounderVip: Boolean(row.is_founder_vip),
        founderVipNumber:
          row.founder_vip_number !== null && row.founder_vip_number !== undefined
            ? Number(row.founder_vip_number)
            : null,
        founderVipExpiresAt: row.founder_vip_expires_at ? String(row.founder_vip_expires_at) : null,
        founderVipPhrase: row.founder_vip_phrase ? String(row.founder_vip_phrase) : null,
        founderVipSeenAt: row.founder_vip_seen_at ? String(row.founder_vip_seen_at) : null,
        lastLogoutAt: row.last_logout_at ? String(row.last_logout_at) : null,
        createdAt: String(row.created_at),
      };
    });

    const swipes: AdminSwipeRow[] = (swipesRes.data ?? []).map((row) => ({
      id: String(row.id),
      swiperId: String(row.swiper_id),
      targetId: String(row.target_id),
      direction: row.direction,
      createdAt: String(row.created_at),
    }));

    const matches: AdminMatchRow[] = (matchesRes.data ?? []).map((row) => ({
      id: String(row.id),
      userA: String(row.user_a),
      userB: String(row.user_b),
      isSuper: Boolean(row.is_super),
      photoUnlocked: Boolean(row.photo_unlocked),
      createdAt: String(row.created_at),
    }));

    const messages: AdminMessageRow[] = (messagesRes.data ?? []).map((row) => ({
      id: String(row.id),
      matchId: String(row.match_id),
      senderId: String(row.sender_id),
      content: String(row.content),
      createdAt: String(row.created_at),
    }));

    const reviews: AdminReviewRow[] = (reviewsRes.data ?? []).map((row) => ({
      id: String(row.id),
      targetProfileId: String(row.target_profile_id),
      authorProfileId: String(row.author_profile_id),
      authorName: String(row.author_name),
      authorType: String(row.author_type),
      authorCity: String(row.author_city),
      consentScore: Number(row.consent_score),
      photoAccuracyScore: Number(row.photo_accuracy_score),
      discretionScore: Number(row.discretion_score),
      comment: String(row.comment),
      createdAt: String(row.created_at),
    }));

    const blocks: AdminBlockRow[] = (blocksRes.data ?? []).map((row) => ({
      id: String(row.id),
      blockerId: String(row.blocker_id),
      blockedId: String(row.blocked_id),
      reason: row.reason ? String(row.reason) : null,
      createdAt: String(row.created_at),
    }));

    const ordersAvailable = !subsRes.error && !boostsRes.error;
    const subs: SubscriptionOrder[] = !subsRes.error
      ? (subsRes.data ?? []).map((row) => ({
          id: String(row.id),
          profileId: String(row.profile_id),
          kind: 'subscription',
          planTier: row.plan_tier,
          billingCycle: row.billing_cycle,
          label: `${row.plan_tier === 'black' ? 'Trisal Black' : 'Trisal Plus'} · ${
            CYCLE_LABEL[String(row.billing_cycle)] ?? String(row.billing_cycle)
          }`,
          amountBrl: Number(row.amount_brl),
          paymentMethod: row.payment_method,
          status: row.status,
          externalReference: String(row.external_reference),
          createdAt: String(row.created_at),
        }))
      : [];

    const boosts: BoostOrder[] = !boostsRes.error
      ? (boostsRes.data ?? []).map((row) => ({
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
        }))
      : [];

    const orders = [...subs, ...boosts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const securityAvailable = !secEventsRes.error && !blockedAccRes.error;
    const securityEvents: AdminSecurityEventRow[] = !secEventsRes.error
      ? (secEventsRes.data ?? []).map((row) => ({
          id: String(row.id),
          eventType: String(row.event_type),
          severity: row.severity,
          actorAuthId: row.actor_auth_id ? String(row.actor_auth_id) : null,
          actorProfileId: row.actor_profile_id ? String(row.actor_profile_id) : null,
          details: String(row.details ?? ''),
          actionTaken: String(row.action_taken ?? 'registrado'),
          resolved: Boolean(row.resolved),
          createdAt: String(row.created_at),
        }))
      : [];

    const blockedAccounts: AdminBlockedAccountRow[] = !blockedAccRes.error
      ? (blockedAccRes.data ?? []).map((row) => ({
          id: String(row.id),
          authUserId: row.auth_user_id ? String(row.auth_user_id) : null,
          profileId: row.profile_id ? String(row.profile_id) : null,
          reason: String(row.reason ?? 'Bloqueado pelo painel'),
          severity: row.severity,
          autoBlocked: Boolean(row.auto_blocked),
          active: Boolean(row.active),
          blockedAt: String(row.blocked_at),
          unblockedAt: row.unblocked_at ? String(row.unblocked_at) : null,
        }))
      : [];

    const visitsAvailable = !visitsRes.error;
    const siteVisits: AdminSiteVisitRow[] = !visitsRes.error
      ? (visitsRes.data ?? []).map((row) => ({
          id: String(row.id),
          sessionKey: String(row.session_key ?? ''),
          country: String(row.country ?? 'Não identificado'),
          countryCode: String(row.country_code ?? ''),
          region: String(row.region ?? 'Não identificado'),
          city: String(row.city ?? 'Não identificado'),
          deviceType:
            row.device_type === 'mobile' || row.device_type === 'tablet'
              ? row.device_type
              : 'desktop',
          os: String(row.os ?? 'Outro'),
          browser: String(row.browser ?? 'Outro'),
          language: String(row.language ?? ''),
          timezone: String(row.timezone ?? ''),
          pagePath: String(row.page_path ?? '/'),
          referrer: String(row.referrer ?? ''),
          authUserId: row.auth_user_id ? String(row.auth_user_id) : null,
          profileId: row.profile_id ? String(row.profile_id) : null,
          isSignup: Boolean(row.is_signup),
          firstSeenAt: String(row.first_seen_at),
          lastSeenAt: String(row.last_seen_at),
        }))
      : [];

    return {
      data: {
        authUsers,
        profiles,
        swipes,
        matches,
        messages,
        reviews,
        blocks,
        orders,
        securityEvents,
        blockedAccounts,
        siteVisits,
        authRpcAvailable: !authUsersRes.error,
        ordersAvailable,
        securityAvailable,
        visitsAvailable,
        authRpcError: authUsersRes.error?.message ?? null,
        ordersError: subsRes.error?.message ?? boostsRes.error?.message ?? null,
        securityError: secEventsRes.error?.message ?? blockedAccRes.error?.message ?? null,
        visitsError: visitsRes.error?.message ?? null,
      },
      error: null,
    };
  } catch {
    return {
      data: null,
      error: 'Não foi possível carregar os dados. Confira se a Aba 7 do SQL foi executada.',
    };
  }
}

export async function founderUpdateProfile(
  profileId: string,
  patch: Partial<{
    verified_selfie: boolean;
    selfie_status: 'none' | 'pending' | 'approved' | 'rejected';
    selfie_path: string | null;
    verified_phone: boolean;
    plan_tier: PlanTier;
    priority_credits: number;
    boost_credits: number;
  }>
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase.from('profiles').update(patch).eq('id', profileId);
  return { error: error ? error.message : null };
}

export async function founderDeleteProfile(
  profileId: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase.from('profiles').delete().eq('id', profileId);
  return { error: error ? error.message : null };
}

export async function founderDeleteMessage(
  messageId: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase.from('messages').delete().eq('id', messageId);
  return { error: error ? error.message : null };
}

export async function founderDeleteReview(
  reviewId: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase.from('safety_reviews').delete().eq('id', reviewId);
  return { error: error ? error.message : null };
}

export async function founderDeleteBlock(
  blockId: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase.from('blocks').delete().eq('id', blockId);
  return { error: error ? error.message : null };
}

export async function founderUpdateOrderStatus(
  order: OrderRecord,
  nextStatus: OrderStatus,
  currentProfile?: AdminProfileRow
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const table = order.kind === 'subscription' ? 'subscriptions' : 'boost_orders';
  const { error } = await supabase
    .from(table)
    .update({ status: nextStatus })
    .eq('id', order.id);

  if (error) return { error: error.message };

  if (nextStatus === 'active') {
    if (order.kind === 'subscription') {
      await supabase
        .from('profiles')
        .update({ plan_tier: order.planTier })
        .eq('id', order.profileId);
    } else if (order.itemType === 'priority_pack') {
      await supabase
        .from('profiles')
        .update({
          priority_credits: (currentProfile?.priorityCredits ?? 0) + order.quantity,
        })
        .eq('id', order.profileId);
    } else if (order.itemType === 'local_boost') {
      await supabase
        .from('profiles')
        .update({
          boost_credits: (currentProfile?.boostCredits ?? 0) + order.quantity,
        })
        .eq('id', order.profileId);
    }
  }

  return { error: null };
}

export async function deleteMyAccountSupabase(): Promise<{
  deletedAuth: boolean;
  error: string | null;
}> {
  if (!supabase) {
    return { deletedAuth: false, error: null };
  }

  const { data: userRes } = await supabase.auth.getUser();
  const user = userRes.user;
  if (!user) {
    return { deletedAuth: false, error: null };
  }

  const rpcRes = await supabase.rpc('delete_my_account');
  if (!rpcRes.error) {
    return { deletedAuth: true, error: null };
  }

  const msg = rpcRes.error.message || '';
  const rpcMissing =
    rpcRes.error.code === 'PGRST202' ||
    msg.toLowerCase().includes('could not find the function') ||
    msg.toLowerCase().includes('does not exist');

  if (!rpcMissing) {
    return { deletedAuth: false, error: msg };
  }

  const { error: delErr } = await supabase
    .from('profiles')
    .delete()
    .eq('auth_user_id', user.id);

  if (delErr) {
    return {
      deletedAuth: false,
      error:
        'Não foi possível concluir a exclusão no servidor. Execute a Aba 8 no SQL Editor do Supabase.',
    };
  }

  return { deletedAuth: false, error: null };
}

export async function founderResolveSecurityEvent(
  eventId: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase
    .from('security_events')
    .update({ resolved: true })
    .eq('id', eventId);
  return { error: error ? error.message : null };
}

export async function founderBlockAccount(
  profile: AdminProfileRow,
  reason = 'Bloqueio manual pelo Criador e Fundador.'
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase.from('blocked_accounts').upsert(
    {
      auth_user_id: profile.authUserId,
      profile_id: profile.id,
      reason,
      severity: 'high',
      auto_blocked: false,
      active: true,
      blocked_at: new Date().toISOString(),
      unblocked_at: null,
    },
    { onConflict: profile.authUserId ? 'auth_user_id' : 'profile_id' }
  );
  return { error: error ? error.message : null };
}

export async function founderUnblockAccount(
  blockedId: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Banco indisponível.' };
  const { error } = await supabase
    .from('blocked_accounts')
    .update({ active: false, unblocked_at: new Date().toISOString() })
    .eq('id', blockedId);
  return { error: error ? error.message : null };
}

export async function fetchFounderBanners(): Promise<{
  ok: boolean;
  items: AgentBannerRecord[] | null;
}> {
  if (!supabase) return { ok: false, items: null };
  try {
    const { data, error } = await supabase
      .from('founder_banners')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(90);

    if (error || !data) return { ok: false, items: null };

    const items: AgentBannerRecord[] = data.map((row) => {
      const rawMetrics = row.metrics;
      const metrics: BannerMetrics | undefined =
        rawMetrics && typeof rawMetrics === 'object'
          ? {
              comments: Number((rawMetrics as Record<string, unknown>).comments ?? 0),
              saves: Number((rawMetrics as Record<string, unknown>).saves ?? 0),
              clicks: Number((rawMetrics as Record<string, unknown>).clicks ?? 0),
              updatedAt: String((rawMetrics as Record<string, unknown>).updatedAt ?? row.updated_at),
            }
          : undefined;

      return {
        id: String(row.id),
        dateKey: String(row.date_key),
        templateNumber:
          row.template_number !== null && row.template_number !== undefined
            ? Number(row.template_number)
            : undefined,
        themeKey: row.theme_key,
        themeLabel: String(row.theme_label),
        artKey: row.art_key,
        headline: String(row.headline),
        options: Array.isArray(row.options) ? row.options.map(String) : [],
        promptCta: String(row.prompt_cta),
        includeBlueBadge: Boolean(row.include_blue_badge),
        caption: String(row.caption),
        originalCaption: String(row.original_caption),
        edited: Boolean(row.edited),
        canalSpNotice: String(row.canal_sp_notice ?? ''),
        status: row.status,
        newBlueByState:
          row.new_blue_by_state && typeof row.new_blue_by_state === 'object'
            ? (row.new_blue_by_state as Record<string, number>)
            : {},
        metrics,
        approvedAt: row.approved_at ? String(row.approved_at) : null,
        rejectedAt: row.rejected_at ? String(row.rejected_at) : null,
        postedAt: row.posted_at ? String(row.posted_at) : null,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      };
    });

    return { ok: true, items };
  } catch {
    return { ok: false, items: null };
  }
}

export async function upsertFounderBanner(
  record: AgentBannerRecord
): Promise<{ ok: boolean }> {
  if (!supabase) return { ok: false };
  const basePayload = {
    id: record.id,
    date_key: record.dateKey,
    theme_key: record.themeKey,
    theme_label: record.themeLabel,
    art_key: record.artKey,
    headline: record.headline,
    options: record.options,
    prompt_cta: record.promptCta,
    include_blue_badge: record.includeBlueBadge,
    caption: record.caption,
    original_caption: record.originalCaption,
    edited: record.edited,
    canal_sp_notice: record.canalSpNotice,
    status: record.status,
    new_blue_by_state: record.newBlueByState,
    approved_at: record.approvedAt ?? null,
    rejected_at: record.rejectedAt ?? null,
    posted_at: record.postedAt ?? null,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
  };

  try {
    const extendedPayload = {
      ...basePayload,
      template_number: record.templateNumber ?? null,
      metrics: record.metrics ?? null,
    };
    const { error } = await supabase.from('founder_banners').upsert(extendedPayload);
    if (!error) return { ok: true };

    // Fallback gracefully if Aba 16 SQL (template_number / metrics) has not been executed yet
    const { error: fallbackError } = await supabase.from('founder_banners').upsert(basePayload);
    return { ok: !fallbackError };
  } catch {
    return { ok: false };
  }
}

export async function fetchAgentAuditLog(): Promise<{
  ok: boolean;
  items: AgentAuditEntry[] | null;
}> {
  if (!supabase) return { ok: false, items: null };
  try {
    const { data, error } = await supabase
      .from('agent_audit_log')
      .select('id, created_at, kind, action, details')
      .order('created_at', { ascending: false })
      .limit(80);
    if (error || !data) return { ok: false, items: null };
    return {
      ok: true,
      items: data.map((row) => ({
        id: String(row.id),
        at: String(row.created_at),
        kind: (row.kind as AgentAuditEntry['kind']) ?? 'banner',
        action: String(row.action),
        details: String(row.details ?? ''),
      })),
    };
  } catch {
    return { ok: false, items: null };
  }
}

export async function insertAgentAuditLog(
  entry: Omit<AgentAuditEntry, 'id' | 'at'>
): Promise<{ ok: boolean }> {
  if (!supabase) return { ok: false };
  try {
    const { error } = await supabase.from('agent_audit_log').insert({
      id: `aud_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      kind: entry.kind,
      action: entry.action,
      details: entry.details.slice(0, 400),
      created_at: new Date().toISOString(),
    });
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

export async function saveApproxLocationInSupabase(
  profileId: string,
  gps: {
    verified: boolean;
    inBrazil: boolean;
    approxLat: number;
    approxLng: number;
    detectedState: string | null;
    detectedCity: string | null;
    updatedAt: string;
  }
): Promise<void> {
  if (!supabase || !profileId) return;
  try {
    await supabase
      .from('profiles')
      .update({
        gps_verified: gps.verified,
        gps_in_brazil: gps.inBrazil,
        gps_state: gps.detectedState,
        gps_city: gps.detectedCity,
        gps_approx_lat: gps.approxLat,
        gps_approx_lng: gps.approxLng,
        gps_updated_at: gps.updatedAt,
      })
      .eq('id', profileId);
  } catch {
    // Graceful non-blocking fallback if Aba 20 SQL hasn't been executed yet
  }
}

export async function savePhotoCaptionsAndPromptsInSupabase(
  profileId: string,
  payload: {
    photoCaptions?: Record<number, string>;
    profilePrompts?: ProfilePromptItem[];
  }
): Promise<void> {
  if (!supabase || !profileId) return;
  const updateBody: Record<string, unknown> = {};
  if (payload.photoCaptions !== undefined) {
    updateBody.photo_captions = sanitizePhotoCaptions(payload.photoCaptions);
  }
  if (payload.profilePrompts !== undefined) {
    updateBody.profile_prompts = sanitizeProfilePrompts(payload.profilePrompts);
  }
  if (Object.keys(updateBody).length === 0) return;
  try {
    await supabase.from('profiles').update(updateBody).eq('id', profileId);
  } catch {
    // Graceful non-blocking fallback if Aba 21 SQL hasn't been executed yet
  }
}

export async function saveIdentitySettingsInSupabase(
  profileId: string,
  payload: {
    identityLabel?: IdentityLabel | '';
    pronouns?: string;
    showPrideBadge?: boolean;
  }
): Promise<void> {
  if (!supabase || !profileId) return;
  const updateBody: Record<string, unknown> = {};
  if (payload.identityLabel !== undefined) {
    const clean = sanitizeIdentityLabel(payload.identityLabel);
    updateBody.identity_label = clean || null;
  }
  if (payload.pronouns !== undefined) {
    const clean = sanitizePronouns(payload.pronouns);
    updateBody.pronouns = clean || null;
  }
  if (payload.showPrideBadge !== undefined) {
    updateBody.show_pride_badge = Boolean(payload.showPrideBadge);
  }
  if (Object.keys(updateBody).length === 0) return;
  try {
    await supabase.from('profiles').update(updateBody).eq('id', profileId);
  } catch {
    // Graceful non-blocking fallback if Aba 22 SQL hasn't been executed yet
  }
}

export async function markFounderVipSeenInSupabase(profileId: string): Promise<void> {
  if (!supabase || !profileId) return;
  try {
    await supabase.rpc('mark_founder_vip_seen', { p_profile_id: profileId });
  } catch {
    // Graceful non-blocking fallback if Aba 23 SQL hasn't been executed yet
  }
}

export async function grantFounderVipToEarlyUsersInSupabase(): Promise<{
  granted: number;
  error: string | null;
}> {
  if (!supabase) return { granted: 0, error: 'Conexão com o banco não configurada.' };
  const { data: userRes } = await supabase.auth.getUser();
  if (!isFounderEmail(userRes.user?.email)) {
    return { granted: 0, error: 'Acesso exclusivo do Criador e Fundador.' };
  }
  const { data, error } = await supabase.rpc('grant_founder_vip_to_early_users');
  if (error) {
    return {
      granted: 0,
      error: error.message.includes('Could not find the function')
        ? 'Execute primeiro o arquivo /supabase/23_vip_fundador_100.sql no SQL Editor do Supabase.'
        : error.message,
    };
  }
  return { granted: Number(data ?? 0), error: null };
}

export async function grantFounderVipSingleInSupabase(
  profileId: string,
  phrase?: string
): Promise<{
  vipNumber: number | null;
  expiresAt: string | null;
  phrase: string | null;
  alreadyVip: boolean;
  error: string | null;
}> {
  if (!supabase) {
    return {
      vipNumber: null,
      expiresAt: null,
      phrase: null,
      alreadyVip: false,
      error: 'Conexão não configurada.',
    };
  }
  const { data: userRes } = await supabase.auth.getUser();
  if (!isFounderEmail(userRes.user?.email)) {
    return {
      vipNumber: null,
      expiresAt: null,
      phrase: null,
      alreadyVip: false,
      error: 'Acesso exclusivo do Criador e Fundador.',
    };
  }
  const { data, error } = await supabase.rpc('grant_founder_vip_single', {
    p_profile_id: profileId,
    p_phrase: phrase ?? null,
  });
  if (error) {
    return {
      vipNumber: null,
      expiresAt: null,
      phrase: null,
      alreadyVip: false,
      error: error.message.includes('Could not find the function')
        ? 'Execute primeiro o arquivo /supabase/23_vip_fundador_100.sql no SQL Editor do Supabase.'
        : error.message,
    };
  }
  const payload = (data ?? {}) as Record<string, unknown>;
  return {
    vipNumber:
      payload.vip_number !== undefined && payload.vip_number !== null
        ? Number(payload.vip_number)
        : null,
    expiresAt: payload.expires_at ? String(payload.expires_at) : null,
    phrase: payload.phrase ? String(payload.phrase) : null,
    alreadyVip: Boolean(payload.already_vip),
    error: null,
  };
}

export async function recordMyLogoutInSupabase(profileId: string): Promise<void> {
  if (!supabase || !profileId) return;
  try {
    await supabase.rpc('record_my_logout', { p_profile_id: profileId });
  } catch {
    // Graceful non-blocking fallback if Aba 24 SQL hasn't been executed yet
  }
}

