// Privacy-first browser geolocation helpers (LGPD compliant: only rounded ~5km grid coordinates).

export interface BrazilCapitalCoord {
  city: string;
  state: string;
  ddd: string;
  lat: number;
  lng: number;
}

export const BRAZIL_CAPITALS: BrazilCapitalCoord[] = [
  { city: 'Rio Branco', state: 'AC', ddd: '68', lat: -9.97499, lng: -67.8243 },
  { city: 'Maceió', state: 'AL', ddd: '82', lat: -9.64985, lng: -35.7089 },
  { city: 'Macapá', state: 'AP', ddd: '96', lat: 0.03493, lng: -51.0694 },
  { city: 'Manaus', state: 'AM', ddd: '92', lat: -3.11903, lng: -60.0217 },
  { city: 'Salvador', state: 'BA', ddd: '71', lat: -12.9714, lng: -38.5014 },
  { city: 'Fortaleza', state: 'CE', ddd: '85', lat: -3.73186, lng: -38.5267 },
  { city: 'Brasília', state: 'DF', ddd: '61', lat: -15.7975, lng: -47.8919 },
  { city: 'Vitória', state: 'ES', ddd: '27', lat: -20.3155, lng: -40.3128 },
  { city: 'Goiânia', state: 'GO', ddd: '62', lat: -16.6869, lng: -49.2648 },
  { city: 'São Luís', state: 'MA', ddd: '98', lat: -2.53874, lng: -44.2825 },
  { city: 'Cuiabá', state: 'MT', ddd: '65', lat: -15.6014, lng: -56.0979 },
  { city: 'Campo Grande', state: 'MS', ddd: '67', lat: -20.4697, lng: -54.6201 },
  { city: 'Belo Horizonte', state: 'MG', ddd: '31', lat: -19.9167, lng: -43.9345 },
  { city: 'Belém', state: 'PA', ddd: '91', lat: -1.45583, lng: -48.5044 },
  { city: 'João Pessoa', state: 'PB', ddd: '83', lat: -7.1195, lng: -34.845 },
  { city: 'Curitiba', state: 'PR', ddd: '41', lat: -25.4284, lng: -49.2733 },
  { city: 'Recife', state: 'PE', ddd: '81', lat: -8.04756, lng: -34.877 },
  { city: 'Teresina', state: 'PI', ddd: '86', lat: -5.09201, lng: -42.8038 },
  { city: 'Rio de Janeiro', state: 'RJ', ddd: '21', lat: -22.9068, lng: -43.1729 },
  { city: 'Natal', state: 'RN', ddd: '84', lat: -5.79448, lng: -35.211 },
  { city: 'Porto Alegre', state: 'RS', ddd: '51', lat: -30.0346, lng: -51.2177 },
  { city: 'Porto Velho', state: 'RO', ddd: '69', lat: -8.76116, lng: -63.9004 },
  { city: 'Boa Vista', state: 'RR', ddd: '95', lat: 2.82351, lng: -60.6758 },
  { city: 'Florianópolis', state: 'SC', ddd: '48', lat: -27.5954, lng: -48.548 },
  { city: 'São Paulo', state: 'SP', ddd: '11', lat: -23.5505, lng: -46.6333 },
  { city: 'Aracaju', state: 'SE', ddd: '79', lat: -10.9472, lng: -37.0731 },
  { city: 'Palmas', state: 'TO', ddd: '63', lat: -10.184, lng: -48.3336 },
];

export interface LocalGpsRecord {
  verified: boolean;
  inBrazil: boolean;
  approxLat: number;
  approxLng: number;
  accuracyKm: number;
  detectedState: string | null;
  detectedCity: string | null;
  detectedDdd: string | null;
  updatedAt: string;
}

export type GpsErrorKind = 'unsupported' | 'denied' | 'unavailable' | 'timeout' | null;

export interface GpsRequestResult {
  ok: boolean;
  record?: LocalGpsRecord;
  errorKind: GpsErrorKind;
  errorMessage?: string;
}

const GPS_STORAGE_KEY = 'tria_br_gps_v1';
const GPS_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

// Rounds coordinates to a ~5.5 km grid so exact street/home location is never stored.
export function roundApproxCoord(value: number): number {
  return Number((Math.round(value / 0.05) * 0.05).toFixed(2));
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function isWithinBrazil(lat: number, lng: number): boolean {
  // Continental Brazil bounding envelope
  if (lat >= -33.85 && lat <= 5.35 && lng >= -74.05 && lng <= -34.7) {
    // Exclude clearly Atlantic/Caribbean ocean corners? Keep simple & reliable for Brazil border states.
    if (lat > 2.5 && lng > -49.5) return false; // Atlantic northeast of Amapá
    if (lat < -25 && lng < -58.5) return false; // Argentina/Paraguay far west
    return true;
  }
  // Fernando de Noronha archipelago
  if (lat >= -4.0 && lat <= -3.7 && lng >= -32.6 && lng <= -32.2) {
    return true;
  }
  return false;
}

export function findNearestBrazilCapital(
  lat: number,
  lng: number
): { city: string; state: string; ddd: string; distanceKm: number } {
  let best = BRAZIL_CAPITALS[0];
  let bestDist = Infinity;
  for (const cap of BRAZIL_CAPITALS) {
    const d = haversineKm(lat, lng, cap.lat, cap.lng);
    if (d < bestDist) {
      bestDist = d;
      best = cap;
    }
  }
  return {
    city: best.city,
    state: best.state,
    ddd: best.ddd,
    distanceKm: bestDist,
  };
}

export function isGpsRecordFresh(record: LocalGpsRecord | null | undefined): boolean {
  if (!record || !record.verified || !record.updatedAt) return false;
  const ts = new Date(record.updatedAt).getTime();
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < GPS_MAX_AGE_MS;
}

export function isDeclaredStateLikelyDifferent(
  declaredState: string | undefined,
  record: LocalGpsRecord | null | undefined
): boolean {
  if (!declaredState || !record || !record.verified || !record.inBrazil || !record.detectedState) {
    return false;
  }
  if (declaredState === record.detectedState) return false;
  const declaredCap = BRAZIL_CAPITALS.find((c) => c.state === declaredState);
  if (!declaredCap) return false;
  const distToDeclared = haversineKm(
    record.approxLat,
    record.approxLng,
    declaredCap.lat,
    declaredCap.lng
  );
  const distToDetected = findNearestBrazilCapital(record.approxLat, record.approxLng).distanceKm;
  // Flag only when clearly closer to another state capital (>220 km closer)
  return distToDeclared - distToDetected > 220;
}

export function loadLocalGpsRecord(profileId: string): LocalGpsRecord | null {
  try {
    const raw = window.localStorage.getItem(`${GPS_STORAGE_KEY}_${profileId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalGpsRecord;
    if (!parsed || typeof parsed.approxLat !== 'number' || typeof parsed.approxLng !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalGpsRecord(profileId: string, record: LocalGpsRecord): void {
  try {
    window.localStorage.setItem(`${GPS_STORAGE_KEY}_${profileId}`, JSON.stringify(record));
  } catch {
    // Non-blocking storage fallback
  }
}

export async function requestBrowserGpsLocation(): Promise<GpsRequestResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return {
      ok: false,
      errorKind: 'unsupported',
      errorMessage: 'Este navegador não suporta localização (GPS). Tente abrir no Chrome, Safari ou Edge atualizado.',
    };
  }

  return new Promise<GpsRequestResult>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const rawLat = pos.coords.latitude;
        const rawLng = pos.coords.longitude;
        const inBrazil = isWithinBrazil(rawLat, rawLng);
        const approxLat = roundApproxCoord(rawLat);
        const approxLng = roundApproxCoord(rawLng);
        const accuracyKm = Math.max(1, Math.round((pos.coords.accuracy || 1000) / 1000));
        const nearest = inBrazil ? findNearestBrazilCapital(approxLat, approxLng) : null;

        resolve({
          ok: true,
          errorKind: null,
          record: {
            verified: true,
            inBrazil,
            approxLat,
            approxLng,
            accuracyKm,
            detectedState: nearest?.state ?? null,
            detectedCity: nearest?.city ?? null,
            detectedDdd: nearest?.ddd ?? null,
            updatedAt: new Date().toISOString(),
          },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({
            ok: false,
            errorKind: 'denied',
            errorMessage:
              'A permissão de localização foi bloqueada. Libere o acesso à localização nas configurações do navegador ou do celular e tente novamente.',
          });
        } else if (err.code === err.TIMEOUT) {
          resolve({
            ok: false,
            errorKind: 'timeout',
            errorMessage:
              'Demorou para obter sua localização. Verifique se o GPS/Wi-Fi está ligado e tente novamente.',
          });
        } else {
          resolve({
            ok: false,
            errorKind: 'unavailable',
            errorMessage:
              'Não foi possível detectar sua localização agora. Ative o GPS ou conecte-se ao Wi-Fi e tente novamente.',
          });
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  });
}
