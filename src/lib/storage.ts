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

export async function uploadFounderStoryJpg(
  blob: Blob
): Promise<{ publicUrl: string | null; accessToken: string | null; error: string | null }> {
  if (!supabase) return { publicUrl: null, accessToken: null, error: 'Banco indisponível.' };

  try {
    const { data: sessionRes } = await supabase.auth.getSession();
    const uid = sessionRes.session?.user?.id;
    const accessToken = sessionRes.session?.access_token ?? null;
    if (!uid || !accessToken) {
      return {
        publicUrl: null,
        accessToken: null,
        error: 'Sessão expirada. Entre novamente como fundador.',
      };
    }

    const filePath = `${uid}/story-latest.jpg`;
    const { error: uploadErr } = await supabase.storage
      .from('profile-photos')
      .upload(filePath, blob, {
        contentType: 'image/jpeg',
        upsert: true,
        cacheControl: '300',
      });

    if (uploadErr) {
      return {
        publicUrl: null,
        accessToken: null,
        error: `Não foi possível hospedar a imagem do Story: ${uploadErr.message}`,
      };
    }

    const { data: publicData } = supabase.storage
      .from('profile-photos')
      .getPublicUrl(filePath);

    return {
      publicUrl: `${publicData.publicUrl}?t=${Date.now()}`,
      accessToken,
      error: null,
    };
  } catch (err) {
    return {
      publicUrl: null,
      accessToken: null,
      error: err instanceof Error ? err.message : 'Erro ao preparar o Story.',
    };
  }
}

export async function uploadProfileGalleryPhoto(
  file: File,
  profileId: string,
  slotIndex: number,
  currentPhotos: string[]
): Promise<{ publicUrl: string | null; photos: string[]; error: string | null }> {
  if (!supabase) {
    return { publicUrl: null, photos: currentPhotos, error: 'Banco indisponível.' };
  }

  try {
    const { data: userRes } = await supabase.auth.getUser();
    const uid = userRes.user?.id;
    if (!uid) {
      return {
        publicUrl: null,
        photos: currentPhotos,
        error: 'Entre com Google primeiro para enviar suas fotos.',
      };
    }

    const safeSlot = Math.max(0, Math.min(5, Math.floor(slotIndex)));
    const jpegBlob = await compressImageToJpeg(file, 1080, 0.84);
    const filePath = safeSlot === 0 ? `${uid}/avatar.jpg` : `${uid}/gallery_${safeSlot}.jpg`;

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
        photos: currentPhotos,
        error: 'Execute a Aba 11 no SQL Editor do Supabase para liberar o envio de fotos.',
      };
    }

    const { data: publicData } = supabase.storage
      .from('profile-photos')
      .getPublicUrl(filePath);

    const cacheBustedUrl = `${publicData.publicUrl}?t=${Date.now()}`;
    const nextPhotos = [...currentPhotos];
    while (nextPhotos.length < safeSlot) {
      nextPhotos.push('');
    }
    if (safeSlot < nextPhotos.length) {
      nextPhotos[safeSlot] = cacheBustedUrl;
    } else {
      nextPhotos.push(cacheBustedUrl);
    }
    const cleanPhotos = nextPhotos.filter(Boolean).slice(0, 6);

    await saveProfilePhotosArray(profileId, cleanPhotos);
    return { publicUrl: cacheBustedUrl, photos: cleanPhotos, error: null };
  } catch (err) {
    return {
      publicUrl: null,
      photos: currentPhotos,
      error: err instanceof Error ? err.message : 'Erro ao enviar foto.',
    };
  }
}

export async function saveProfilePhotosArray(
  profileId: string,
  photos: string[]
): Promise<{ ok: boolean }> {
  if (!supabase) return { ok: false };
  const cleanPhotos = photos.filter(Boolean).slice(0, 6);
  const coverUrl = cleanPhotos[0] ?? null;
  const nowIso = new Date().toISOString();

  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        image_url: coverUrl,
        photos: cleanPhotos,
        updated_at: nowIso,
      })
      .eq('id', profileId);

    if (!error) return { ok: true };

    // Fallback gracefully if Aba 18 SQL (`photos` column) hasn't been executed yet
    const { error: fallbackErr } = await supabase
      .from('profiles')
      .update({
        image_url: coverUrl,
        updated_at: nowIso,
      })
      .eq('id', profileId);

    return { ok: !fallbackErr };
  } catch {
    return { ok: false };
  }
}

export const AUTO_APPROVE_MIN_SCORE = 80;

export interface SelfieUploadMeta {
  faceMatchScore?: number | null;
  faceLivenessOk?: boolean;
}

export interface SelfieUploadResult {
  selfiePath: string | null;
  submittedAt: string | null;
  autoApproved: boolean;
  error: string | null;
}

export async function uploadVerificationSelfie(
  fileOrBlob: File | Blob,
  profileId: string,
  meta?: SelfieUploadMeta
): Promise<SelfieUploadResult> {
  if (!supabase) {
    return { selfiePath: null, submittedAt: null, autoApproved: false, error: 'Banco indisponível.' };
  }

  try {
    const { data: userRes } = await supabase.auth.getUser();
    const uid = userRes.user?.id;
    if (!uid) {
      return {
        selfiePath: null,
        submittedAt: null,
        autoApproved: false,
        error: 'Entre com Google primeiro para enviar sua selfie.',
      };
    }

    const nowIso = new Date().toISOString();
    const normalizedScore =
      typeof meta?.faceMatchScore === 'number' && !Number.isNaN(meta.faceMatchScore)
        ? Math.max(0, Math.min(100, Math.round(meta.faceMatchScore)))
        : null;
    const livenessOk = Boolean(meta?.faceLivenessOk);

    // Hybrid path A: High compatibility (>=80%) + liveness confirmed -> auto-approve via server RPC
    // without storing the raw private selfie image in Storage.
    if (normalizedScore !== null && normalizedScore >= AUTO_APPROVE_MIN_SCORE && livenessOk) {
      const rpcRes = await supabase.rpc('submit_facial_verification', {
        p_profile_id: profileId,
        p_score: normalizedScore,
        p_liveness: true,
        p_selfie_path: null,
      });

      if (!rpcRes.error) {
        const approved = Boolean(
          rpcRes.data && typeof rpcRes.data === 'object' && 'approved' in rpcRes.data
            ? (rpcRes.data as { approved?: boolean }).approved
            : true
        );
        return {
          selfiePath: null,
          submittedAt: nowIso,
          autoApproved: approved,
          error: null,
        };
      }
      // If Aba 13 SQL isn't executed yet, fall through to private human review queue.
    }

    // Hybrid path B: Borderline / manual / fallback -> upload private selfie for human founder review.
    const jpegBlob =
      fileOrBlob instanceof File
        ? await compressImageToJpeg(fileOrBlob, 900, 0.84)
        : fileOrBlob;

    if (jpegBlob.size > 5 * 1024 * 1024) {
      return {
        selfiePath: null,
        submittedAt: null,
        autoApproved: false,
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
        autoApproved: false,
        error: 'Execute a Aba 11 no SQL Editor do Supabase para liberar o envio de selfie.',
      };
    }

    const rpcFallbackRes = await supabase.rpc('submit_facial_verification', {
      p_profile_id: profileId,
      p_score: normalizedScore,
      p_liveness: livenessOk,
      p_selfie_path: filePath,
    });

    if (rpcFallbackRes.error) {
      const fullPayload: Record<string, unknown> = {
        selfie_path: filePath,
        selfie_status: 'pending',
        face_match_score: normalizedScore,
        face_liveness_ok: livenessOk,
        selfie_submitted_at: nowIso,
        updated_at: nowIso,
      };

      const { error: updateErr } = await supabase
        .from('profiles')
        .update(fullPayload)
        .eq('id', profileId);

      if (updateErr) {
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
            autoApproved: false,
            error: `A selfie subiu, mas não foi vinculada ao perfil: ${basicErr.message}`,
          };
        }
      }
    }

    return { selfiePath: filePath, submittedAt: nowIso, autoApproved: false, error: null };
  } catch (err) {
    return {
      selfiePath: null,
      submittedAt: null,
      autoApproved: false,
      error: err instanceof Error ? err.message : 'Erro ao enviar selfie.',
    };
  }
}

export async function deletePrivateSelfie(selfiePath?: string | null): Promise<void> {
  if (!supabase || !selfiePath) return;
  try {
    await supabase.storage.from('verification-selfies').remove([selfiePath]);
  } catch {
    // Non-blocking cleanup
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
