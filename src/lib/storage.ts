import { supabase } from './supabase';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_ORIGINAL_BYTES = 12 * 1024 * 1024; // Accept up to 12 MB raw mobile camera shot before resizing

async function compressImageToJpeg(file: File, maxDimension: number, quality = 0.84): Promise<Blob> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Envie uma imagem em JPG, PNG ou WebP.');
  }
  if (file.size > MAX_ORIGINAL_BYTES) {
    throw new Error('A imagem é muito grande. Escolha uma foto de até 12 MB.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler essa imagem.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Seu navegador não conseguiu processar a imagem.');
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
    );
    if (!blob) throw new Error('Falha ao comprimir a imagem.');
    if (blob.size > 5 * 1024 * 1024) {
      throw new Error('A imagem ficou acima de 5 MB após ajuste. Tente outra foto.');
    }
    return blob;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadProfilePhoto(
  file: File,
  profileId: string
): Promise<{ publicUrl: string | null; error: string | null }> {
  if (!supabase) return { publicUrl: null, error: 'Banco indisponível.' };

  try {
    const { data: userRes } = await supabase.auth.getUser();
    const uid = userRes.user?.id;
    if (!uid) {
      return { publicUrl: null, error: 'Entre com Google primeiro para enviar sua foto.' };
    }

    const jpegBlob = await compressImageToJpeg(file, 1080, 0.84);
    const filePath = `${uid}/avatar.jpg`;

    const { error: uploadErr } = await supabase.storage
      .from('profile-photos')
      .upload(filePath, jpegBlob, {
        contentType: 'image/jpeg',
        upsert: true,
        cacheControl: '3600',
      });

    if (uploadErr) {
      return {
        publicUrl: null,
        error: 'Execute a Aba 11 no SQL Editor do Supabase para liberar o envio de fotos.',
      };
    }

    const { data: publicData } = supabase.storage
      .from('profile-photos')
      .getPublicUrl(filePath);

    const cacheBustedUrl = `${publicData.publicUrl}?t=${Date.now()}`;

    const { error: updateErr } = await supabase
      .from('profiles')
      .update({ image_url: cacheBustedUrl, updated_at: new Date().toISOString() })
      .eq('id', profileId);

    if (updateErr) {
      return {
        publicUrl: null,
        error: `A foto subiu, mas não foi salva no perfil: ${updateErr.message}`,
      };
    }

    return { publicUrl: cacheBustedUrl, error: null };
  } catch (err) {
    return {
      publicUrl: null,
      error: err instanceof Error ? err.message : 'Erro ao enviar foto.',
    };
  }
}

export interface SelfieUploadMeta {
  faceMatchScore?: number | null;
  faceLivenessOk?: boolean;
}

export async function uploadVerificationSelfie(
  fileOrBlob: File | Blob,
  profileId: string,
  meta?: SelfieUploadMeta
): Promise<{ selfiePath: string | null; submittedAt: string | null; error: string | null }> {
  if (!supabase) return { selfiePath: null, submittedAt: null, error: 'Banco indisponível.' };

  try {
    const { data: userRes } = await supabase.auth.getUser();
    const uid = userRes.user?.id;
    if (!uid) {
      return {
        selfiePath: null,
        submittedAt: null,
        error: 'Entre com Google primeiro para enviar sua selfie.',
      };
    }

    const jpegBlob =
      fileOrBlob instanceof File
        ? await compressImageToJpeg(fileOrBlob, 900, 0.84)
        : fileOrBlob;

    if (jpegBlob.size > 5 * 1024 * 1024) {
      return {
        selfiePath: null,
        submittedAt: null,
        error: 'A imagem ficou acima de 5 MB. Tente novamente.',
      };
    }

    const filePath = `${uid}/selfie.jpg`;

    const { error: uploadErr } = await supabase.storage
      .from('verification-selfies')
      .upload(filePath, jpegBlob, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (uploadErr) {
      return {
        selfiePath: null,
        submittedAt: null,
        error: 'Execute a Aba 11 no SQL Editor do Supabase para liberar o envio de selfie.',
      };
    }

    const nowIso = new Date().toISOString();
    const normalizedScore =
      typeof meta?.faceMatchScore === 'number' && !Number.isNaN(meta.faceMatchScore)
        ? Math.max(0, Math.min(100, Math.round(meta.faceMatchScore)))
        : null;

    const fullPayload: Record<string, unknown> = {
      selfie_path: filePath,
      selfie_status: 'pending',
      face_match_score: normalizedScore,
      face_liveness_ok: Boolean(meta?.faceLivenessOk),
      selfie_submitted_at: nowIso,
      updated_at: nowIso,
    };

    const { error: updateErr } = await supabase
      .from('profiles')
      .update(fullPayload)
      .eq('id', profileId);

    if (updateErr) {
      // Fallback gracefully if Aba 12 SQL hasn't been executed yet
      const { error: basicErr } = await supabase
        .from('profiles')
        .update({
          selfie_path: filePath,
          selfie_status: 'pending',
          updated_at: nowIso,
        })
        .eq('id', profileId);

      if (basicErr) {
        return {
          selfiePath: null,
          submittedAt: null,
          error: `A selfie subiu, mas não foi vinculada ao perfil: ${basicErr.message}`,
        };
      }
    }

    return { selfiePath: filePath, submittedAt: nowIso, error: null };
  } catch (err) {
    return {
      selfiePath: null,
      submittedAt: null,
      error: err instanceof Error ? err.message : 'Erro ao enviar selfie.',
    };
  }
}

export async function getFounderSelfieSignedUrl(
  selfiePath: string
): Promise<{ url: string | null; error: string | null }> {
  if (!supabase) return { url: null, error: 'Banco indisponível.' };
  const { data, error } = await supabase.storage
    .from('verification-selfies')
    .createSignedUrl(selfiePath, 300);

  if (error || !data?.signedUrl) {
    return { url: null, error: error?.message || 'Não foi possível abrir a selfie.' };
  }
  return { url: data.signedUrl, error: null };
}
