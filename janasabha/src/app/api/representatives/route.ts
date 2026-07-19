import { NextResponse } from 'next/server';
import { BODY_TYPES, INDIAN_STATES, REPRESENTATIVES } from '@/lib/representatives';

/** Public catalog for citizen state / body / member pickers. */
export async function GET() {
  return NextResponse.json({
    states: INDIAN_STATES,
    bodyTypes: BODY_TYPES,
    representatives: REPRESENTATIVES,
  });
}
