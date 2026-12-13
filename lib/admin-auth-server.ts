import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';

export const ADMIN_SESSION_COOKIE = 'spsu_admin_session';

const DEFAULT_ADMIN_EMAIL = 'registrar.admin@solcrest.edu.ph';
const DEFAULT_ADMIN_PASSWORD = 'SpsuAdmin2026';

const globalForAdmin = globalThis as unknown as {
  __spsuAdminSessionSecret?: string;
};

function getAdminSecret(): string {
  const envSecret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.STUDENT_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalForAdmin.__spsuAdminSessionSecret) {
    globalForAdmin.__spsuAdminSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForAdmin.__spsuAdminSessionSecret;
}

function timingSafeEqualsText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminCredentials(emailRaw: string, passwordRaw: string): {
  valid: boolean;
  email: string;
} {
  const email = emailRaw.trim().toLowerCase();
  const expectedEmail = (process.env.ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL).toLowerCase();
  const expectedPassword = process.env.ADMIN_PASSWORD?.trim() || DEFAULT_ADMIN_PASSWORD;

  const emailOk = timingSafeEqualsText(email, expectedEmail);
  const passwordOk = timingSafeEqualsText(passwordRaw, expectedPassword);

  return {
    valid: emailOk && passwordOk,
    email: expectedEmail,
  };
}

export function signAdminSessionToken(email: string, maxAgeSeconds = 12 * 60 * 60): string {
  const secret = getAdminSecret();
  const payload = Buffer.from(
    JSON.stringify({
      email,
      role: 'admin',
      iat: Date.now(),
      exp: Date.now() + maxAgeSeconds * 1000,
    }),
    'utf8',
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): { email: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const secret = getAdminSecret();
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const actualBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as { email?: unknown; role?: unknown; exp?: unknown };
    if (
      parsed.role !== 'admin' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function getAdminSessionFromRequest(request: Request): { email: string } | null {
  const token = parseCookieHeader(request.headers.get('cookie'), ADMIN_SESSION_COOKIE);
  return verifyAdminSessionToken(token);
}

export async function getAdminSessionFromCookies(): Promise<{ email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

export async function recordAdminAuditLog(input: {
  actorEmail: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;

  try {
    await admin.from('admin_audit_logs').insert({
      actor_email: input.actorEmail,
      action: input.action,
      target_type: input.targetType || '',
      target_id: input.targetId || '',
      metadata: input.metadata || {},
    });
  } catch {
    // Non-blocking audit logging
  }
}
