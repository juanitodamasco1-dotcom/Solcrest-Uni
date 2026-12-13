import { NextResponse } from 'next/server';
import { verifyFirebaseIdToken } from '@/lib/firebase-token-verify';
import { syncOAuthStudentAccount, SyncOAuthStudentInput } from '@/lib/student-auth-server';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      idToken?: unknown;
      profileInput?: SyncOAuthStudentInput['profileInput'];
    };

    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
    if (!idToken) {
      return NextResponse.json({ error: 'Missing Firebase ID token.' }, { status: 400 });
    }

    const verified = await verifyFirebaseIdToken(idToken);
    const synced = await syncOAuthStudentAccount({
      uid: verified.uid,
      email: verified.email,
      photoURL: verified.picture ?? null,
      profileInput: body.profileInput,
    });

    if (!synced) {
      return NextResponse.json({ synced: false, profile: null }, { status: 200 });
    }

    return NextResponse.json({ synced: true, ...synced }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to verify Google session.';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
