import { NextResponse } from 'next/server';
import {
  StoredEnrollmentRecord,
  extractBearerToken,
  getStudentSessionData,
  saveContactStudentEnrollment,
  verifySessionToken,
} from '@/lib/student-auth-server';

export async function GET(request: Request) {
  const token = extractBearerToken(request);
  const uid = token ? verifySessionToken(token) : null;
  if (!uid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const data = await getStudentSessionData(uid);
  if (!data) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  }

  return NextResponse.json(data, { status: 200 });
}

export async function PATCH(request: Request) {
  const token = extractBearerToken(request);
  const uid = token ? verifySessionToken(token) : null;
  if (!uid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<StoredEnrollmentRecord>;
    const updated = await saveContactStudentEnrollment(uid, body);
    if (!updated) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }
    return NextResponse.json({ enrollment: updated }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to save enrollment progress.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
