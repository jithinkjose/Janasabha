/**
 * WhatsApp status notifications for citizens.
 * Mock by default (MOCK_WHATSAPP=true / unset) — logs instead of calling a provider.
 * Set MOCK_WHATSAPP=false and configure Twilio to send real WhatsApp messages.
 */

export function isMockWhatsApp(): boolean {
  const value = process.env.MOCK_WHATSAPP;
  if (value === undefined || value === '') return true;
  return !['false', '0', 'no', 'off'].includes(value.toLowerCase());
}

/** Normalize Indian / international numbers to E.164 (+91…). Returns null if invalid. */
export function normalizeWhatsAppPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return null;
}

function statusMessage(
  kind: 'submitted' | 'status',
  opts: {
    citizenName: string;
    petitionId: number;
    status?: string;
    category?: string;
    comment?: string;
  }
): string {
  const name = opts.citizenName || 'Citizen';
  if (kind === 'submitted') {
    return (
      `JanaSabha: Namaskaram ${name}. ` +
      `Your petition #${opts.petitionId}` +
      (opts.category ? ` (${opts.category})` : '') +
      ` has been received by your Ward Councillor. We will update you here when the status changes.`
    );
  }

  let message =
    `JanaSabha: Namaskaram ${name}. ` +
    `Update on petition #${opts.petitionId}: status is now "${opts.status}".`;

  const comment = opts.comment?.trim();
  if (comment) {
    message += ` Message from your representative: ${comment}`;
  }

  message += ` Thank you for using JanaSabha.`;
  return message;
}

export type WhatsAppSendResult = {
  ok: boolean;
  mock: boolean;
  to: string | null;
  body: string;
  error?: string;
};

async function sendViaTwilio(toE164: string, body: string): Promise<WhatsAppSendResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM; // e.g. whatsapp:+14155238886

  if (!accountSid || !authToken || !from) {
    return {
      ok: false,
      mock: false,
      to: toE164,
      body,
      error: 'Twilio WhatsApp is not configured (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM)',
    };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const params = new URLSearchParams({
    From: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`,
    To: `whatsapp:${toE164}`,
    Body: body,
  });

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    return { ok: false, mock: false, to: toE164, body, error: text };
  }

  return { ok: true, mock: false, to: toE164, body };
}

async function sendWhatsApp(phone: string | null | undefined, body: string): Promise<WhatsAppSendResult> {
  const to = normalizeWhatsAppPhone(phone);
  if (!to) {
    return { ok: false, mock: isMockWhatsApp(), to: null, body, error: 'No valid WhatsApp phone number' };
  }

  if (isMockWhatsApp()) {
    console.log(`[MOCK WhatsApp] → ${to}\n${body}`);
    return { ok: true, mock: true, to, body };
  }

  try {
    return await sendViaTwilio(to, body);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'WhatsApp send failed';
    console.error('WhatsApp error:', message);
    return { ok: false, mock: false, to, body, error: message };
  }
}

/** Send an arbitrary WhatsApp text (used for OTP and other notifications). */
export async function sendWhatsAppMessage(
  phone: string | null | undefined,
  body: string
): Promise<WhatsAppSendResult> {
  return sendWhatsApp(phone, body);
}

export async function notifyPetitionSubmitted(opts: {
  phone: string | null | undefined;
  citizenName: string;
  petitionId: number;
  category?: string;
}): Promise<WhatsAppSendResult> {
  return sendWhatsApp(
    opts.phone,
    statusMessage('submitted', {
      citizenName: opts.citizenName,
      petitionId: opts.petitionId,
      category: opts.category,
    })
  );
}

export async function notifyPetitionStatusChange(opts: {
  phone: string | null | undefined;
  citizenName: string;
  petitionId: number;
  status: string;
  comment?: string;
}): Promise<WhatsAppSendResult> {
  return sendWhatsApp(
    opts.phone,
    statusMessage('status', {
      citizenName: opts.citizenName,
      petitionId: opts.petitionId,
      status: opts.status,
      comment: opts.comment,
    })
  );
}
