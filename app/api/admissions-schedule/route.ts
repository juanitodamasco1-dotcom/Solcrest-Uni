import { NextResponse } from 'next/server';
import {
  getAdminSessionFromRequest,
  recordAdminAuditLog,
} from '@/lib/admin-auth-server';
import {
  bookApplicantScheduleSlot,
  loadAdmissionsSchedule,
  saveAdmissionsSchedule,
} from '@/lib/admissions-schedule-server';
import { AdmissionsScheduleState } from '@/lib/portal-types';
import { checkRateLimit, getClientIp, rateLimitErrorResponse } from '@/lib/rate-limit';

export async function GET(request: Request) {
  try {
    const adminSession = getAdminSessionFromRequest(request);
    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get('q') || undefined;

    const schedule = await loadAdmissionsSchedule({
      includeDrafts: Boolean(adminSession),
      searchQuery,
    });
    return NextResponse.json(schedule, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load admissions schedule.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const adminSession = getAdminSessionFromRequest(request);
  if (!adminSession) {
    return NextResponse.json(
      { error: 'Admin authentication required to update admissions schedules.' },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as Partial<AdmissionsScheduleState>;
    const saved = await saveAdmissionsSchedule(body);
    await recordAdminAuditLog({
      actorEmail: adminSession.email,
      action: 'admissions_schedule_updated',
      targetType: 'admissions_schedule',
      metadata: {
        slotsCount: saved.slots.length,
        applicantsCount: saved.applicants.length,
        bannerPublished: saved.banner.published,
      },
    });
    return NextResponse.json(saved, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save admissions schedule.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`slot-book:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return rateLimitErrorResponse(limit.retryAfterSeconds);
  }

  try {
    const body = (await request.json()) as { applicantId?: string; slotId?: string };
    if (!body.applicantId || !body.slotId) {
      return NextResponse.json(
        { error: 'Both applicantId and slotId are required.' },
        { status: 400 },
      );
    }
    const updated = await bookApplicantScheduleSlot({
      applicantId: body.applicantId,
      slotId: body.slotId,
    });
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to assign schedule slot.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
