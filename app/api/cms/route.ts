import { NextResponse } from 'next/server';
import {
  getAdminSessionFromRequest,
  recordAdminAuditLog,
} from '@/lib/admin-auth-server';
import { DEFAULT_LANDING_CMS } from '@/lib/portal-data';
import { LandingCmsConfig } from '@/lib/portal-types';
import { createAdminClient, createPublicServerClient } from '@/lib/supabase/admin';

export async function GET() {
  const supabase = createAdminClient() ?? createPublicServerClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('portal_cms_settings')
        .select('config')
        .eq('id', 'landing')
        .maybeSingle();

      if (!error && data?.config && typeof data.config === 'object') {
        return NextResponse.json(
          { ...DEFAULT_LANDING_CMS, ...(data.config as Partial<LandingCmsConfig>) },
          { status: 200 },
        );
      }
    } catch {
      // Fall back to default CMS config if table is not yet created
    }
  }

  return NextResponse.json(DEFAULT_LANDING_CMS, { status: 200 });
}

export async function PUT(request: Request) {
  const adminSession = getAdminSessionFromRequest(request);
  if (!adminSession) {
    return NextResponse.json(
      { error: 'Admin authentication required to publish CMS changes.' },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as Partial<LandingCmsConfig>;
    const merged: LandingCmsConfig = { ...DEFAULT_LANDING_CMS, ...body };

    const admin = createAdminClient();
    if (admin) {
      const { error } = await admin.from('portal_cms_settings').upsert(
        {
          id: 'landing',
          config: merged,
        },
        { onConflict: 'id' },
      );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    await recordAdminAuditLog({
      actorEmail: adminSession.email,
      action: 'cms_published',
      targetType: 'portal_cms_settings',
      targetId: 'landing',
    });

    return NextResponse.json(merged, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save CMS settings.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
