import { NextRequest, NextResponse } from 'next/server';
import { createAndSendOtp } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { phone } = await req.json();
    const result = await createAndSendOtp(phone);

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'OTP sent to your WhatsApp',
      mockOtp: result.mockOtp,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send OTP';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
