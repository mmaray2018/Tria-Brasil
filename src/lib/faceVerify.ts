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
