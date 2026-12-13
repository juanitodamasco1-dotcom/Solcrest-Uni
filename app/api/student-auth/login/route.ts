import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitErrorResponse } from '@/lib/rate-limit';
import { loginContactStudent } from '@/lib/student-auth-server';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`student-login:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitErrorResponse(limit.retryAfterSeconds);
  }

  try {
    const body = (await request.json()) as {
      contact?: unknown;
      password?: unknown;
    };
    const contact = typeof body.contact === 'string' ? body.contact : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const session = await loginContactStudent(contact, password);
    return NextResponse.json(session, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Invalid contact information or password.';
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
