// Client-side facial verification powered by @vladmandic/face-api (loaded on demand).
// Computes 128-dim face descriptors locally in the user's browser — zero biometric
// data is sent to any third-party AI service.

const FACE_API_CDN =
  'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.esm.js';
const MODEL_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model';

interface FaceLandmarkPositions {
  positions: Array<{ x: number; y: number }>;
}

interface FaceDetectionResult {
  detection: {
    box: { x: number; y: number; width: number; height: number };
    score: number;
  };
  landmarks: FaceLandmarkPositions;
  descriptor: Float32Array;
}

interface FaceApiModule {
  nets: {
    tinyFaceDetector: { loadFromUri: (uri: string) => Promise<void>; isLoaded: boolean };
    faceLandmark68TinyNet: { loadFromUri: (uri: string) => Promise<void>; isLoaded: boolean };
    faceRecognitionNet: { loadFromUri: (uri: string) => Promise<void>; isLoaded: boolean };
  };
  TinyFaceDetectorOptions: new (opts: { inputSize: number; scoreThreshold: number }) => unknown;
  detectSingleFace: (
    input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
    options?: unknown
  ) => {
    withFaceLandmarks: (useTiny?: boolean) => {
      withFaceDescriptor: () => Promise<FaceDetectionResult | undefined>;
    };
  };
  euclideanDistance: (a: Float32Array, b: Float32Array) => number;
}

let cachedModule: FaceApiModule | null = null;
let loadPromise: Promise<FaceApiModule> | null = null;

export async function loadFaceModels(): Promise<FaceApiModule> {
  if (cachedModule) return cachedModule;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const mod = (await import(/* @vite-ignore */ FACE_API_CDN)) as unknown as FaceApiModule;
    await Promise.all([
      mod.nets.tinyFaceDetector.isLoaded
        ? Promise.resolve()
        : mod.nets.tinyFaceDetector.loadFromUri(MODEL_BASE_URL),
      mod.nets.faceLandmark68TinyNet.isLoaded
        ? Promise.resolve()
        : mod.nets.faceLandmark68TinyNet.loadFromUri(MODEL_BASE_URL),
      mod.nets.faceRecognitionNet.isLoaded
        ? Promise.resolve()
        : mod.nets.faceRecognitionNet.loadFromUri(MODEL_BASE_URL),
    ]);
    cachedModule = mod;
    return mod;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

export interface DetectedFaceInfo {
  descriptor: Float32Array;
  box: { x: number; y: number; width: number; height: number };
  yawRatio: number; // ~0 centered, negative turned one side, positive turned other side
}

export async function detectFaceInfo(
  api: FaceApiModule,
  input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
): Promise<DetectedFaceInfo | null> {
  const options = new api.TinyFaceDetectorOptions({
    inputSize: 320,
    scoreThreshold: 0.45,
  });

  const result = await api
    .detectSingleFace(input, options)
    .withFaceLandmarks(true)
    .withFaceDescriptor();

  if (!result) return null;

  const pts = result.landmarks.positions;
  // Estimate head yaw using nose tip (30) relative to jaw edges (0 and 16)
  const leftJaw = pts[0];
  const rightJaw = pts[16];
  const nose = pts[30];
  const faceWidth = Math.max(1, rightJaw.x - leftJaw.x);
  const center = (leftJaw.x + rightJaw.x) / 2;
  const yawRatio = (nose.x - center) / faceWidth;

  return {
    descriptor: result.descriptor,
    box: result.detection.box,
    yawRatio,
  };
}

/**
 * Maps face-api Euclidean distance into a calibrated 0–100% compatibility score.
 * Typical reference points for the ResNet-34 face recognition net:
 *   <= 0.32 -> 95–99% (very strong match)
 *      0.45 -> ~82%   (good match)
 *      0.55 -> ~68%   (moderate — recommend careful human check)
 *      0.62 -> ~50%   (borderline)
 *   >= 0.78 -> <=15%  (likely different person)
 */
export function computeFaceMatchScore(
  api: FaceApiModule,
  profileDescriptor: Float32Array,
  selfieDescriptor: Float32Array
): number {
  const distance = api.euclideanDistance(profileDescriptor, selfieDescriptor);

  let score: number;
  if (distance <= 0.32) {
    score = 99 - (distance / 0.32) * 4;
  } else if (distance <= 0.48) {
    score = 95 - ((distance - 0.32) / 0.16) * 16;
  } else if (distance <= 0.6) {
    score = 79 - ((distance - 0.48) / 0.12) * 21;
  } else if (distance <= 0.78) {
    score = 58 - ((distance - 0.6) / 0.18) * 43;
  } else {
    score = Math.max(5, 15 - (distance - 0.78) * 35);
  }

  return Math.round(Math.max(0, Math.min(99, score)));
}

export async function loadImageForAnalysis(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a foto de perfil para comparação.'));
    img.src = url;
  });
}

export function describeMatchScore(score: number | null | undefined): {
  label: string;
  tone: 'high' | 'mid' | 'low' | 'manual';
} {
  if (score === null || score === undefined || Number.isNaN(score)) {
    return { label: 'Análise manual', tone: 'manual' };
  }
  if (score >= 75) {
    return { label: 'Alta compatibilidade', tone: 'high' };
  }
  if (score >= 55) {
    return { label: 'Compatibilidade moderada', tone: 'mid' };
  }
  return { label: 'Baixa compatibilidade', tone: 'low' };
}

export type FacialVerificationKind =
  | 'verified_biometric'
  | 'badge_without_proof'
  | 'pending_review'
  | 'rejected'
  | 'not_verified';

export interface FacialVerificationAudit {
  kind: FacialVerificationKind;
  shortLabel: string;
  detail: string;
  tone: 'emerald' | 'sky' | 'amber' | 'red' | 'zinc';
  /** True when approving Selo Azul requires an explicit founder warning first. */
  needsApprovalWarning: boolean;
  warningReason: string | null;
}

export interface FacialVerificationInput {
  verifiedSelfie?: boolean;
  selfieStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  selfiePath?: string | null;
  faceMatchScore?: number | null;
  faceLivenessOk?: boolean;
  selfieSubmittedAt?: string | null;
}

/**
 * Classifies a profile's facial recognition evidence unambiguously so the founder
 * never grants a Selo Azul by mistake or confuses a manual badge with a verified face.
 */
export function getFacialVerificationAudit(
  profile: FacialVerificationInput
): FacialVerificationAudit {
  const hasScore =
    typeof profile.faceMatchScore === 'number' && !Number.isNaN(profile.faceMatchScore);
  const score = hasScore ? Number(profile.faceMatchScore) : null;
  const livenessOk = Boolean(profile.faceLivenessOk);
  const strongAutoPass = livenessOk && score !== null && score >= 75;
  const hasAnyBiometricProof = livenessOk && score !== null && score >= 55;

  const warningReason = strongAutoPass
    ? null
    : !livenessOk && score === null
      ? 'Esta conta NÃO passou pelo reconhecimento facial (sem prova de vida e sem pontuação).'
      : !livenessOk
        ? `A prova de vida ao vivo NÃO foi confirmada (pontuação: ${score}%).`
        : score === null
          ? 'Sem pontuação automática de compatibilidade facial registrada.'
          : score < 55
            ? `Compatibilidade facial BAIXA (${score}%). Risco alto de ser outra pessoa!`
            : `Compatibilidade facial moderada (${score}%). Confira a selfie lado a lado com atenção.`;

  if (profile.verifiedSelfie || profile.selfieStatus === 'approved') {
    if (hasAnyBiometricProof) {
      return {
        kind: 'verified_biometric',
        shortLabel: `Facial OK · ${score}%`,
        detail: `Verificado pelo sistema facial (prova de vida OK + ${score}% de compatibilidade).`,
        tone: 'emerald',
        needsApprovalWarning: false,
        warningReason: null,
      };
    }
    return {
      kind: 'badge_without_proof',
      shortLabel: 'Selo SEM prova facial',
      detail:
        score !== null
          ? `Atenção: Selo Azul ativo, mas prova facial incompleta (${score}% · prova de vida ${livenessOk ? 'OK' : 'não confirmada'}).`
          : 'Atenção: Selo Azul foi ativado sem registro de reconhecimento facial / prova de vida.',
      tone: 'amber',
      needsApprovalWarning: true,
      warningReason,
    };
  }

  if (profile.selfieStatus === 'pending' && profile.selfiePath) {
    return {
      kind: 'pending_review',
      shortLabel: score !== null ? `Revisar selfie · ${score}%` : 'Revisar selfie',
      detail:
        score !== null
          ? `Selfie aguardando revisão (${score}% · prova de vida ${livenessOk ? 'OK' : 'não confirmada'}).`
          : 'Selfie enviada aguardando conferência manual.',
      tone: 'amber',
      needsApprovalWarning: !strongAutoPass,
      warningReason,
    };
  }

  if (profile.selfieStatus === 'rejected') {
    return {
      kind: 'rejected',
      shortLabel: 'Selfie recusada',
      detail:
        score !== null
          ? `Selfie recusada (pontuação: ${score}% · prova de vida ${livenessOk ? 'OK' : 'não confirmada'}).`
          : 'Selfie recusada na revisão.',
      tone: 'red',
      needsApprovalWarning: true,
      warningReason,
    };
  }

  return {
    kind: 'not_verified',
    shortLabel: 'Sem verificação facial',
    detail: 'Esta conta ainda não passou pela câmera de reconhecimento facial.',
    tone: 'zinc',
    needsApprovalWarning: true,
    warningReason,
  };
}

