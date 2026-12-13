import { NextResponse } from 'next/server';
import { getAdminSessionFromRequest } from '@/lib/admin-auth-server';

export async function GET(request: Request) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, email: 'registrar.admin@solcrest.edu.ph' },
      { status: 200 },
    );
  }

  return NextResponse.json(
    { authenticated: true, email: session.email },
    { status: 200 },
  );
}
