import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  computeFaceMatchScore,
  describeMatchScore,
  detectFaceInfo,
  loadFaceModels,
  loadImageForAnalysis,
} from '../lib/faceVerify';
import { AUTO_APPROVE_MIN_SCORE, uploadVerificationSelfie } from '../lib/storage';

interface FaceVerificationModalProps {
  isOpen: boolean;
  profileId: string;
  profileImageUrl?: string | null;
  onClose: () => void;
  onSubmitted: (result: {
    faceMatchScore: number | null;
    faceLivenessOk: boolean;
    submittedAt: string;
    autoApproved: boolean;
  }) => void;
  onGoToUploadPhoto?: () => void;
}

type Stage = 'intro' | 'camera' | 'review' | 'error';

export const FaceVerificationModal: React.FC<FaceVerificationModalProps> = ({
  isOpen,
  profileId,
  profileImageUrl,
  onClose,
  onSubmitted,
  onGoToUploadPhoto,
}) => {
  const [stage, setStage] = useState<Stage>('intro');
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [aiReady, setAiReady] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [livenessOk, setLivenessOk] = useState(false);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [preparing, setPreparing] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const apiRef = useRef<Awaited<ReturnType<typeof loadFaceModels>> | null>(null);
  const profileDescriptorRef = useRef<Float32Array | null>(null);
  const yawRangeRef = useRef<{ min: number; max: number }>({ min: 99, max: -99 });
  const loopTimerRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearInterval(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const resetState = useCallback(() => {
    stopCamera();
    if (capturedPreviewUrl) {
      URL.revokeObjectURL(capturedPreviewUrl);
    }
    setStage('intro');
    setStatusText('');
    setErrorText(null);
    setFaceDetected(false);
    setLivenessOk(false);
    setCapturedBlob(null);
    setCapturedPreviewUrl(null);
    setMatchScore(null);
    setSubmitting(false);
    setPreparing(false);
    yawRangeRef.current = { min: 99, max: -99 };
  }, [capturedPreviewUrl, stopCamera]);

  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, stopCamera]);

  const handleClose = () => {
    resetState();
    onClose();
  };

  const prepareModelsAndProfile = async () => {
    try {
      setStatusText('Carregando reconhecimento facial seguro no seu aparelho...');
      const api = await loadFaceModels();
      apiRef.current = api;
      setAiReady(true);

      if (profileImageUrl) {
        setStatusText('Analisando rosto da sua foto de perfil...');
        try {
          const img = await loadImageForAnalysis(profileImageUrl);
          const info = await detectFaceInfo(api, img);
          profileDescriptorRef.current = info ? info.descriptor : null;
        } catch {
          profileDescriptorRef.current = null;
        }
      } else {
        profileDescriptorRef.current = null;
      }
    } catch {
      apiRef.current = null;
      profileDescriptorRef.current = null;
      setAiReady(false);
    }
  };

  const captureFromVideo = useCallback(async (confirmedLiveness: boolean) => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror horizontally so the captured selfie matches the live preview
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    let computedScore: number | null = null;
    if (apiRef.current && profileDescriptorRef.current) {
      try {
        const selfieInfo = await detectFaceInfo(apiRef.current, canvas);
        if (selfieInfo) {
          computedScore = computeFaceMatchScore(
            apiRef.current,
            profileDescriptorRef.current,
            selfieInfo.descriptor
          );
        }
      } catch {
        computedScore = null;
      }
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85)
    );
    if (!blob) return;

    stopCamera();
    setCapturedBlob(blob);
    setCapturedPreviewUrl(URL.createObjectURL(blob));
    setMatchScore(computedScore);
    setLivenessOk(confirmedLiveness);
    setStage('review');
  }, [stopCamera]);

  const startLiveVerification = async () => {
    setErrorText(null);
    setPreparing(true);
    setFaceDetected(false);
    setLivenessOk(false);
    yawRangeRef.current = { min: 99, max: -99 };

    try {
      await prepareModelsAndProfile();

      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorText(
          'Seu navegador não liberou a câmera ao vivo. Você pode enviar uma selfie pela câmera do celular logo abaixo.'
        );
        setStage('error');
        setPreparing(false);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setStage('camera');
      setPreparing(false);
      setStatusText('Centralize seu rosto dentro do círculo.');

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      }, 60);

      if (apiRef.current) {
        loopTimerRef.current = window.setInterval(async () => {
          const video = videoRef.current;
          const api = apiRef.current;
          if (!video || !api || video.readyState < 2) return;

          try {
            const info = await detectFaceInfo(api, video);
            if (!info) {
              setFaceDetected(false);
              setStatusText('Posicione seu rosto bem iluminado dentro do círculo.');
              return;
            }

            setFaceDetected(true);
            const range = yawRangeRef.current;
            if (info.yawRatio < range.min) range.min = info.yawRatio;
            if (info.yawRatio > range.max) range.max = info.yawRatio;
            const delta = range.max - range.min;

            if (delta >= 0.085) {
              setLivenessOk(true);
              setStatusText('Movimento confirmado! Pode capturar ou aguarde um segundo.');
              if (loopTimerRef.current !== null) {
                window.clearInterval(loopTimerRef.current);
                loopTimerRef.current = null;
              }
              void captureFromVideo(true);
            } else {
              setStatusText('Rosto detectado! Vire levemente a cabeça para um lado.');
            }
          } catch {
            // Keep video running even if a single frame fails
          }
        }, 380);
      } else {
        setStatusText('Enquadre seu rosto e toque em Capturar agora.');
      }
    } catch {
      setPreparing(false);
      setErrorText(
        'Não foi possível abrir a câmera. Libere a permissão no navegador ou envie a selfie pelo botão abaixo.'
      );
      setStage('error');
    }
  };

  const handleFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorText(null);
    setPreparing(true);
    try {
      await prepareModelsAndProfile();
      const previewUrl = URL.createObjectURL(file);
      let computedScore: number | null = null;

      if (apiRef.current && profileDescriptorRef.current) {
        try {
          const img = await loadImageForAnalysis(previewUrl);
          const info = await detectFaceInfo(apiRef.current, img);
          if (info) {
            computedScore = computeFaceMatchScore(
              apiRef.current,
              profileDescriptorRef.current,
              info.descriptor
            );
          }
        } catch {
          computedScore = null;
        }
      }

      setCapturedBlob(file);
      setCapturedPreviewUrl(previewUrl);
      setMatchScore(computedScore);
      setLivenessOk(false);
      setStage('review');
    } catch {
      setErrorText('Não foi possível processar essa foto. Tente outra imagem.');
      setStage('error');
    } finally {
      setPreparing(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!capturedBlob) return;
    setSubmitting(true);
    setErrorText(null);

    const res = await uploadVerificationSelfie(capturedBlob, profileId, {
      faceMatchScore: matchScore,
      faceLivenessOk: livenessOk,
    });

    setSubmitting(false);
    if (res.error || !res.submittedAt) {
      setErrorText(res.error || 'Erro ao enviar selfie para análise.');
      return;
    }

    onSubmitted({
      faceMatchScore: matchScore,
      faceLivenessOk: livenessOk,
      submittedAt: res.submittedAt,
      autoApproved: res.autoApproved,
    });
    handleClose();
  };

  if (!isOpen) return null;

  const scoreMeta = describeMatchScore(matchScore);
  const willAutoApprove =
    matchScore !== null && matchScore >= AUTO_APPROVE_MIN_SCORE && livenessOk;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Verificação facial em tempo real"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#12141A] border border-white/10 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#38BDF8] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Verificação facial + aprovação humana
              </h2>
              <p className="text-[11px] text-zinc-400">
                Sua selfie é privada e nunca aparece no perfil público
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar verificação"
            className="w-8 h-8 rounded-lg bg-[#181B23] hover:bg-[#222634] text-zinc-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {stage === 'intro' && (
            <div className="space-y-4">
              {!profileImageUrl && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-center justify-between gap-3">
                  <span>
                    Envie uma foto de perfil primeiro para calcularmos a compatibilidade do seu
                    rosto.
                  </span>
                  {onGoToUploadPhoto && (
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        onGoToUploadPhoto();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/20 text-amber-100 font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Enviar foto
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
                <p className="text-sm font-semibold text-white">
                  Como funciona em menos de 1 minuto:
                </p>
                <div className="p-3.5 rounded-xl bg-[#090A0D] border border-white/[0.07] space-y-2">
                  <p>
                    <strong className="text-white">1. Prova de vida:</strong> a câmera detecta seu
                    rosto e pede um leve movimento lateral da cabeça para confirmar que é você agora.
                  </p>
                  <p>
                    <strong className="text-white">2. Compatibilidade facial:</strong> comparamos o
                    rosto ao vivo com a sua foto de perfil diretamente no seu aparelho (privacidade
                    total).
                  </p>
                  <p>
                    <strong className="text-white">3. Aprovação rápida e sigilosa:</strong> se a
                    compatibilidade der alta (≥ {AUTO_APPROVE_MIN_SCORE}%) com prova de vida, o selo
                    azul <span className="text-[#38BDF8] font-semibold">Verificado</span> sai na
                    hora e a selfie não fica armazenada. Casos duvidosos seguem para revisão humana
                    privada.
                  </p>
                </div>
              </div>

              {preparing && statusText && (
                <p className="text-xs text-[#38BDF8] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>{statusText}</span>
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={preparing}
                  onClick={() => void startLiveVerification()}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FF453A] hover:bg-[#FF5B52] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {preparing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                  <span>Abrir câmera ao vivo</span>
                </button>

                <label className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#181B23] hover:bg-[#222634] border border-white/10 text-zinc-200 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#38BDF8]" />
                  <span>Enviar selfie</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="user"
                    disabled={preparing}
                    onChange={(e) => void handleFallbackFile(e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {stage === 'camera' && (
            <div className="space-y-4">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-black border border-white/10">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div
                    className={`w-48 h-60 sm:w-52 sm:h-64 rounded-full border-2 transition-colors ${
                      livenessOk
                        ? 'border-emerald-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]'
                        : faceDetected
                          ? 'border-[#38BDF8] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]'
                          : 'border-white/50 shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]'
                    }`}
                  />
                </div>
              </div>

              <div className="text-center space-y-1">
                <p
                  className={`text-xs font-semibold ${
                    livenessOk
                      ? 'text-emerald-400'
                      : faceDetected
                        ? 'text-[#38BDF8]'
                        : 'text-zinc-300'
                  }`}
                >
                  {statusText || 'Posicione seu rosto no centro.'}
                </p>
                {aiReady && (
                  <p className="text-[11px] text-zinc-500">
                    Análise facial ativa diretamente no seu aparelho
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={resetState}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#181B23] border border-white/10 text-zinc-300 text-xs font-medium cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  onClick={() => void captureFromVideo(livenessOk)}
                  className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capturar agora</span>
                </button>
              </div>
            </div>
          )}

          {stage === 'review' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-[11px] text-zinc-400 font-medium text-center">Foto do perfil</p>
                  <div className="aspect-square rounded-xl overflow-hidden bg-[#090A0D] border border-white/10 flex items-center justify-center">
                    {profileImageUrl ? (
                      <img
                        src={profileImageUrl}
                        alt="Foto do perfil"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-zinc-500 px-2 text-center">
                        Sem foto de perfil
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] text-zinc-400 font-medium text-center">Selfie ao vivo</p>
                  <div className="aspect-square rounded-xl overflow-hidden bg-[#090A0D] border border-white/10">
                    {capturedPreviewUrl && (
                      <img
                        src={capturedPreviewUrl}
                        alt="Selfie capturada"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#090A0D] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="text-[11px] text-zinc-400">Compatibilidade facial</p>
                  <p
                    className={`font-mono-num text-base font-bold ${
                      scoreMeta.tone === 'high'
                        ? 'text-emerald-400'
                        : scoreMeta.tone === 'mid'
                          ? 'text-amber-300'
                          : scoreMeta.tone === 'low'
                            ? 'text-[#FF6961]'
                            : 'text-zinc-200'
                    }`}
                  >
                    {matchScore !== null ? `${matchScore}% · ${scoreMeta.label}` : 'Análise manual'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-zinc-400">Prova de vida</p>
                  <p
                    className={`text-xs font-semibold inline-flex items-center gap-1 ${
                      livenessOk ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{livenessOk ? 'Confirmada' : 'Revisão manual'}</span>
                  </p>
                </div>
              </div>

              {errorText && (
                <p role="alert" className="text-xs text-[#FF8A84]">
                  {errorText}
                </p>
              )}

              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {willAutoApprove ? (
                  <>
                    Alta compatibilidade com prova de vida confirmada! Ao confirmar, seu selo azul{' '}
                    <span className="text-[#38BDF8] font-semibold">Verificado</span> será liberado
                    imediatamente e <strong className="text-zinc-200">sua selfie não ficará salva</strong>.
                  </>
                ) : (
                  <>
                    Como a compatibilidade ficou abaixo de {AUTO_APPROVE_MIN_SCORE}% ou sem prova de
                    vida automática, sua selfie vai para análise humana privada antes de liberar o
                    selo azul.
                  </>
                )}
              </p>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={resetState}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#181B23] border border-white/10 text-zinc-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Refazer</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmitForReview()}
                  className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                    willAutoApprove
                      ? 'bg-[#38BDF8] hover:bg-[#56CCF8] text-[#090A0D]'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>
                    {submitting
                      ? 'Confirmando...'
                      : willAutoApprove
                        ? 'Confirmar e ativar selo azul'
                        : 'Enviar para revisão'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {stage === 'error' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#FF453A]/10 border border-[#FF453A]/30 text-xs text-[#FF8A84] leading-relaxed">
                {errorText}
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => void startLiveVerification()}
                  className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#181B23] border border-white/10 text-white text-xs font-semibold cursor-pointer"
                >
                  Tentar câmera novamente
                </button>
                <label className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#38BDF8] text-[#090A0D] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>Enviar selfie pela câmera</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="user"
                    onChange={(e) => void handleFallbackFile(e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
