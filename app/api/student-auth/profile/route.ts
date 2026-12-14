import { NextResponse } from 'next/server';
import {
  UpdateStudentProfilePayload,
  extractBearerToken,
  updateContactStudentProfile,
  verifySessionToken,
} from '@/lib/student-auth-server';

export async function PATCH(request: Request) {
  const token = extractBearerToken(request);
  const uid = token ? verifySessionToken(token) : null;
  if (!uid) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as UpdateStudentProfilePayload;
    const updated = await updateContactStudentProfile(uid, body);
    if (!updated) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }
    return NextResponse.json({ profile: updated }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to update student profile.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
