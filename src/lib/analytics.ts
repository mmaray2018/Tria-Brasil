import { supabase } from './supabase';

export type VisitDeviceType = 'mobile' | 'tablet' | 'desktop';

const SESSION_KEY_STORAGE = 'tria_br_visit_key_v1';

const COUNTRY_NAME_PT: Record<string, string> = {
  BR: 'Brasil',
  PT: 'Portugal',
  US: 'Estados Unidos',
  AR: 'Argentina',
  UY: 'Uruguai',
  PY: 'Paraguai',
  CL: 'Chile',
  CO: 'Colômbia',
  ES: 'Espanha',
  FR: 'França',
  DE: 'Alemanha',
  IT: 'Itália',
  GB: 'Reino Unido',
  CA: 'Canadá',
  MX: 'México',
  JP: 'Japão',
  IE: 'Irlanda',
  NL: 'Holanda',
  CH: 'Suíça',
};

interface GeoInfo {
  country: string;
  countryCode: string;
  region: string;
  city: string;
}

function getOrCreateSessionKey(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY_STORAGE);
    if (existing && existing.length >= 8) return existing;
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    const next = `v_${randomPart}`;
    window.sessionStorage.setItem(SESSION_KEY_STORAGE, next);
    return next;
  } catch {
    return `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function detectDeviceType(): VisitDeviceType {
  const ua = navigator.userAgent || '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

function detectOS(): string {
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Outro';
}

function detectBrowser(): string {
  const ua = navigator.userAgent || '';
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Chrome';
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  return 'Outro';
}

let cachedGeoPromise: Promise<GeoInfo> | null = null;

function resolveGeoInfo(): Promise<GeoInfo> {
  if (cachedGeoPromise) return cachedGeoPromise;
  cachedGeoPromise = (async () => {
    const fallback: GeoInfo = {
      country: 'Não identificado',
      countryCode: '',
      region: 'Não identificado',
      city: 'Não identificado',
    };

    // 1. Prefer Vercel built-in geo headers via /api/geo (zero external request, no IP stored)
    try {
      const r = await fetch('/api/geo', { cache: 'no-store' });
      const contentType = r.headers.get('content-type') || '';
      if (r.ok && contentType.includes('application/json')) {
        const j = (await r.json()) as {
          countryCode?: string | null;
          region?: string | null;
          city?: string | null;
        };
        if (j.countryCode) {
          const code = j.countryCode.toUpperCase();
          return {
            countryCode: code,
            country: COUNTRY_NAME_PT[code] || code,
            region: j.region || 'Não identificado',
            city: j.city || 'Não identificado',
          };
        }
      }
    } catch {
      // Fallback below
    }

    // 2. Fallback to CORS-friendly HTTPS GeoIP lookup when running outside Vercel edge
    try {
      const r = await fetch('https://ipwho.is/?fields=success,country,country_code,region,city');
      if (r.ok) {
        const j = (await r.json()) as {
          success?: boolean;
          country?: string;
          country_code?: string;
          region?: string;
          city?: string;
        };
        if (j.success && j.country_code) {
          const code = j.country_code.toUpperCase();
          return {
            countryCode: code,
            country: COUNTRY_NAME_PT[code] || j.country || code,
            region: j.region || 'Não identificado',
            city: j.city || 'Não identificado',
          };
        }
      }
    } catch {
      // Graceful fallback
    }

    return fallback;
  })();

  return cachedGeoPromise;
}

export async function recordSiteVisit(options?: {
  profileId?: string | null;
  isSignup?: boolean;
}): Promise<void> {
  if (!supabase) return;
  try {
    const geo = await resolveGeoInfo();
    const sessionKey = getOrCreateSessionKey();
    const referrerHost = (() => {
      if (!document.referrer) return '';
      try {
        return new URL(document.referrer).hostname;
      } catch {
        return '';
      }
    })();

    const timezone =
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || ''
        : '';

    await supabase.rpc('record_site_visit', {
      p_session_key: sessionKey,
      p_country: geo.country,
      p_country_code: geo.countryCode,
      p_region: geo.region,
      p_city: geo.city,
      p_device_type: detectDeviceType(),
      p_os: detectOS(),
      p_browser: detectBrowser(),
      p_language: navigator.language || '',
      p_timezone: timezone,
      p_page_path: window.location.pathname || '/',
      p_referrer: referrerHost,
      p_profile_id: options?.profileId ?? null,
      p_is_signup: Boolean(options?.isSignup),
    });
  } catch {
    // Analytics must never interrupt the user experience
  }
}
