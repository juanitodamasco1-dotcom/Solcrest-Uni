import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  getAdminSessionFromRequest,
  recordAdminAuditLog,
} from '@/lib/admin-auth-server';

export async function POST(request: Request) {
  const session = getAdminSessionFromRequest(request);
  if (session) {
    await recordAdminAuditLog({
      actorEmail: session.email,
      action: 'admin_logout',
      targetType: 'session',
    });
  }

  const response = NextResponse.json({ authenticated: false }, { status: 200 });
  response.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
