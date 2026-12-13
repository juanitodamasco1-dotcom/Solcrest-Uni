import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  recordAdminAuditLog,
  signAdminSessionToken,
  verifyAdminCredentials,
} from '@/lib/admin-auth-server';
import { checkRateLimit, getClientIp, rateLimitErrorResponse } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitErrorResponse(limit.retryAfterSeconds);
  }

  try {
    const body = (await request.json()) as {
      email?: unknown;
      password?: unknown;
      keepSignedIn?: unknown;
    };
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const keepSignedIn = Boolean(body.keepSignedIn);

    const check = verifyAdminCredentials(email, password);
    if (!check.valid) {
      return NextResponse.json(
        { error: 'Invalid institutional email or staff password.' },
        { status: 401 },
      );
    }

    const maxAge = keepSignedIn ? 7 * 24 * 60 * 60 : 12 * 60 * 60;
    const token = signAdminSessionToken(check.email, maxAge);

    await recordAdminAuditLog({
      actorEmail: check.email,
      action: 'admin_login',
      targetType: 'session',
      metadata: { ip, keepSignedIn },
    });

    const response = NextResponse.json(
      { authenticated: true, email: check.email },
      { status: 200 },
    );
    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: 'Unable to sign in to admin portal.' },
      { status: 400 },
    );
  }
}
