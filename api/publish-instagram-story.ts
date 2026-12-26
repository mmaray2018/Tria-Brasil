const FOUNDER_EMAIL = 'rosspowdark@gmail.com';
const IG_GRAPH_BASE = 'https://graph.instagram.com/v22.0';
const ALLOWED_IMAGE_SUFFIX = '.supabase.co';
const ALLOWED_EXACT_HOSTS = new Set(['trisalbrasil.com', 'www.trisalbrasil.com']);
const ALLOWED_STORAGE_PREFIX = '/storage/v1/object/public/profile-photos/';

interface ServerlessRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: Record<string, unknown>) => void;
}

function readHeader(req: ServerlessRequest, name: string): string {
  const lower = name.toLowerCase();
  const raw = req.headers?.[lower] ?? req.headers?.[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeErrorText(text: string, secret?: string): string {
  let clean = text;
  if (secret && secret.length > 6) {
    clean = clean.split(secret).join('[REDACTED]');
  }
  return clean.slice(0, 260);
}

function parseBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

function isAllowedStoryImageUrl(rawUrl: string, configuredSupabaseHost: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    host.includes(':')
  ) {
    return false;
  }

  if (ALLOWED_EXACT_HOSTS.has(host)) {
    return true;
  }

  if (configuredSupabaseHost && host === configuredSupabaseHost) {
    return parsed.pathname.startsWith(ALLOWED_STORAGE_PREFIX);
  }

  if (host.endsWith(ALLOWED_IMAGE_SUFFIX) && parsed.pathname.startsWith(ALLOWED_STORAGE_PREFIX)) {
    return true;
  }

  return false;
}

async function verifyFounderJwt(authHeader: string): Promise<{
  ok: boolean;
  status: number;
  error?: string;
}> {
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Sessão não autenticada. Entre novamente como fundador.' };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 20) {
    return { ok: false, status: 401, error: 'Token de sessão inválido.' };
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).replace(/\/+$/, '');
  const supabaseAnonKey =
    process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      status: 500,
      error: 'Configuração do Supabase ausente no servidor da Vercel.',
    };
  }

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!userRes.ok) {
    return { ok: false, status: 401, error: 'Sua sessão expirou. Faça login novamente.' };
  }

  const userData = (await userRes.json()) as { email?: string };
  const email = typeof userData.email === 'string' ? userData.email.trim().toLowerCase() : '';
  if (email !== FOUNDER_EMAIL) {
    return { ok: false, status: 403, error: 'Acesso exclusivo do fundador do Trisal Brasil.' };
  }

  return { ok: true, status: 200 };
}

function cleanSecret(raw: string | undefined): string {
  if (!raw) return '';
  let val = raw
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim();
  // Strip accidental key prefix like "IG_ACCESS_TOKEN=" or "access_token=" or "Bearer "
  val = val.replace(/^(IG_ACCESS_TOKEN|access_token)\s*=\s*/i, '');
  val = val.replace(/^Bearer\s+/i, '');
  // If a full callback URL containing access_token=... was pasted, extract only the token value
  const urlTokenMatch = val.match(/[?#&]access_token=([^&#\s]+)/i);
  if (urlTokenMatch?.[1]) {
    try {
      val = decodeURIComponent(urlTokenMatch[1]);
    } catch {
      val = urlTokenMatch[1];
    }
  }
  return val.replace(/^["'`]+|["'`]+$/g, '').replace(/\s+/g, '');
}

function classifyTokenKind(token: string): 'instagram' | 'facebook' | 'unknown' {
  if (/^IG/i.test(token)) return 'instagram';
  if (/^EAA/i.test(token)) return 'facebook';
  return 'unknown';
}

function describeTokenShape(token: string): string {
  const len = token.length;
  if (/^https?:\/\//i.test(token)) {
    return `um link URL (${len} caracteres) — cole só o token, não o link inteiro`;
  }
  if (/^code=/i.test(token) || (/^AQ/i.test(token) && len > 40)) {
    return `um código temporário de login (${len} caracteres), não um token de acesso`;
  }
  if (/^[0-9a-f]{32}$/i.test(token)) {
    return `32 caracteres hexadecimais — isso é a Chave Secreta do App (App Secret), não o token`;
  }
  if (/^\d{10,20}$/.test(token)) {
    return `apenas números (${len} dígitos) — isso é um ID, não o token`;
  }
  if (len < 40) {
    return `texto muito curto (${len} caracteres) — um token da Meta tem mais de 100 caracteres`;
  }
  if (/^IG/i.test(token)) return `token IG... (${len} caracteres)`;
  if (/^EAA/i.test(token)) return `token EAA... (${len} caracteres)`;
  return `formato desconhecido (${len} caracteres)`;
}

async function fetchIgProfile(
  igToken: string
): Promise<{ id: string; username: string; accountType: string; graphBase: string }> {
  const tokenKind = classifyTokenKind(igToken);

  // If the user generated a Facebook Login / Unified Login SUAT token (EAA...), resolve IG account via graph.facebook.com
  if (tokenKind === 'facebook') {
    const authHeaders = { Authorization: `Bearer ${igToken}` };

    // 1) Try Facebook Page -> linked Instagram Business Account
    const fbRes = await fetch(
      'https://graph.facebook.com/v22.0/me/accounts?fields=id,name,instagram_business_account{id,username}',
      { method: 'GET', headers: authHeaders }
    );
    const fbData = (await fbRes.json()) as {
      data?: Array<{
        instagram_business_account?: { id?: string; username?: string };
      }>;
      error?: { message?: string };
    };
    const linkedIg = fbData.data?.find((p) => p.instagram_business_account?.id)
      ?.instagram_business_account;
    if (fbRes.ok && linkedIg?.id) {
      return {
        id: String(linkedIg.id),
        username: String(linkedIg.username || ''),
        accountType: 'PROFISSIONAL',
        graphBase: 'https://graph.facebook.com/v22.0',
      };
    }

    // 2) Try Unified Login SUAT -> assigned_instagram_accounts (no Facebook Page required)
    const assignedRes = await fetch(
      'https://graph.facebook.com/v22.0/me/assigned_instagram_accounts?fields=id,username',
      { method: 'GET', headers: authHeaders }
    );
    const assignedData = (await assignedRes.json()) as {
      data?: Array<{ id?: string; username?: string }>;
      error?: { message?: string };
    };
    const assignedIg = assignedData.data?.find((a) => a.id);
    if (assignedRes.ok && assignedIg?.id) {
      return {
        id: String(assignedIg.id),
        username: String(assignedIg.username || ''),
        accountType: 'PROFISSIONAL',
        graphBase: 'https://graph.facebook.com/v22.0',
      };
    }

    // 3) If IG_USER_ID env var is provided explicitly, test reading it directly
    const envIgId = cleanSecret(process.env.IG_USER_ID);
    if (envIgId) {
      const directRes = await fetch(
        `https://graph.facebook.com/v22.0/${encodeURIComponent(envIgId)}?fields=id,username`,
        { method: 'GET', headers: authHeaders }
      );
      const directData = (await directRes.json()) as { id?: string; username?: string };
      if (directRes.ok && directData.id) {
        return {
          id: String(directData.id),
          username: String(directData.username || ''),
          accountType: 'PROFISSIONAL',
          graphBase: 'https://graph.facebook.com/v22.0',
        };
      }
    }

    // 4) Last check: debug message if token itself is invalid/expired
    if (!fbRes.ok && fbData.error?.message) {
      throw new Error(sanitizeErrorText(fbData.error.message, igToken));
    }

    throw new Error(
      'Token válido da Meta, mas nenhuma conta do Instagram foi liberada para ele ainda. Ao autorizar no URL de login, marque a sua conta do Instagram (ou defina IG_USER_ID na Vercel).'
    );
  }

  const url = `${IG_GRAPH_BASE}/me?fields=user_id,id,username,account_type`;
  const res = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${igToken}` },
  });
  const data = (await res.json()) as {
    id?: string;
    user_id?: string;
    username?: string;
    account_type?: string;
    error?: { message?: string; code?: number };
  };

  if (!res.ok || (!data.user_id && !data.id)) {
    const rawMsg = data.error?.message || 'Não foi possível validar o token no Instagram.';
    if (/active access token/i.test(rawMsg) || data.error?.code === 190 || data.error?.code === 2500) {
      throw new Error(
        `O valor salvo em IG_ACCESS_TOKEN foi recusado pela Meta — detectado: ${describeTokenShape(
          igToken
        )}. Confira o valor em Production na Vercel e faça Redeploy.`
      );
    }
    throw new Error(sanitizeErrorText(rawMsg, igToken));
  }

  return {
    id: String(data.user_id || data.id),
    username: String(data.username || ''),
    accountType: String(data.account_type || ''),
    graphBase: IG_GRAPH_BASE,
  };
}

async function waitForContainerReady(
  graphBase: string,
  containerId: string,
  igToken: string
): Promise<{ ready: boolean; error?: string }> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const checkUrl = `${graphBase}/${encodeURIComponent(
      containerId
    )}?fields=status_code,status`;
    const checkRes = await fetch(checkUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${igToken}` },
    });
    if (!checkRes.ok) {
      return { ready: true };
    }
    const statusData = (await checkRes.json()) as {
      status_code?: string;
      status?: string;
    };
    const code = (statusData.status_code || '').toUpperCase();
    if (code === 'FINISHED' || code === 'PUBLISHED' || !code) {
      return { ready: true };
    }
    if (code === 'ERROR' || code === 'EXPIRED') {
      return {
        ready: false,
        error: sanitizeErrorText(
          statusData.status || 'A Meta recusou o formato desta imagem.',
          igToken
        ),
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return { ready: true };
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Método não permitido.' });
    return;
  }

  const igToken = cleanSecret(process.env.IG_ACCESS_TOKEN);
  if (!igToken) {
    res.status(503).json({
      ok: false,
      error: 'A variável IG_ACCESS_TOKEN ainda não está ativa neste ambiente da Vercel.',
    });
    return;
  }

  const authCheck = await verifyFounderJwt(readHeader(req, 'authorization'));
  if (!authCheck.ok) {
    res.status(authCheck.status).json({ ok: false, error: authCheck.error || 'Não autorizado.' });
    return;
  }

  const body = parseBody(req.body);
  const action = body.action === 'status' ? 'status' : 'publish';

  try {
    const profile = await fetchIgProfile(igToken);

    if (action === 'status') {
      res.status(200).json({
        ok: true,
        connected: true,
        userId: profile.id,
        username: profile.username,
        accountType: profile.accountType,
      });
      return;
    }

    const rawImageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const configuredSupabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
    let configuredSupabaseHost: string | null = null;
    if (configuredSupabaseUrl) {
      try {
        configuredSupabaseHost = new URL(configuredSupabaseUrl).hostname.toLowerCase();
      } catch {
        configuredSupabaseHost = null;
      }
    }

    if (!isAllowedStoryImageUrl(rawImageUrl, configuredSupabaseHost)) {
      res.status(400).json({
        ok: false,
        error: 'URL da imagem do Story inválida ou fora do domínio permitido.',
      });
      return;
    }

    const igUserId = cleanSecret(process.env.IG_USER_ID) || profile.id;
    const graphBase = profile.graphBase;

    // Step 1: Create Instagram Story media container
    const createBody = new URLSearchParams({
      image_url: rawImageUrl,
      media_type: 'STORIES',
      access_token: igToken,
    });
    const createRes = await fetch(
      `${graphBase}/${encodeURIComponent(igUserId)}/media`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: createBody.toString(),
      }
    );
    const createData = (await createRes.json()) as {
      id?: string;
      error?: { message?: string; code?: number };
    };

    if (!createRes.ok || !createData.id) {
      const msg =
        createData.error?.message ||
        'A Meta não conseguiu criar o Story. Verifique as permissões do token.';
      res.status(502).json({ ok: false, error: sanitizeErrorText(msg, igToken) });
      return;
    }

    // Step 2: Ensure container is ready before publishing
    const readiness = await waitForContainerReady(graphBase, createData.id, igToken);
    if (!readiness.ready) {
      res.status(502).json({
        ok: false,
        error: readiness.error || 'A imagem do Story falhou no processamento da Meta.',
      });
      return;
    }

    // Step 3: Publish Story container
    const publishBody = new URLSearchParams({
      creation_id: createData.id,
      access_token: igToken,
    });
    const publishRes = await fetch(
      `${graphBase}/${encodeURIComponent(igUserId)}/media_publish`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: publishBody.toString(),
      }
    );
    const publishData = (await publishRes.json()) as {
      id?: string;
      error?: { message?: string };
    };

    if (!publishRes.ok || !publishData.id) {
      const msg =
        publishData.error?.message || 'Não foi possível finalizar a publicação do Story.';
      res.status(502).json({ ok: false, error: sanitizeErrorText(msg, igToken) });
      return;
    }

    res.status(200).json({
      ok: true,
      mediaId: String(publishData.id),
      username: profile.username,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Erro ao conectar com o Instagram.';
    res.status(502).json({
      ok: false,
      error: sanitizeErrorText(rawMsg, igToken),
    });
  }
}
