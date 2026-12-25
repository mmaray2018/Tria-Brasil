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
  return raw
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, '');
}

function classifyTokenKind(token: string): 'instagram' | 'facebook' | 'unknown' {
  if (/^IG/i.test(token)) return 'instagram';
  if (/^EAA/i.test(token)) return 'facebook';
  return 'unknown';
}

async function fetchIgProfile(
  igToken: string
): Promise<{ id: string; username: string; accountType: string; graphBase: string }> {
  const tokenKind = classifyTokenKind(igToken);

  // If the user generated a Facebook Login token (EAA...), resolve IG account via graph.facebook.com
  if (tokenKind === 'facebook') {
    const fbRes = await fetch(
      'https://graph.facebook.com/v22.0/me/accounts?fields=id,name,instagram_business_account{id,username}',
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${igToken}` },
      }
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
    throw new Error(
      'Você colou um token do Facebook (EAA...), mas nenhuma conta do Instagram vinculada a uma Página do Facebook foi encontrada. Use o token gerado em "API com login do Instagram" (começa com IG...).'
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
        `O token em IG_ACCESS_TOKEN foi recusado pela Meta (inativo, expirado ou copiado incompleto; início detectado: ${
          tokenKind === 'instagram' ? 'IG...' : 'formato diferente de IG...'
        }). Gere um novo token em "API com login do Instagram", atualize na Vercel e faça Redeploy.`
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
