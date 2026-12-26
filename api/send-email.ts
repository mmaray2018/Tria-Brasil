const FOUNDER_EMAIL = 'rosspowdark@gmail.com';
const RESEND_API_ENDPOINT = 'https://api.resend.com/emails';
const DEFAULT_FROM_EMAIL = 'Trisal Brasil <contato@trisalbrasil.com>';
const DEFAULT_REPLY_TO = 'contato@trisalbrasil.com';
const APP_URL = 'https://www.trisalbrasil.com/';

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

function cleanHeaderValue(raw: string, maxLen: number): string {
  return raw.replace(/[\r\n\0]+/g, ' ').trim().slice(0, maxLen);
}

function cleanApiKey(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^RESEND_API_KEY\s*=\s*/i, '')
    .replace(/^Bearer\s+/i, '')
    .replace(/\s+/g, '');
}

function sanitizeErrorText(text: string, secret?: string): string {
  let clean = text;
  if (secret && secret.length > 6) {
    clean = clean.split(secret).join('[REDACTED]');
  }
  return clean.slice(0, 260);
}

function isValidSingleEmail(raw: string): boolean {
  if (!raw || raw.length > 160) return false;
  if (/[\r\n\0\s,;<>]/.test(raw)) return false;
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(raw);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractEmailFromSender(sender: string): string {
  const match = sender.match(/<([^>]+)>/);
  const candidate = (match?.[1] ?? sender).trim();
  return isValidSingleEmail(candidate) ? candidate : DEFAULT_REPLY_TO;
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

function buildBrandedHtml(params: {
  badgeText: string;
  headline: string;
  recipientName: string;
  bodyHtml: string;
  ctaLabel: string;
  replyToEmail: string;
}): string {
  const safeBadge = escapeHtml(params.badgeText);
  const safeHeadline = escapeHtml(params.headline);
  const safeName = escapeHtml(params.recipientName);
  const safeCta = escapeHtml(params.ctaLabel);
  const safeReply = escapeHtml(params.replyToEmail);

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${safeHeadline}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#090A0D;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F4F4F5;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#090A0D;padding:32px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#12141A;border:1px solid #262936;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="height:4px;background:linear-gradient(90deg,#FD297B 0%,#FF5864 50%,#FF655B 100%);font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:28px 28px 18px 28px;">
                <p style="margin:0 0 12px 0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#FACC15;">${safeBadge}</p>
                <h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:800;color:#FFFFFF;">${safeHeadline}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:0 28px 24px 28px;font-size:15px;line-height:1.6;color:#D4D4D8;">
                <p style="margin:0 0 16px 0;color:#FFFFFF;">Olá, <strong>${safeName}</strong>!</p>
                ${params.bodyHtml}
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0 8px 0;">
                  <tr>
                    <td align="center" style="border-radius:12px;background:linear-gradient(90deg,#FD297B 0%,#FF5864 100%);">
                      <a href="${APP_URL}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:12px;">${safeCta}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;background-color:#0B0C11;border-top:1px solid #20232E;font-size:12px;line-height:1.5;color:#71717A;">
                <p style="margin:0 0 4px 0;color:#A1A1AA;font-weight:600;">Trisal Brasil · Comunidade 18+ consensual e discreta</p>
                <p style="margin:0;">Este é um e-mail oficial enviado por <a href="mailto:${safeReply}" style="color:#FF8A94;text-decoration:none;">${safeReply}</a>. Você pode responder diretamente a esta mensagem se precisar de ajuda.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Método não permitido. Use POST.' });
    return;
  }

  const authCheck = await verifyFounderJwt(readHeader(req, 'authorization'));
  if (!authCheck.ok) {
    res.status(authCheck.status).json({ ok: false, error: authCheck.error });
    return;
  }

  const apiKey = cleanApiKey(process.env.RESEND_API_KEY);
  const configuredFrom = cleanHeaderValue(
    process.env.OFFICIAL_FROM_EMAIL || DEFAULT_FROM_EMAIL,
    180
  );
  const configuredReplyTo = cleanHeaderValue(
    process.env.OFFICIAL_REPLY_TO || extractEmailFromSender(configuredFrom),
    160
  );
  const safeReplyTo = isValidSingleEmail(configuredReplyTo)
    ? configuredReplyTo
    : DEFAULT_REPLY_TO;
  const fromDisplay = extractEmailFromSender(configuredFrom);

  const body = parseBody(req.body);
  const action = typeof body.action === 'string' ? body.action.trim() : 'status';

  if (action === 'status') {
    res.status(200).json({
      ok: true,
      configured: Boolean(apiKey),
      fromEmail: configuredFrom,
      fromAddress: fromDisplay,
      replyTo: safeReplyTo,
    });
    return;
  }

  if (action !== 'send') {
    res.status(400).json({ ok: false, error: 'Ação inválida.' });
    return;
  }

  if (!apiKey) {
    res.status(503).json({
      ok: false,
      configured: false,
      error:
        'RESEND_API_KEY ainda não foi configurada na Vercel. Ative o domínio trisalbrasil.com no Resend, adicione a chave na Vercel e faça Redeploy.',
    });
    return;
  }

  const to = typeof body.to === 'string' ? cleanHeaderValue(body.to, 160).toLowerCase() : '';
  if (!isValidSingleEmail(to)) {
    res.status(400).json({ ok: false, error: 'Endereço de e-mail do destinatário inválido.' });
    return;
  }

  const recipientName =
    typeof body.recipientName === 'string' && body.recipientName.trim()
      ? cleanHeaderValue(body.recipientName, 80)
      : 'membro';

  const kind = body.kind === 'vip_coronation' ? 'vip_coronation' : 'custom';

  let subject = '';
  let text = '';
  let html = '';

  if (kind === 'vip_coronation') {
    const vipNumRaw = Number(body.vipNumber);
    const vipNumber = Number.isInteger(vipNumRaw) && vipNumRaw >= 1 && vipNumRaw <= 100 ? vipNumRaw : null;
    const vipPhrase =
      typeof body.vipPhrase === 'string' && body.vipPhrase.trim()
        ? body.vipPhrase.trim().slice(0, 400)
        : 'Obrigado por acreditar no Trisal Brasil desde o primeiro capítulo!';
    const vipExpiry =
      typeof body.vipExpiresAt === 'string' && body.vipExpiresAt.trim()
        ? cleanHeaderValue(body.vipExpiresAt, 40)
        : '1 ano';

    subject = cleanHeaderValue(
      vipNumber
        ? `Seu Passaporte VIP Fundador #${vipNumber} no Trisal Brasil`
        : 'Seu Passaporte VIP Fundador no Trisal Brasil',
      140
    );

    text = [
      `Olá, ${recipientName}!`,
      '',
      vipNumber
        ? `Você faz parte dos primeiros 100 membros do Trisal Brasil — seu Passaporte VIP Fundador #${vipNumber} (1 ano grátis, válido até ${vipExpiry}) está ativo na sua conta!`
        : `Você faz parte dos primeiros 100 membros do Trisal Brasil — seu Passaporte VIP Fundador (1 ano grátis, válido até ${vipExpiry}) está ativo na sua conta!`,
      '',
      `“${vipPhrase}”`,
      '',
      `Acesse o app: ${APP_URL}`,
      '',
      'Com carinho e respeito,',
      'Equipe Trisal Brasil',
      safeReplyTo,
    ].join('\n');

    const safeNumberLabel = vipNumber ? `#${vipNumber}` : 'OFICIAL';
    const bodyHtml = `
      <p style="margin:0 0 16px 0;">Você faz parte dos <strong>primeiros 100 membros</strong> que ajudaram a dar vida ao Trisal Brasil. Por isso, o seu <strong>Passaporte VIP Fundador ${escapeHtml(safeNumberLabel)}</strong> já está ativo com <strong>1 ano grátis</strong> (válido até <strong>${escapeHtml(vipExpiry)}</strong>).</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background-color:#1A1610;border:1px solid #6B5318;border-radius:14px;">
        <tr>
          <td style="padding:18px 20px;">
            <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#FACC15;">Mensagem exclusiva ${escapeHtml(safeNumberLabel)}</p>
            <p style="margin:0;font-size:15px;line-height:1.55;color:#FEF3C7;font-style:italic;">“${escapeHtml(vipPhrase)}”</p>
          </td>
        </tr>
      </table>
      <p style="margin:0;">Entre no app para ver o seu selo dourado de fundador e aproveitar todas as conexões com discrição e respeito.</p>`;

    html = buildBrandedHtml({
      badgeText: `Passaporte VIP Fundador ${safeNumberLabel}`,
      headline: 'Obrigado por acreditar desde o início',
      recipientName,
      bodyHtml,
      ctaLabel: 'Abrir o Trisal Brasil',
      replyToEmail: safeReplyTo,
    });
  } else {
    subject =
      typeof body.subject === 'string' && body.subject.trim()
        ? cleanHeaderValue(body.subject, 140)
        : 'Comunicado oficial do Trisal Brasil';
    const rawMessage = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : '';
    if (!rawMessage) {
      res.status(400).json({ ok: false, error: 'Escreva a mensagem antes de enviar.' });
      return;
    }

    text = [`Olá, ${recipientName}!`, '', rawMessage, '', 'Com respeito,', 'Equipe Trisal Brasil', safeReplyTo].join('\n');

    const paragraphs = rawMessage
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean)
      .map(
        (block) =>
          `<p style="margin:0 0 14px 0;">${escapeHtml(block).replace(/\n/g, '<br />')}</p>`
      )
      .join('');

    html = buildBrandedHtml({
      badgeText: 'Comunicado Oficial · Trisal Brasil',
      headline: subject,
      recipientName,
      bodyHtml: paragraphs,
      ctaLabel: 'Acessar o Trisal Brasil',
      replyToEmail: safeReplyTo,
    });
  }

  try {
    const resendRes = await fetch(RESEND_API_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: configuredFrom,
        to: [to],
        reply_to: safeReplyTo,
        subject,
        text,
        html,
      }),
    });

    const data = (await resendRes.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };

    if (!resendRes.ok) {
      const detail = sanitizeErrorText(
        data.message || data.name || `HTTP ${resendRes.status}`,
        apiKey
      );
      res.status(resendRes.status >= 400 && resendRes.status < 600 ? resendRes.status : 502).json({
        ok: false,
        error: `Falha ao enviar pelo domínio oficial: ${detail}`,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      id: data.id ?? null,
      fromAddress: fromDisplay,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro de conexão com o serviço de e-mail.';
    res.status(502).json({
      ok: false,
      error: sanitizeErrorText(msg, apiKey),
    });
  }
}
