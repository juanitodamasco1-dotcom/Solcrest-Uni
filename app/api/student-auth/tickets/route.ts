import { NextResponse } from 'next/server';
import {
  addContactStudentTicket,
  extractBearerToken,
  verifySessionToken,
} from '@/lib/student-auth-server';

export async function POST(request: Request) {
  const token = extractBearerToken(request);
  const uid = token ? verifySessionToken(token) : null;
  if (!uid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      subject?: unknown;
      category?: unknown;
      message?: unknown;
    };
    const ticket = await addContactStudentTicket(
      uid,
      typeof body.subject === 'string' ? body.subject : '',
      typeof body.category === 'string' ? body.category : 'Registrar Inquiry',
      typeof body.message === 'string' ? body.message : '',
    );
    if (!ticket) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to submit registrar inquiry.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
