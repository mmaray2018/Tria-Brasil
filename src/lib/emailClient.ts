import { supabase } from './supabase';

export const OFFICIAL_SENDER_DISPLAY = 'contato@trisalbrasil.com';

export interface OfficialEmailStatus {
  ok: boolean;
  configured: boolean;
  fromEmail: string;
  fromAddress: string;
  replyTo: string;
  error?: string;
}

export interface SendOfficialEmailResult {
  ok: boolean;
  id?: string | null;
  fromAddress?: string;
  configured?: boolean;
  error?: string;
}

async function getFounderBearerToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function checkOfficialEmailStatus(): Promise<OfficialEmailStatus> {
  const token = await getFounderBearerToken();
  if (!token) {
    return {
      ok: false,
      configured: false,
      fromEmail: `Trisal Brasil <${OFFICIAL_SENDER_DISPLAY}>`,
      fromAddress: OFFICIAL_SENDER_DISPLAY,
      replyTo: OFFICIAL_SENDER_DISPLAY,
      error: 'Sessão de fundador não encontrada.',
    };
  }

  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: 'status' }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        configured: false,
        fromEmail: `Trisal Brasil <${OFFICIAL_SENDER_DISPLAY}>`,
        fromAddress: OFFICIAL_SENDER_DISPLAY,
        replyTo: OFFICIAL_SENDER_DISPLAY,
        error: 'O envio oficial funciona no site publicado (www.trisalbrasil.com).',
      };
    }

    const data = (await res.json()) as Partial<OfficialEmailStatus>;
    if (!res.ok) {
      return {
        ok: false,
        configured: false,
        fromEmail: `Trisal Brasil <${OFFICIAL_SENDER_DISPLAY}>`,
        fromAddress: OFFICIAL_SENDER_DISPLAY,
        replyTo: OFFICIAL_SENDER_DISPLAY,
        error: data.error || 'Não foi possível verificar o e-mail oficial.',
      };
    }

    return {
      ok: true,
      configured: Boolean(data.configured),
      fromEmail: data.fromEmail || `Trisal Brasil <${OFFICIAL_SENDER_DISPLAY}>`,
      fromAddress: data.fromAddress || OFFICIAL_SENDER_DISPLAY,
      replyTo: data.replyTo || OFFICIAL_SENDER_DISPLAY,
    };
  } catch {
    return {
      ok: false,
      configured: false,
      fromEmail: `Trisal Brasil <${OFFICIAL_SENDER_DISPLAY}>`,
      fromAddress: OFFICIAL_SENDER_DISPLAY,
      replyTo: OFFICIAL_SENDER_DISPLAY,
      error: 'Envio oficial disponível no domínio publicado (www.trisalbrasil.com).',
    };
  }
}

export async function sendOfficialVipEmail(params: {
  to: string;
  recipientName: string;
  vipNumber?: number | null;
  vipPhrase: string;
  vipExpiresAt: string;
}): Promise<SendOfficialEmailResult> {
  const token = await getFounderBearerToken();
  if (!token) {
    return { ok: false, error: 'Sessão de fundador não encontrada.' };
  }

  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'send',
        kind: 'vip_coronation',
        to: params.to,
        recipientName: params.recipientName,
        vipNumber: params.vipNumber ?? null,
        vipPhrase: params.vipPhrase,
        vipExpiresAt: params.vipExpiresAt,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as SendOfficialEmailResult;
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        configured: data.configured,
        error: data.error || 'Não foi possível enviar o e-mail oficial.',
      };
    }
    return data;
  } catch {
    return { ok: false, error: 'Erro de conexão ao enviar o e-mail oficial.' };
  }
}

export async function sendOfficialCustomEmail(params: {
  to: string;
  recipientName: string;
  subject: string;
  message: string;
}): Promise<SendOfficialEmailResult> {
  const token = await getFounderBearerToken();
  if (!token) {
    return { ok: false, error: 'Sessão de fundador não encontrada.' };
  }

  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'send',
        kind: 'custom',
        to: params.to,
        recipientName: params.recipientName,
        subject: params.subject,
        message: params.message,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as SendOfficialEmailResult;
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        configured: data.configured,
        error: data.error || 'Não foi possível enviar o e-mail oficial.',
      };
    }
    return data;
  } catch {
    return { ok: false, error: 'Erro de conexão ao enviar o e-mail oficial.' };
  }
}
