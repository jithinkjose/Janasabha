import { NextRequest, NextResponse } from 'next/server';
import { createSession, setSessionCookie, verifyOtp } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { phone, otp } = await req.json();
    const result = verifyOtp(phone, otp);

    if (!result.ok || !result.member) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const token = createSession(result.member.id);
    await setSessionCookie(token);

    return NextResponse.json({
      success: true,
      member: {
        id: result.member.id,
        name: result.member.name,
        phone_number: result.member.phone_number,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to verify OTP';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
