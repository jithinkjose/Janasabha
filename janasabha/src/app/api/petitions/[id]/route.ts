import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { notifyPetitionStatusChange } from '@/lib/whatsapp';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireMember();
    if (auth.error) return auth.error;

    const { id } = await params;
    const { status, comment } = await req.json();

    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 });
    }

    const memberComment =
      typeof comment === 'string' && comment.trim() ? comment.trim() : null;

    const db = getDb();
    const petition = db
      .prepare(
        'SELECT id, citizen_name, phone_number, status, member_comment FROM petitions WHERE id = ?'
      )
      .get(id) as
      | {
          id: number;
          citizen_name: string;
          phone_number: string | null;
          status: string;
          member_comment: string | null;
        }
      | undefined;

    if (!petition) {
      return NextResponse.json({ error: 'Petition not found' }, { status: 404 });
    }

    const statusChanged = petition.status !== status;
    const commentProvided = memberComment !== null;

    if (!statusChanged && !commentProvided) {
      return NextResponse.json({ success: true, whatsapp: null, unchanged: true });
    }

    const storedComment = commentProvided ? memberComment : petition.member_comment;

    db.prepare('UPDATE petitions SET status = ?, member_comment = ? WHERE id = ?').run(
      status,
      storedComment,
      id
    );

    const whatsapp = await notifyPetitionStatusChange({
      phone: petition.phone_number,
      citizenName: petition.citizen_name,
      petitionId: petition.id,
      status,
      comment: memberComment ?? undefined,
    });

    return NextResponse.json({
      success: true,
      whatsapp,
      member_comment: storedComment,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update petition';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
