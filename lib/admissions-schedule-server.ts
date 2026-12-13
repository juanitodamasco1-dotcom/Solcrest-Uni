import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_ADMISSIONS_SCHEDULE, composeFullName } from '@/lib/portal-data';
import {
  AdmissionsScheduleSlot,
  AdmissionsScheduleState,
  EligibilityBannerConfig,
  EligibleApplicantRecord,
  SunnCampusName,
  SunnCollegeCode,
} from '@/lib/portal-types';
import { createAdminClient, createPublicServerClient } from '@/lib/supabase/admin';

const ALLOWED_CAMPUSES = new Set<SunnCampusName>([
  'Solcrest Main Campus',
  'Bayshore Campus',
  'Highland Campus',
  'Eastview Campus',
]);

const ALLOWED_COLLEGES = new Set<SunnCollegeCode>([
  'CICTE',
  'CAAS',
  'CBM',
  'COED',
  'CHAS',
  'CCJE',
  'CFNS',
  'CALSS',
  'GSO',
]);

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DATA_DIR = path.join(process.cwd(), '.data');
const SCHEDULE_FILE = path.join(DATA_DIR, 'admissions-schedule.json');

const globalForSchedule = globalThis as unknown as {
  __spsuAdmissionsSchedule?: AdmissionsScheduleState;
};

function cloneDefaults(): AdmissionsScheduleState {
  return JSON.parse(JSON.stringify(DEFAULT_ADMISSIONS_SCHEDULE)) as AdmissionsScheduleState;
}

function loadLocalSchedule(): AdmissionsScheduleState {
  if (globalForSchedule.__spsuAdmissionsSchedule) {
    return globalForSchedule.__spsuAdmissionsSchedule;
  }
  try {
    if (fs.existsSync(SCHEDULE_FILE)) {
      const raw = fs.readFileSync(SCHEDULE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AdmissionsScheduleState>;
      if (parsed && parsed.banner && Array.isArray(parsed.slots) && Array.isArray(parsed.applicants)) {
        globalForSchedule.__spsuAdmissionsSchedule = {
          banner: parsed.banner,
          slots: parsed.slots,
          applicants: parsed.applicants,
        };
        return globalForSchedule.__spsuAdmissionsSchedule;
      }
    }
  } catch {
    // Fall back to institutional defaults
  }
  const initial = cloneDefaults();
  globalForSchedule.__spsuAdmissionsSchedule = initial;
  return initial;
}

function persistLocalSchedule(next: AdmissionsScheduleState): void {
  globalForSchedule.__spsuAdmissionsSchedule = next;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    const tmpFile = `${SCHEDULE_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpFile, SCHEDULE_FILE);
  } catch {
    // Continue operating from in-memory store if filesystem is read-only
  }
}

function sanitizeBanner(raw: Partial<EligibilityBannerConfig> | undefined): EligibilityBannerConfig {
  const def = DEFAULT_ADMISSIONS_SCHEDULE.banner;
  const highlight =
    raw?.highlightCategory === 'exam' || raw?.highlightCategory === 'interview'
      ? raw.highlightCategory
      : 'all';
  return {
    published: typeof raw?.published === 'boolean' ? raw.published : def.published,
    headline:
      typeof raw?.headline === 'string' && raw.headline.trim().length >= 3
        ? raw.headline.trim().slice(0, 180)
        : def.headline,
    summary:
      typeof raw?.summary === 'string' && raw.summary.trim().length >= 3
        ? raw.summary.trim().slice(0, 320)
        : def.summary,
    publishedAt:
      typeof raw?.publishedAt === 'string' && raw.publishedAt.trim()
        ? raw.publishedAt.trim().slice(0, 60)
        : new Date().toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          }),
    highlightCategory: highlight,
  };
}

function sanitizeSlots(rawSlots: unknown): AdmissionsScheduleSlot[] {
  if (!Array.isArray(rawSlots)) {
    throw new Error('Schedule slots must be an array.');
  }
  const cleaned: AdmissionsScheduleSlot[] = [];
  for (const item of rawSlots.slice(0, 80)) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Partial<AdmissionsScheduleSlot>;
    const date = typeof s.date === 'string' ? s.date.trim() : '';
    if (!ISO_DATE_REGEX.test(date)) continue;
    const type = s.type === 'interview' ? 'interview' : 'exam';
    const campus: SunnCampusName =
      s.campus && ALLOWED_CAMPUSES.has(s.campus) ? s.campus : 'Solcrest Main Campus';
    const collegeCode: SunnCollegeCode | 'ALL' =
      s.collegeCode === 'ALL'
        ? 'ALL'
        : s.collegeCode && ALLOWED_COLLEGES.has(s.collegeCode)
          ? s.collegeCode
          : 'ALL';
    const id =
      typeof s.id === 'string' && s.id.trim()
        ? s.id.trim().slice(0, 64)
        : `slot-${type}-${crypto.randomBytes(4).toString('hex')}`;
    const timeSlot =
      typeof s.timeSlot === 'string' && s.timeSlot.trim()
        ? s.timeSlot.trim().slice(0, 60)
        : '8:00 AM – 11:00 AM';
    const venue =
      typeof s.venue === 'string' && s.venue.trim()
        ? s.venue.trim().slice(0, 120)
        : 'Solcrest Main Testing Hall';
    const capacity =
      typeof s.capacity === 'number' && Number.isFinite(s.capacity)
        ? Math.max(1, Math.min(500, Math.round(s.capacity)))
        : 30;
    const notes = typeof s.notes === 'string' ? s.notes.trim().slice(0, 240) : '';

    cleaned.push({
      id,
      type,
      date,
      timeSlot,
      campus,
      venue,
      collegeCode,
      capacity,
      notes,
    });
  }
  return cleaned;
}

function sanitizeApplicants(
  rawApplicants: unknown,
  validSlotIds: Set<string>,
): EligibleApplicantRecord[] {
  if (!Array.isArray(rawApplicants)) {
    throw new Error('Applicants must be an array.');
  }
  const cleaned: EligibleApplicantRecord[] = [];
  for (const item of rawApplicants.slice(0, 2000)) {
    if (!item || typeof item !== 'object') continue;
    const a = item as Partial<EligibleApplicantRecord>;
    const firstName = typeof a.firstName === 'string' ? a.firstName.trim().slice(0, 50) : '';
    const middleName = typeof a.middleName === 'string' ? a.middleName.trim().slice(0, 50) : '';
    const lastName = typeof a.lastName === 'string' ? a.lastName.trim().slice(0, 50) : '';
    const suffix = typeof a.suffix === 'string' ? a.suffix.trim().slice(0, 16) : '';
    if (!firstName || !lastName) continue;

    const fullName = composeFullName({ firstName, middleName, lastName, suffix }).slice(0, 100);
    const campus: SunnCampusName =
      a.campus && ALLOWED_CAMPUSES.has(a.campus) ? a.campus : 'Solcrest Main Campus';
    const collegeCode: SunnCollegeCode =
      a.collegeCode && ALLOWED_COLLEGES.has(a.collegeCode) ? a.collegeCode : 'CICTE';
    const eligibility =
      a.eligibility === 'exam' || a.eligibility === 'interview' || a.eligibility === 'both'
        ? a.eligibility
        : 'both';
    const assignedExamSlotId =
      typeof a.assignedExamSlotId === 'string' && validSlotIds.has(a.assignedExamSlotId)
        ? a.assignedExamSlotId
        : null;
    const assignedInterviewSlotId =
      typeof a.assignedInterviewSlotId === 'string' && validSlotIds.has(a.assignedInterviewSlotId)
        ? a.assignedInterviewSlotId
        : null;

    cleaned.push({
      id:
        typeof a.id === 'string' && a.id.trim()
          ? a.id.trim().slice(0, 64)
          : `app-${crypto.randomBytes(4).toString('hex')}`,
      firstName,
      middleName,
      lastName,
      suffix,
      fullName,
      referenceNo:
        typeof a.referenceNo === 'string' && a.referenceNo.trim()
          ? a.referenceNo.trim().slice(0, 40)
          : `SPSU-2026-${crypto.randomInt(10000, 99999)}`,
      campus,
      collegeCode,
      program:
        typeof a.program === 'string' && a.program.trim()
          ? a.program.trim().slice(0, 120)
          : 'BS in Information Systems',
      eligibility,
      assignedExamSlotId,
      assignedInterviewSlotId,
      status: a.status === 'draft' ? 'draft' : 'published',
      remarks: typeof a.remarks === 'string' ? a.remarks.trim().slice(0, 220) : '',
      updatedAt:
        typeof a.updatedAt === 'string' && a.updatedAt.trim()
          ? a.updatedAt.trim().slice(0, 40)
          : new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
    });
  }
  return cleaned;
}

async function persistSupabaseSchedule(next: AdmissionsScheduleState): Promise<boolean> {
  const admin = createAdminClient();
  if (!admin) return false;

  const { error: bannerErr } = await admin.from('admissions_banners').upsert(
    {
      id: 'default',
      published: next.banner.published,
      headline: next.banner.headline,
      summary: next.banner.summary,
      published_at_label: next.banner.publishedAt,
      highlight_category: next.banner.highlightCategory,
    },
    { onConflict: 'id' },
  );
  if (bannerErr) {
    throw new Error(`Failed to save admissions banner: ${bannerErr.message}`);
  }

  const slotRows = next.slots.map((s) => ({
    id: s.id,
    slot_type: s.type,
    slot_date: s.date,
    time_slot: s.timeSlot,
    campus: s.campus,
    venue: s.venue,
    college_code: s.collegeCode,
    capacity: s.capacity,
    notes: s.notes,
  }));

  if (slotRows.length > 0) {
    const { error: slotsErr } = await admin
      .from('admissions_slots')
      .upsert(slotRows, { onConflict: 'id' });
    if (slotsErr) {
      throw new Error(`Failed to save admissions slots: ${slotsErr.message}`);
    }
  }

  const { data: existingSlots } = await admin.from('admissions_slots').select('id');
  const keepSlotIds = new Set(slotRows.map((s) => s.id));
  const staleSlotIds = (existingSlots || [])
    .map((r) => String(r.id))
    .filter((id) => !keepSlotIds.has(id));
  if (staleSlotIds.length > 0) {
    await admin.from('admissions_slots').delete().in('id', staleSlotIds);
  }

  const applicantRows = next.applicants.map((a) => ({
    id: a.id,
    first_name: a.firstName,
    middle_name: a.middleName,
    last_name: a.lastName,
    suffix: a.suffix,
    full_name: a.fullName,
    reference_no: a.referenceNo,
    campus: a.campus,
    college_code: a.collegeCode,
    program: a.program,
    eligibility: a.eligibility,
    assigned_exam_slot_id: a.assignedExamSlotId,
    assigned_interview_slot_id: a.assignedInterviewSlotId,
    status: a.status,
    remarks: a.remarks,
    updated_label: a.updatedAt,
  }));

  if (applicantRows.length > 0) {
    const { error: appErr } = await admin
      .from('admissions_applicants')
      .upsert(applicantRows, { onConflict: 'id' });
    if (appErr) {
      throw new Error(`Failed to save admissions applicants: ${appErr.message}`);
    }
  }

  const { data: existingApplicants } = await admin.from('admissions_applicants').select('id');
  const keepAppIds = new Set(applicantRows.map((a) => a.id));
  const staleAppIds = (existingApplicants || [])
    .map((r) => String(r.id))
    .filter((id) => !keepAppIds.has(id));
  if (staleAppIds.length > 0) {
    await admin.from('admissions_applicants').delete().in('id', staleAppIds);
  }

  return true;
}

export interface LoadAdmissionsScheduleOptions {
  includeDrafts?: boolean;
  searchQuery?: string;
}

export async function loadAdmissionsSchedule(
  options: LoadAdmissionsScheduleOptions = {},
): Promise<AdmissionsScheduleState> {
  const includeDrafts = options.includeDrafts ?? true;
  const searchQuery = options.searchQuery?.trim().toLowerCase() || '';

  const applyVisibilityAndSearch = (state: AdmissionsScheduleState): AdmissionsScheduleState => {
    let applicants = includeDrafts
      ? state.applicants
      : state.applicants.filter((a) => a.status === 'published');

    if (searchQuery) {
      applicants = applicants.filter(
        (a) =>
          a.fullName.toLowerCase().includes(searchQuery) ||
          a.referenceNo.toLowerCase().includes(searchQuery) ||
          a.program.toLowerCase().includes(searchQuery),
      );
    }

    return {
      banner: state.banner,
      slots: state.slots,
      applicants,
    };
  };

  const supabase = createAdminClient() ?? createPublicServerClient();
  if (supabase) {
    try {
      let applicantsQuery = supabase
        .from('admissions_applicants')
        .select('*')
        .order('full_name', { ascending: true });

      if (!includeDrafts) {
        applicantsQuery = applicantsQuery.eq('status', 'published');
      }

      const [bannerRes, slotsRes, applicantsRes] = await Promise.all([
        supabase.from('admissions_banners').select('*').eq('id', 'default').maybeSingle(),
        supabase.from('admissions_slots').select('*').order('slot_date', { ascending: true }),
        applicantsQuery,
      ]);

      if (!bannerRes.error && !slotsRes.error && !applicantsRes.error) {
        const hasAnyData =
          Boolean(bannerRes.data) ||
          (slotsRes.data && slotsRes.data.length > 0) ||
          (applicantsRes.data && applicantsRes.data.length > 0);

        if (!hasAnyData) {
          const defaults = cloneDefaults();
          await persistSupabaseSchedule(defaults).catch(() => false);
          return applyVisibilityAndSearch(defaults);
        }

        const banner: EligibilityBannerConfig = bannerRes.data
          ? {
              published: Boolean(bannerRes.data.published),
              headline: String(bannerRes.data.headline),
              summary: String(bannerRes.data.summary),
              publishedAt: String(bannerRes.data.published_at_label || ''),
              highlightCategory:
                bannerRes.data.highlight_category === 'exam' ||
                bannerRes.data.highlight_category === 'interview'
                  ? bannerRes.data.highlight_category
                  : 'all',
            }
          : cloneDefaults().banner;

        const slots: AdmissionsScheduleSlot[] = (slotsRes.data || []).map((row) => ({
          id: String(row.id),
          type: row.slot_type === 'interview' ? 'interview' : 'exam',
          date: String(row.slot_date),
          timeSlot: String(row.time_slot),
          campus: row.campus as SunnCampusName,
          venue: String(row.venue),
          collegeCode: row.college_code as SunnCollegeCode | 'ALL',
          capacity: Number(row.capacity),
          notes: String(row.notes || ''),
        }));

        const applicants: EligibleApplicantRecord[] = (applicantsRes.data || []).map((row) => ({
          id: String(row.id),
          firstName: String(row.first_name),
          middleName: String(row.middle_name || ''),
          lastName: String(row.last_name),
          suffix: String(row.suffix || ''),
          fullName: String(row.full_name),
          referenceNo: String(row.reference_no),
          campus: row.campus as SunnCampusName,
          collegeCode: row.college_code as SunnCollegeCode,
          program: String(row.program),
          eligibility:
            row.eligibility === 'exam' || row.eligibility === 'interview'
              ? row.eligibility
              : 'both',
          assignedExamSlotId: row.assigned_exam_slot_id
            ? String(row.assigned_exam_slot_id)
            : null,
          assignedInterviewSlotId: row.assigned_interview_slot_id
            ? String(row.assigned_interview_slot_id)
            : null,
          status: row.status === 'draft' ? 'draft' : 'published',
          remarks: String(row.remarks || ''),
          updatedAt: String(row.updated_label || ''),
        }));

        return applyVisibilityAndSearch({ banner, slots, applicants });
      }
    } catch {
      // Fall back to local store if tables are not yet created
    }
  }

  return applyVisibilityAndSearch(loadLocalSchedule());
}

export async function saveAdmissionsSchedule(
  payload: Partial<AdmissionsScheduleState>,
): Promise<AdmissionsScheduleState> {
  const current = await loadAdmissionsSchedule();
  const slots = sanitizeSlots(payload.slots ?? current.slots);
  const validSlotIds = new Set(slots.map((s) => s.id));
  const applicants = sanitizeApplicants(payload.applicants ?? current.applicants, validSlotIds);
  const banner = sanitizeBanner(payload.banner ?? current.banner);

  const next: AdmissionsScheduleState = {
    banner,
    slots,
    applicants,
  };

  const savedRemote = await persistSupabaseSchedule(next);
  if (!savedRemote) {
    persistLocalSchedule(next);
  }
  return next;
}

export async function bookApplicantScheduleSlot(input: {
  applicantId: string;
  slotId: string;
}): Promise<AdmissionsScheduleState> {
  const admin = createAdminClient();
  if (admin) {
    const { error: rpcError } = await admin.rpc('book_applicant_schedule_slot', {
      p_applicant_id: input.applicantId,
      p_slot_id: input.slotId,
    });

    if (!rpcError) {
      return loadAdmissionsSchedule({ includeDrafts: false });
    }

    const msg = rpcError.message || '';
    const isMissingFunction =
      msg.includes('Could not find the function') ||
      (msg.includes('does not exist') && msg.includes('book_applicant_schedule_slot'));

    if (!isMissingFunction) {
      throw new Error(msg);
    }
  }

  const current = await loadAdmissionsSchedule();
  const slot = current.slots.find((s) => s.id === input.slotId);
  if (!slot) {
    throw new Error('Selected schedule slot does not exist.');
  }
  const applicantIdx = current.applicants.findIndex((a) => a.id === input.applicantId);
  if (applicantIdx === -1) {
    throw new Error('Applicant record not found in published eligibility roster.');
  }
  const target = current.applicants[applicantIdx];
  if (slot.type === 'exam' && target.eligibility === 'interview') {
    throw new Error('This applicant is listed for Interview only.');
  }
  if (slot.type === 'interview' && target.eligibility === 'exam') {
    throw new Error('This applicant is listed for Entrance Exam only.');
  }

  const assignedCount = current.applicants.filter((a) =>
    slot.type === 'exam'
      ? a.assignedExamSlotId === slot.id && a.id !== target.id
      : a.assignedInterviewSlotId === slot.id && a.id !== target.id,
  ).length;

  if (assignedCount >= slot.capacity) {
    throw new Error('This schedule slot is already at full capacity. Please choose another date.');
  }

  const updatedLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const updatedApplicant: EligibleApplicantRecord = {
    ...target,
    assignedExamSlotId: slot.type === 'exam' ? slot.id : target.assignedExamSlotId,
    assignedInterviewSlotId: slot.type === 'interview' ? slot.id : target.assignedInterviewSlotId,
    updatedAt: updatedLabel,
  };

  if (admin) {
    const { error } = await admin
      .from('admissions_applicants')
      .update({
        assigned_exam_slot_id: updatedApplicant.assignedExamSlotId,
        assigned_interview_slot_id: updatedApplicant.assignedInterviewSlotId,
        updated_label: updatedLabel,
      })
      .eq('id', target.id);
    if (!error) {
      return {
        ...current,
        applicants: current.applicants.map((a, idx) =>
          idx === applicantIdx ? updatedApplicant : a,
        ),
      };
    }
  }

  const next: AdmissionsScheduleState = {
    ...current,
    applicants: current.applicants.map((a, idx) =>
      idx === applicantIdx ? updatedApplicant : a,
    ),
  };
  persistLocalSchedule(next);
  return next;
}
