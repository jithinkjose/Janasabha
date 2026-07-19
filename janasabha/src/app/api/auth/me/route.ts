import { NextResponse } from 'next/server';
import { getCurrentMember } from '@/lib/auth';

export async function GET() {
  try {
    const member = await getCurrentMember();
    if (!member) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({ authenticated: true, member });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load session';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
