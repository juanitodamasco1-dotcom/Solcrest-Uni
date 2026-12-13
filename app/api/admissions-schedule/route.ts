import { NextResponse } from 'next/server';
import {
  bookApplicantScheduleSlot,
  loadAdmissionsSchedule,
  saveAdmissionsSchedule,
} from '@/lib/admissions-schedule-server';
import { AdmissionsScheduleState } from '@/lib/portal-types';

export async function GET() {
  try {
    const schedule = await loadAdmissionsSchedule();
    return NextResponse.json(schedule, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load admissions schedule.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<AdmissionsScheduleState>;
    const saved = await saveAdmissionsSchedule(body);
    return NextResponse.json(saved, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save admissions schedule.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: Request) {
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
