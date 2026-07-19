import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { normalizeWhatsAppPhone, notifyPetitionSubmitted } from '@/lib/whatsapp';

export async function GET() {
  try {
    const auth = await requireMember();
    if (auth.error) return auth.error;

    const db = getDb();
    const petitions = db.prepare('SELECT * FROM petitions ORDER BY created_at DESC').all();
    return NextResponse.json({ petitions });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch petitions';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const {
      citizen_name,
      phone_number,
      transcript,
      draft_text,
      final_text,
      category,
      member_name,
      state,
      body_type,
    } = await req.json();

    if (!draft_text) {
      return NextResponse.json({ error: 'Missing petition text' }, { status: 400 });
    }

    if (!member_name || !state || !body_type) {
      return NextResponse.json(
        { error: 'Please choose state, local body type, and member' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizeWhatsAppPhone(phone_number);
    if (phone_number && String(phone_number).trim() && !normalizedPhone) {
      return NextResponse.json(
        { error: 'Enter a valid WhatsApp mobile number (10-digit Indian number or +91…)' },
        { status: 400 }
      );
    }

    const name = citizen_name || 'Anonymous';
    const sourceText = transcript || draft_text;
    const db = getDb();
    const result = db
      .prepare(
        `INSERT INTO petitions (
           citizen_name, phone_number, transcript, draft_text, final_text,
           category, state, body_type, member_name
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        name,
        normalizedPhone,
        sourceText,
        draft_text,
        final_text || draft_text,
        category || 'General',
        state,
        body_type,
        member_name
      );

    const petitionId = Number(result.lastInsertRowid);

    const whatsapp = await notifyPetitionSubmitted({
      phone: normalizedPhone,
      citizenName: name,
      petitionId,
      category: category || 'General',
    });

    return NextResponse.json({ id: petitionId, whatsapp }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save petition';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
