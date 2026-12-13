import { NextResponse } from 'next/server';
import {
  getAdminSessionFromRequest,
  recordAdminAuditLog,
} from '@/lib/admin-auth-server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const adminSession = getAdminSessionFromRequest(request);
  if (!adminSession) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ tickets: [] }, { status: 200 });
  }

  const { data, error } = await admin
    .from('registrar_tickets')
    .select(
      'id, student_uid, subject, category, message, status, display_time, created_at, student_accounts(full_name, email, student_id_number)',
    )
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tickets: data || [] }, { status: 200 });
}

export async function PATCH(request: Request) {
  const adminSession = getAdminSessionFromRequest(request);
  if (!adminSession) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { id?: string; status?: string };
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const status = body.status === 'resolved' ? 'resolved' : 'open';
    if (!id) {
      return NextResponse.json({ error: 'Ticket ID is required.' }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json(
        { error: 'SUPABASE_SECRET_KEY is required to update tickets in Supabase.' },
        { status: 503 },
      );
    }

    const { data, error } = await admin
      .from('registrar_tickets')
      .update({ status })
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Ticket not found.' }, { status: 404 });
    }

    await recordAdminAuditLog({
      actorEmail: adminSession.email,
      action: 'registrar_ticket_status_updated',
      targetType: 'registrar_tickets',
      targetId: id,
      metadata: { status },
    });

    return NextResponse.json({ ticket: data }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update ticket.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
