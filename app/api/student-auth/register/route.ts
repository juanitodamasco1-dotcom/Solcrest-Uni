import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, rateLimitErrorResponse } from '@/lib/rate-limit';
import {
  RegisterContactPayload,
  registerContactStudent,
} from '@/lib/student-auth-server';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`student-register:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitErrorResponse(limit.retryAfterSeconds);
  }

  try {
    const body = (await request.json()) as Partial<RegisterContactPayload>;
    const result = await registerContactStudent({
      firstName: String(body.firstName || ''),
      middleName: typeof body.middleName === 'string' ? body.middleName : '',
      lastName: String(body.lastName || ''),
      suffix: typeof body.suffix === 'string' ? body.suffix : '',
      fullName: typeof body.fullName === 'string' ? body.fullName : '',
      email: typeof body.email === 'string' ? body.email : '',
      phoneNumber: typeof body.phoneNumber === 'string' ? body.phoneNumber : '',
      password: String(body.password || ''),
      studentType: body.studentType === 'continuing' ? 'continuing' : 'freshman',
      campus: body.campus as RegisterContactPayload['campus'],
      collegeCode: body.collegeCode as RegisterContactPayload['collegeCode'],
      program: String(body.program || ''),
      yearLevel: body.yearLevel as RegisterContactPayload['yearLevel'],
    });

    return NextResponse.json(
      {
        ok: true,
        registeredContact: result.registeredContact,
      },
      { status: 201 },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to create student account.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
