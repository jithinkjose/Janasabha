import { cookies } from 'next/headers';
import { randomBytes, randomInt } from 'crypto';
import { getDb } from '@/lib/db';
import { normalizeWhatsAppPhone, sendWhatsAppMessage } from '@/lib/whatsapp';

export const SESSION_COOKIE = 'janasabha_member_session';
const SESSION_DAYS = 7;
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

export type Member = {
  id: number;
  name: string;
  phone_number: string;
};

export function isMockOtp(): boolean {
  const value = process.env.MOCK_OTP;
  if (value === undefined || value === '') return true;
  return !['false', '0', 'no', 'off'].includes(value.toLowerCase());
}

export function getDemoMemberPhone(): string {
  return normalizeWhatsAppPhone(process.env.DEMO_MEMBER_PHONE || '9999999999') ?? '+919999999999';
}

export function findMemberByPhone(phone: string): Member | undefined {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) return undefined;
  const db = getDb();
  return db
    .prepare('SELECT id, name, phone_number FROM members WHERE phone_number = ?')
    .get(normalized) as Member | undefined;
}

export async function createAndSendOtp(phone: string): Promise<{
  ok: boolean;
  error?: string;
  /** Returned only in mock mode so the UI can show the code for testing */
  mockOtp?: string;
}> {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) {
    return { ok: false, error: 'Enter a valid mobile number' };
  }

  const member = findMemberByPhone(normalized);
  if (!member) {
    return { ok: false, error: 'This number is not registered as a member' };
  }

  const code = isMockOtp() ? '123456' : String(randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  const db = getDb();
  db.prepare('DELETE FROM member_otps WHERE phone_number = ?').run(normalized);
  db.prepare(
    'INSERT INTO member_otps (phone_number, code, expires_at) VALUES (?, ?, ?)'
  ).run(normalized, code, expiresAt);

  const body =
    `JanaSabha: Your member login OTP is ${code}. ` +
    `It is valid for 10 minutes. Do not share this code.`;

  const wa = await sendWhatsAppMessage(normalized, body);
  if (!wa.ok && !isMockOtp()) {
    return { ok: false, error: wa.error ?? 'Failed to send OTP' };
  }

  if (isMockOtp()) {
    console.log(`[MOCK OTP] member ${normalized} → ${code}`);
  }

  return {
    ok: true,
    mockOtp: isMockOtp() ? code : undefined,
  };
}

export function verifyOtp(phone: string, otp: string): { ok: boolean; error?: string; member?: Member } {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) {
    return { ok: false, error: 'Enter a valid mobile number' };
  }

  const code = String(otp || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: 'Enter the 6-digit OTP' };
  }

  const member = findMemberByPhone(normalized);
  if (!member) {
    return { ok: false, error: 'This number is not registered as a member' };
  }

  const db = getDb();
  const row = db
    .prepare(
      'SELECT code, expires_at FROM member_otps WHERE phone_number = ? ORDER BY id DESC LIMIT 1'
    )
    .get(normalized) as { code: string; expires_at: string } | undefined;

  if (!row) {
    return { ok: false, error: 'No OTP found. Please request a new one.' };
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: 'OTP expired. Please request a new one.' };
  }

  if (row.code !== code) {
    return { ok: false, error: 'Incorrect OTP. Try again.' };
  }

  db.prepare('DELETE FROM member_otps WHERE phone_number = ?').run(normalized);
  return { ok: true, member };
}

export function createSession(memberId: number): string {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const db = getDb();
  db.prepare(
    'INSERT INTO member_sessions (token, member_id, expires_at) VALUES (?, ?, ?)'
  ).run(token, memberId, expiresAt);
  return token;
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    getDb().prepare('DELETE FROM member_sessions WHERE token = ?').run(token);
  }
  cookieStore.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getCurrentMember(): Promise<Member | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const row = db
    .prepare(
      `SELECT m.id, m.name, m.phone_number, s.expires_at
       FROM member_sessions s
       JOIN members m ON m.id = s.member_id
       WHERE s.token = ?`
    )
    .get(token) as
    | { id: number; name: string; phone_number: string; expires_at: string }
    | undefined;

  if (!row) return null;

  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM member_sessions WHERE token = ?').run(token);
    return null;
  }

  return { id: row.id, name: row.name, phone_number: row.phone_number };
}

export async function requireMember(): Promise<
  { member: Member; error?: undefined } | { member?: undefined; error: Response }
> {
  const member = await getCurrentMember();
  if (!member) {
    return {
      error: Response.json({ error: 'Unauthorized. Please log in.' }, { status: 401 }),
    };
  }
  return { member };
}
