import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { composeFullName, splitDisplayName } from '@/lib/portal-data';
import {
  AcademicTerm,
  RegistrarTicket,
  StudentAccountProfile,
  StudentType,
  SunnCampusName,
  SunnCollegeCode,
  SunnYearLevel,
} from '@/lib/portal-types';
import { createAdminClient } from '@/lib/supabase/admin';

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

const ALLOWED_YEAR_LEVELS = new Set<SunnYearLevel>([
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Graduate',
]);

const ALLOWED_TERMS = new Set<AcademicTerm>(['2026-1', '2026-2', '2025-S']);
const ALLOWED_SCHOLARSHIPS = new Set(['unifast', 'ched', 'dost']);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHAR_REGEX = /^[0-9+\-\s()]+$/;

export interface StoredEnrollmentRecord {
  termId: AcademicTerm;
  studentType: StudentType;
  currentStep: number;
  maxReachedStep: number;
  enlistedCourseCodes: string[];
  selectedScholarships: string[];
  paymentPlan: 'full' | 'installment';
  orVerified: boolean;
  orReference: string;
  paymentMethod: string;
  orientationRsvp: boolean;
  kitClaimScheduled: boolean;
  pickupSlot: string;
  updatedAt: string;
}

interface StoredStudentRecord {
  uid: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  suffix?: string;
  fullName: string;
  email: string;
  normalizedEmail: string;
  phoneNumber: string;
  normalizedPhone: string;
  studentIdNumber: string;
  studentType: StudentType;
  campus: SunnCampusName;
  collegeCode: SunnCollegeCode;
  program: string;
  yearLevel: SunnYearLevel;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
  enrollments: Record<string, StoredEnrollmentRecord>;
  tickets: RegistrarTicket[];
}

interface StudentStoreSchema {
  students: Record<string, StoredStudentRecord>;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'student-accounts.json');

const globalForAuth = globalThis as unknown as {
  __sunnSessionSecret?: string;
  __sunnStudentStore?: StudentStoreSchema;
};

function getSessionSecret(): string {
  const envSecret = process.env.STUDENT_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalForAuth.__sunnSessionSecret) {
    globalForAuth.__sunnSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForAuth.__sunnSessionSecret;
}

function loadStore(): StudentStoreSchema {
  if (globalForAuth.__sunnStudentStore) {
    return globalForAuth.__sunnStudentStore;
  }
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StudentStoreSchema>;
      if (parsed && typeof parsed === 'object' && parsed.students && typeof parsed.students === 'object') {
        globalForAuth.__sunnStudentStore = { students: parsed.students };
        return globalForAuth.__sunnStudentStore;
      }
    }
  } catch {
    // Fall through to clean store
  }
  globalForAuth.__sunnStudentStore = { students: {} };
  return globalForAuth.__sunnStudentStore;
}

function persistStore(store: StudentStoreSchema): void {
  globalForAuth.__sunnStudentStore = store;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    const tmpFile = `${DATA_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpFile, DATA_FILE);
  } catch {
    // Keep operating from in-memory store if filesystem is read-only
  }
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const clean = normalizeEmail(raw);
  return clean.length >= 5 && clean.length <= 150 && EMAIL_REGEX.test(clean);
}

export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('09')) {
    return `+63${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('639')) {
    return `+${digits}`;
  }
  if (digits.length === 10 && digits.startsWith('9')) {
    return `+63${digits}`;
  }
  return `+${digits}`;
}

export function isValidPhone(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 24 || !PHONE_CHAR_REGEX.test(trimmed)) {
    return false;
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function generateCandidateStudentId(studentType: StudentType): string {
  const num = crypto.randomInt(10000, 99999);
  return studentType === 'freshman' ? `SPSU-2026-${num}` : `2026-${num}`;
}

function generateUniqueStudentId(
  studentType: StudentType,
  store: StudentStoreSchema,
): string {
  const existing = new Set(
    Object.values(store.students).map((s) => s.studentIdNumber),
  );
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const candidate = generateCandidateStudentId(studentType);
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  const fallback = crypto.randomBytes(3).toString('hex').toUpperCase();
  return studentType === 'freshman' ? `SPSU-2026-${fallback}` : `2026-${fallback}`;
}

export function signSessionToken(uid: string): string {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      iat: Date.now(),
      exp: Date.now() + 24 * 60 * 60 * 1000,
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const secret = getSessionSecret();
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
    ) as { uid?: unknown; exp?: unknown };
    if (
      typeof parsed.uid !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;
  const match = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/.exec(header.trim());
  return match ? match[1] : null;
}

function toPublicProfile(record: StoredStudentRecord): StudentAccountProfile {
  const fallbackParts = splitDisplayName(record.fullName);
  const firstName = record.firstName || fallbackParts.firstName;
  const middleName = record.middleName ?? fallbackParts.middleName ?? '';
  const lastName = record.lastName || fallbackParts.lastName;
  const suffix = record.suffix ?? fallbackParts.suffix ?? '';

  return {
    uid: record.uid,
    email: record.email,
    phoneNumber: record.phoneNumber,
    firstName,
    middleName,
    lastName,
    suffix,
    fullName: record.fullName,
    studentIdNumber: record.studentIdNumber,
    studentType: record.studentType,
    campus: record.campus,
    collegeCode: record.collegeCode,
    program: record.program,
    yearLevel: record.yearLevel,
    photoURL: null,
    authProvider: 'contact',
  };
}

function mapSupabaseAccountRow(row: Record<string, unknown>): StoredStudentRecord {
  return {
    uid: String(row.uid),
    firstName: String(row.first_name || ''),
    middleName: String(row.middle_name || ''),
    lastName: String(row.last_name || ''),
    suffix: String(row.suffix || ''),
    fullName: String(row.full_name || ''),
    email: String(row.email || ''),
    normalizedEmail: String(row.normalized_email || ''),
    phoneNumber: String(row.phone_number || ''),
    normalizedPhone: String(row.normalized_phone || ''),
    studentIdNumber: String(row.student_id_number || ''),
    studentType: row.student_type === 'continuing' ? 'continuing' : 'freshman',
    campus: row.campus as SunnCampusName,
    collegeCode: row.college_code as SunnCollegeCode,
    program: String(row.program || ''),
    yearLevel: row.year_level as SunnYearLevel,
    passwordSalt: String(row.password_salt || ''),
    passwordHash: String(row.password_hash || ''),
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
    enrollments: {},
    tickets: [],
  };
}

function mapSupabaseEnrollmentRow(row: Record<string, unknown>): StoredEnrollmentRecord {
  return {
    termId: (ALLOWED_TERMS.has(row.term_id as AcademicTerm)
      ? row.term_id
      : '2026-1') as AcademicTerm,
    studentType: row.student_type === 'continuing' ? 'continuing' : 'freshman',
    currentStep: Number(row.current_step ?? 1),
    maxReachedStep: Number(row.max_reached_step ?? 1),
    enlistedCourseCodes: Array.isArray(row.enlisted_course_codes)
      ? row.enlisted_course_codes.map(String)
      : [],
    selectedScholarships: Array.isArray(row.selected_scholarships)
      ? row.selected_scholarships.map(String)
      : ['unifast'],
    paymentPlan: row.payment_plan === 'installment' ? 'installment' : 'full',
    orVerified: Boolean(row.or_verified),
    orReference: String(row.or_reference || ''),
    paymentMethod: String(row.payment_method || ''),
    orientationRsvp: Boolean(row.orientation_rsvp),
    kitClaimScheduled: Boolean(row.kit_claim_scheduled),
    pickupSlot: String(row.pickup_slot || 'Aug 18, 2026 • 1:00 PM – 4:00 PM'),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapSupabaseTicketRow(row: Record<string, unknown>): RegistrarTicket {
  const status = row.status === 'resolved' ? 'resolved' : 'open';
  return {
    id: String(row.id),
    subject: String(row.subject),
    category: String(row.category),
    message: String(row.message),
    status,
    createdAt: String(row.display_time || row.created_at || ''),
  };
}

export interface RegisterContactPayload {
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  password: string;
  studentType: StudentType;
  campus: SunnCampusName;
  collegeCode: SunnCollegeCode;
  program: string;
  yearLevel: SunnYearLevel;
}

export async function registerContactStudent(input: RegisterContactPayload): Promise<{
  registeredContact: string;
}> {
  const firstName = typeof input.firstName === 'string' ? input.firstName.trim().slice(0, 50) : '';
  const middleName = typeof input.middleName === 'string' ? input.middleName.trim().slice(0, 50) : '';
  const lastName = typeof input.lastName === 'string' ? input.lastName.trim().slice(0, 50) : '';
  const suffix = typeof input.suffix === 'string' ? input.suffix.trim().slice(0, 16) : '';
  const fullName = composeFullName({ firstName, middleName, lastName, suffix }).slice(0, 100);
  const rawEmail = typeof input.email === 'string' ? input.email.trim() : '';
  const rawPhone = typeof input.phoneNumber === 'string' ? input.phoneNumber.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const program = typeof input.program === 'string' ? input.program.trim().slice(0, 120) : '';

  if (firstName.length < 1) {
    throw new Error('Please enter your first name.');
  }
  if (lastName.length < 1) {
    throw new Error('Please enter your last name.');
  }
  if (fullName.length < 2) {
    throw new Error('Please enter your valid first and last name.');
  }
  if (!rawEmail && !rawPhone) {
    throw new Error('Please provide a cellphone number and/or Gmail address.');
  }
  if (rawEmail && !isValidEmail(rawEmail)) {
    throw new Error('Please enter a valid Gmail or email address.');
  }
  if (rawPhone && !isValidPhone(rawPhone)) {
    throw new Error('Please enter a valid cellphone number (e.g., 0917 123 4567).');
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error('Password must be between 8 and 128 characters.');
  }
  if (input.studentType !== 'freshman' && input.studentType !== 'continuing') {
    throw new Error('Invalid student classification.');
  }
  if (!ALLOWED_CAMPUSES.has(input.campus)) {
    throw new Error('Please select a valid SPSU public campus.');
  }
  if (!ALLOWED_COLLEGES.has(input.collegeCode)) {
    throw new Error('Please select a valid SPSU college.');
  }
  if (program.length < 3) {
    throw new Error('Please select a valid degree program.');
  }
  if (!ALLOWED_YEAR_LEVELS.has(input.yearLevel)) {
    throw new Error('Please select a valid year level.');
  }

  const normalizedEmail = rawEmail ? normalizeEmail(rawEmail) : '';
  const normalizedPhone = rawPhone ? normalizePhone(rawPhone) : '';
  const uid = `stu_${crypto.randomBytes(12).toString('hex')}`;
  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, passwordSalt);
  const now = new Date().toISOString();

  const admin = createAdminClient();
  if (admin) {
    if (normalizedEmail) {
      const { data: dupEmail } = await admin
        .from('student_accounts')
        .select('uid')
        .eq('normalized_email', normalizedEmail)
        .maybeSingle();
      if (dupEmail) {
        throw new Error('An account with this Gmail/email address already exists. Please sign in.');
      }
    }
    if (normalizedPhone) {
      const { data: dupPhone } = await admin
        .from('student_accounts')
        .select('uid')
        .eq('normalized_phone', normalizedPhone)
        .maybeSingle();
      if (dupPhone) {
        throw new Error('An account with this cellphone number already exists. Please sign in.');
      }
    }

    let studentIdNumber = generateCandidateStudentId(input.studentType);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const { data: existingId } = await admin
        .from('student_accounts')
        .select('uid')
        .eq('student_id_number', studentIdNumber)
        .maybeSingle();
      if (!existingId) break;
      studentIdNumber = generateCandidateStudentId(input.studentType);
    }

    const { error: insertErr } = await admin.from('student_accounts').insert({
      uid,
      student_id_number: studentIdNumber,
      first_name: firstName,
      middle_name: middleName,
      last_name: lastName,
      suffix,
      full_name: fullName,
      email: normalizedEmail,
      normalized_email: normalizedEmail,
      phone_number: rawPhone ? normalizedPhone : '',
      normalized_phone: normalizedPhone,
      student_type: input.studentType,
      campus: input.campus,
      college_code: input.collegeCode,
      program,
      year_level: input.yearLevel,
      password_salt: passwordSalt,
      password_hash: passwordHash,
    });

    if (insertErr) {
      throw new Error(`Unable to register student account: ${insertErr.message}`);
    }

    const { error: enrollErr } = await admin.from('student_enrollments').insert({
      student_uid: uid,
      term_id: '2026-1',
      student_type: input.studentType,
      current_step: 1,
      max_reached_step: 1,
      enlisted_course_codes: [],
      selected_scholarships: ['unifast'],
      payment_plan: 'full',
      or_verified: false,
      or_reference: '',
      payment_method: '',
      orientation_rsvp: false,
      kit_claim_scheduled: false,
      pickup_slot: 'Aug 18, 2026 • 1:00 PM – 4:00 PM',
    });

    if (enrollErr) {
      throw new Error(`Unable to initialize enrollment record: ${enrollErr.message}`);
    }

    return {
      registeredContact: rawPhone ? normalizedPhone : normalizedEmail,
    };
  }

  const store = loadStore();
  for (const existing of Object.values(store.students)) {
    if (normalizedEmail && existing.normalizedEmail === normalizedEmail) {
      throw new Error('An account with this Gmail/email address already exists. Please sign in.');
    }
    if (normalizedPhone && existing.normalizedPhone === normalizedPhone) {
      throw new Error('An account with this cellphone number already exists. Please sign in.');
    }
  }

  const studentIdNumber = generateUniqueStudentId(input.studentType, store);
  const initialEnrollment: StoredEnrollmentRecord = {
    termId: '2026-1',
    studentType: input.studentType,
    currentStep: 1,
    maxReachedStep: 1,
    enlistedCourseCodes: [],
    selectedScholarships: ['unifast'],
    paymentPlan: 'full',
    orVerified: false,
    orReference: '',
    paymentMethod: '',
    orientationRsvp: false,
    kitClaimScheduled: false,
    pickupSlot: 'Aug 18, 2026 • 1:00 PM – 4:00 PM',
    updatedAt: now,
  };

  store.students[uid] = {
    uid,
    firstName,
    middleName,
    lastName,
    suffix,
    fullName,
    email: normalizedEmail,
    normalizedEmail,
    phoneNumber: rawPhone ? normalizedPhone : '',
    normalizedPhone,
    studentIdNumber,
    studentType: input.studentType,
    campus: input.campus,
    collegeCode: input.collegeCode,
    program,
    yearLevel: input.yearLevel,
    passwordSalt,
    passwordHash,
    createdAt: now,
    updatedAt: now,
    enrollments: {
      '2026-1': initialEnrollment,
    },
    tickets: [],
  };

  persistStore(store);

  return {
    registeredContact: rawPhone ? normalizedPhone : normalizedEmail,
  };
}

export const DEMO_STUDENT_CREDENTIALS = {
  email: 'student.demo@solcrest.edu.ph',
  phoneNumber: '+639171234567',
  password: 'SpsuStudent2026',
  uid: 'stu_demo_spsu_2026',
  studentIdNumber: 'SPSU-2026-88421',
} as const;

async function ensureDemoStudentExists(): Promise<void> {
  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(DEMO_STUDENT_CREDENTIALS.password, passwordSalt);
  const now = new Date().toISOString();

  const admin = createAdminClient();
  if (admin) {
    const { data: existing } = await admin
      .from('student_accounts')
      .select('uid')
      .eq('normalized_email', DEMO_STUDENT_CREDENTIALS.email)
      .maybeSingle();

    if (existing) return;

    await admin.from('student_accounts').insert({
      uid: DEMO_STUDENT_CREDENTIALS.uid,
      student_id_number: DEMO_STUDENT_CREDENTIALS.studentIdNumber,
      first_name: 'Juanito',
      middle_name: 'Santos',
      last_name: 'Dela Cruz',
      suffix: '',
      full_name: 'Juanito Santos Dela Cruz',
      email: DEMO_STUDENT_CREDENTIALS.email,
      normalized_email: DEMO_STUDENT_CREDENTIALS.email,
      phone_number: DEMO_STUDENT_CREDENTIALS.phoneNumber,
      normalized_phone: DEMO_STUDENT_CREDENTIALS.phoneNumber,
      student_type: 'freshman',
      campus: 'Solcrest Main Campus',
      college_code: 'CICTE',
      program: 'BS in Information Systems',
      year_level: '1st Year',
      password_salt: passwordSalt,
      password_hash: passwordHash,
    });

    await admin.from('student_enrollments').upsert(
      {
        student_uid: DEMO_STUDENT_CREDENTIALS.uid,
        term_id: '2026-1',
        student_type: 'freshman',
        current_step: 2,
        max_reached_step: 3,
        enlisted_course_codes: ['IS101', 'IS102', 'GE101'],
        selected_scholarships: ['unifast'],
        payment_plan: 'full',
        or_verified: false,
        or_reference: '',
        payment_method: '',
        orientation_rsvp: false,
        kit_claim_scheduled: false,
        pickup_slot: 'Aug 18, 2026 • 1:00 PM – 4:00 PM',
      },
      { onConflict: 'student_uid,term_id' },
    );
    return;
  }

  const store = loadStore();
  if (store.students[DEMO_STUDENT_CREDENTIALS.uid]) return;

  store.students[DEMO_STUDENT_CREDENTIALS.uid] = {
    uid: DEMO_STUDENT_CREDENTIALS.uid,
    firstName: 'Juanito',
    middleName: 'Santos',
    lastName: 'Dela Cruz',
    suffix: '',
    fullName: 'Juanito Santos Dela Cruz',
    email: DEMO_STUDENT_CREDENTIALS.email,
    normalizedEmail: DEMO_STUDENT_CREDENTIALS.email,
    phoneNumber: DEMO_STUDENT_CREDENTIALS.phoneNumber,
    normalizedPhone: DEMO_STUDENT_CREDENTIALS.phoneNumber,
    studentIdNumber: DEMO_STUDENT_CREDENTIALS.studentIdNumber,
    studentType: 'freshman',
    campus: 'Solcrest Main Campus',
    collegeCode: 'CICTE',
    program: 'BS in Information Systems',
    yearLevel: '1st Year',
    passwordSalt,
    passwordHash,
    createdAt: now,
    updatedAt: now,
    enrollments: {
      '2026-1': {
        termId: '2026-1',
        studentType: 'freshman',
        currentStep: 2,
        maxReachedStep: 3,
        enlistedCourseCodes: ['IS101', 'IS102', 'GE101'],
        selectedScholarships: ['unifast'],
        paymentPlan: 'full',
        orVerified: false,
        orReference: '',
        paymentMethod: '',
        orientationRsvp: false,
        kitClaimScheduled: false,
        pickupSlot: 'Aug 18, 2026 • 1:00 PM – 4:00 PM',
        updatedAt: now,
      },
    },
    tickets: [],
  };
  persistStore(store);
}

export async function loginContactStudent(contactRaw: string, password: string): Promise<{
  token: string;
  profile: StudentAccountProfile;
  enrollment: StoredEnrollmentRecord | null;
  tickets: RegistrarTicket[];
}> {
  const contact = typeof contactRaw === 'string' ? contactRaw.trim() : '';
  const pass = typeof password === 'string' ? password : '';

  if (!contact || !pass) {
    throw new Error('Enter your registered cellphone number or Gmail and your password.');
  }

  const isEmailLookup = contact.includes('@');
  const normalizedTarget = isEmailLookup ? normalizeEmail(contact) : normalizePhone(contact);

  if (
    normalizedTarget === DEMO_STUDENT_CREDENTIALS.email ||
    normalizedTarget === DEMO_STUDENT_CREDENTIALS.phoneNumber
  ) {
    await ensureDemoStudentExists();
  }

  const admin = createAdminClient();
  if (admin) {
    const column = isEmailLookup ? 'normalized_email' : 'normalized_phone';
    const { data: accountRow, error } = await admin
      .from('student_accounts')
      .select('*')
      .eq(column, normalizedTarget)
      .maybeSingle();

    if (error || !accountRow) {
      throw new Error('Invalid contact information or password. Please check your credentials.');
    }

    const mapped = mapSupabaseAccountRow(accountRow as Record<string, unknown>);
    if (!verifyPassword(pass, mapped.passwordSalt, mapped.passwordHash)) {
      throw new Error('Invalid contact information or password. Please check your credentials.');
    }

    const [enrollRes, ticketsRes] = await Promise.all([
      admin
        .from('student_enrollments')
        .select('*')
        .eq('student_uid', mapped.uid)
        .eq('term_id', '2026-1')
        .maybeSingle(),
      admin
        .from('registrar_tickets')
        .select('*')
        .eq('student_uid', mapped.uid)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    const token = signSessionToken(mapped.uid);
    return {
      token,
      profile: toPublicProfile(mapped),
      enrollment: enrollRes.data
        ? mapSupabaseEnrollmentRow(enrollRes.data as Record<string, unknown>)
        : null,
      tickets: (ticketsRes.data || []).map((t) =>
        mapSupabaseTicketRow(t as Record<string, unknown>),
      ),
    };
  }

  const store = loadStore();
  const matched = Object.values(store.students).find((student) =>
    isEmailLookup
      ? Boolean(student.normalizedEmail) && student.normalizedEmail === normalizedTarget
      : Boolean(student.normalizedPhone) && student.normalizedPhone === normalizedTarget,
  );

  if (!matched || !verifyPassword(pass, matched.passwordSalt, matched.passwordHash)) {
    throw new Error('Invalid contact information or password. Please check your credentials.');
  }

  const token = signSessionToken(matched.uid);
  return {
    token,
    profile: toPublicProfile(matched),
    enrollment: matched.enrollments['2026-1'] || null,
    tickets: matched.tickets || [],
  };
}

export async function getStudentSessionData(uid: string): Promise<{
  profile: StudentAccountProfile;
  enrollment: StoredEnrollmentRecord | null;
  tickets: RegistrarTicket[];
} | null> {
  const admin = createAdminClient();
  if (admin) {
    const { data: accountRow } = await admin
      .from('student_accounts')
      .select('*')
      .eq('uid', uid)
      .maybeSingle();

    if (!accountRow) return null;

    const mapped = mapSupabaseAccountRow(accountRow as Record<string, unknown>);
    const [enrollRes, ticketsRes] = await Promise.all([
      admin
        .from('student_enrollments')
        .select('*')
        .eq('student_uid', uid)
        .eq('term_id', '2026-1')
        .maybeSingle(),
      admin
        .from('registrar_tickets')
        .select('*')
        .eq('student_uid', uid)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    return {
      profile: toPublicProfile(mapped),
      enrollment: enrollRes.data
        ? mapSupabaseEnrollmentRow(enrollRes.data as Record<string, unknown>)
        : null,
      tickets: (ticketsRes.data || []).map((t) =>
        mapSupabaseTicketRow(t as Record<string, unknown>),
      ),
    };
  }

  const store = loadStore();
  const record = store.students[uid];
  if (!record) return null;
  return {
    profile: toPublicProfile(record),
    enrollment: record.enrollments['2026-1'] || null,
    tickets: record.tickets || [],
  };
}

export async function saveContactStudentEnrollment(
  uid: string,
  payload: Partial<StoredEnrollmentRecord>,
): Promise<StoredEnrollmentRecord | null> {
  const termId: AcademicTerm =
    payload.termId && ALLOWED_TERMS.has(payload.termId) ? payload.termId : '2026-1';
  const studentType: StudentType =
    payload.studentType === 'continuing' ? 'continuing' : 'freshman';
  const currentStep =
    typeof payload.currentStep === 'number'
      ? Math.max(1, Math.min(7, Math.round(payload.currentStep)))
      : 1;
  const maxReachedStep =
    typeof payload.maxReachedStep === 'number'
      ? Math.max(currentStep, Math.min(7, Math.round(payload.maxReachedStep)))
      : currentStep;
  const enlistedCourseCodes = Array.isArray(payload.enlistedCourseCodes)
    ? payload.enlistedCourseCodes
        .filter((c): c is string => typeof c === 'string')
        .map((c) => c.trim().slice(0, 20))
        .slice(0, 12)
    : [];
  const selectedScholarships = Array.isArray(payload.selectedScholarships)
    ? payload.selectedScholarships
        .filter((s): s is string => typeof s === 'string' && ALLOWED_SCHOLARSHIPS.has(s))
        .slice(0, 5)
    : [];

  const updated: StoredEnrollmentRecord = {
    termId,
    studentType,
    currentStep,
    maxReachedStep,
    enlistedCourseCodes,
    selectedScholarships,
    paymentPlan: payload.paymentPlan === 'installment' ? 'installment' : 'full',
    orVerified: Boolean(payload.orVerified),
    orReference: typeof payload.orReference === 'string' ? payload.orReference.slice(0, 64) : '',
    paymentMethod:
      typeof payload.paymentMethod === 'string' ? payload.paymentMethod.slice(0, 64) : '',
    orientationRsvp: Boolean(payload.orientationRsvp),
    kitClaimScheduled: Boolean(payload.kitClaimScheduled),
    pickupSlot:
      typeof payload.pickupSlot === 'string'
        ? payload.pickupSlot.slice(0, 80)
        : 'Aug 18, 2026 • 1:00 PM – 4:00 PM',
    updatedAt: new Date().toISOString(),
  };

  const admin = createAdminClient();
  if (admin) {
    const { data: accountRow } = await admin
      .from('student_accounts')
      .select('uid')
      .eq('uid', uid)
      .maybeSingle();
    if (!accountRow) return null;

    const { data: savedRow, error } = await admin
      .from('student_enrollments')
      .upsert(
        {
          student_uid: uid,
          term_id: updated.termId,
          student_type: updated.studentType,
          current_step: updated.currentStep,
          max_reached_step: updated.maxReachedStep,
          enlisted_course_codes: updated.enlistedCourseCodes,
          selected_scholarships: updated.selectedScholarships,
          payment_plan: updated.paymentPlan,
          or_verified: updated.orVerified,
          or_reference: updated.orReference,
          payment_method: updated.paymentMethod,
          orientation_rsvp: updated.orientationRsvp,
          kit_claim_scheduled: updated.kitClaimScheduled,
          pickup_slot: updated.pickupSlot,
        },
        { onConflict: 'student_uid,term_id' },
      )
      .select('*')
      .single();

    if (error) {
      throw new Error(`Unable to save enrollment progress: ${error.message}`);
    }
    return mapSupabaseEnrollmentRow(savedRow as Record<string, unknown>);
  }

  const store = loadStore();
  const record = store.students[uid];
  if (!record) return null;

  record.enrollments[termId] = updated;
  record.updatedAt = updated.updatedAt;
  persistStore(store);
  return updated;
}

export async function addContactStudentTicket(
  uid: string,
  subjectRaw: string,
  categoryRaw: string,
  messageRaw: string,
): Promise<RegistrarTicket | null> {
  const subject = subjectRaw.trim().slice(0, 140);
  const category = categoryRaw.trim().slice(0, 80);
  const message = messageRaw.trim().slice(0, 1000);
  if (subject.length < 2 || category.length < 2 || message.length < 2) {
    throw new Error('Please fill out the subject, category, and message.');
  }

  const ticket: RegistrarTicket = {
    id: `TKT-${crypto.randomInt(1000, 9999)}`,
    subject,
    category,
    message,
    status: 'open',
    createdAt: new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };

  const admin = createAdminClient();
  if (admin) {
    const { data: accountRow } = await admin
      .from('student_accounts')
      .select('uid')
      .eq('uid', uid)
      .maybeSingle();
    if (!accountRow) return null;

    const { error } = await admin.from('registrar_tickets').insert({
      id: ticket.id,
      student_uid: uid,
      subject: ticket.subject,
      category: ticket.category,
      message: ticket.message,
      status: ticket.status,
      display_time: ticket.createdAt,
    });
    if (error) {
      throw new Error(`Unable to submit registrar inquiry: ${error.message}`);
    }
    return ticket;
  }

  const store = loadStore();
  const record = store.students[uid];
  if (!record) return null;

  record.tickets = [ticket, ...(record.tickets || [])].slice(0, 20);
  persistStore(store);
  return ticket;
}

export interface SyncOAuthStudentInput {
  uid: string;
  email: string;
  photoURL?: string | null;
  profileInput?: {
    firstName: string;
    middleName?: string;
    lastName: string;
    suffix?: string;
    phoneNumber?: string;
    studentType: StudentType;
    campus: SunnCampusName;
    collegeCode: SunnCollegeCode;
    program: string;
    yearLevel: SunnYearLevel;
    studentIdNumber?: string;
  };
}

export async function syncOAuthStudentAccount(input: SyncOAuthStudentInput): Promise<{
  token: string;
  profile: StudentAccountProfile;
  enrollment: StoredEnrollmentRecord | null;
  tickets: RegistrarTicket[];
} | null> {
  const admin = createAdminClient();
  if (!admin) return null;

  const normalizedEmail = input.email ? normalizeEmail(input.email) : '';
  let existingRow: Record<string, unknown> | null = null;

  const byUid = await admin
    .from('student_accounts')
    .select('*')
    .eq('uid', input.uid)
    .maybeSingle();
  if (byUid.data) {
    existingRow = byUid.data as Record<string, unknown>;
  } else if (normalizedEmail) {
    const byEmail = await admin
      .from('student_accounts')
      .select('*')
      .eq('normalized_email', normalizedEmail)
      .maybeSingle();
    if (byEmail.data) {
      existingRow = byEmail.data as Record<string, unknown>;
    }
  }

  if (!existingRow && !input.profileInput) {
    return null;
  }

  let accountUid = existingRow ? String(existingRow.uid) : input.uid;

  if (!existingRow && input.profileInput) {
    const p = input.profileInput;
    const firstName = p.firstName.trim().slice(0, 50) || 'Student';
    const middleName = (p.middleName || '').trim().slice(0, 50);
    const lastName = p.lastName.trim().slice(0, 50) || 'User';
    const suffix = (p.suffix || '').trim().slice(0, 16);
    const fullName = composeFullName({ firstName, middleName, lastName, suffix }).slice(0, 100);
    const rawPhone = (p.phoneNumber || '').trim();
    const normalizedPhone = rawPhone && isValidPhone(rawPhone) ? normalizePhone(rawPhone) : '';
    const studentType: StudentType = p.studentType === 'continuing' ? 'continuing' : 'freshman';
    const campus: SunnCampusName = ALLOWED_CAMPUSES.has(p.campus)
      ? p.campus
      : 'Solcrest Main Campus';
    const collegeCode: SunnCollegeCode = ALLOWED_COLLEGES.has(p.collegeCode)
      ? p.collegeCode
      : 'CICTE';
    const yearLevel: SunnYearLevel = ALLOWED_YEAR_LEVELS.has(p.yearLevel)
      ? p.yearLevel
      : '1st Year';
    const program = (p.program || '').trim().slice(0, 120) || 'BS in Information Systems';
    const studentIdNumber =
      p.studentIdNumber?.trim() || generateCandidateStudentId(studentType);

    const { data: inserted, error: insertErr } = await admin
      .from('student_accounts')
      .insert({
        uid: accountUid,
        student_id_number: studentIdNumber,
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        suffix,
        full_name: fullName,
        email: normalizedEmail,
        normalized_email: normalizedEmail,
        phone_number: normalizedPhone,
        normalized_phone: normalizedPhone,
        student_type: studentType,
        campus,
        college_code: collegeCode,
        program,
        year_level: yearLevel,
        password_salt: crypto.randomBytes(16).toString('hex'),
        password_hash: crypto.randomBytes(32).toString('hex'),
      })
      .select('*')
      .single();

    if (insertErr) {
      throw new Error(`Unable to sync Google account to Supabase: ${insertErr.message}`);
    }
    existingRow = inserted as Record<string, unknown>;
    accountUid = String(existingRow.uid);

    await admin.from('student_enrollments').upsert(
      {
        student_uid: accountUid,
        term_id: '2026-1',
        student_type: studentType,
        current_step: 1,
        max_reached_step: 1,
        enlisted_course_codes: [],
        selected_scholarships: ['unifast'],
        payment_plan: 'full',
        or_verified: false,
        or_reference: '',
        payment_method: '',
        orientation_rsvp: false,
        kit_claim_scheduled: false,
        pickup_slot: 'Aug 18, 2026 • 1:00 PM – 4:00 PM',
      },
      { onConflict: 'student_uid,term_id' },
    );
  }

  if (!existingRow) return null;

  const mapped = mapSupabaseAccountRow(existingRow);
  const profile: StudentAccountProfile = {
    ...toPublicProfile(mapped),
    photoURL: input.photoURL ?? null,
    authProvider: 'google',
  };

  const [enrollRes, ticketsRes] = await Promise.all([
    admin
      .from('student_enrollments')
      .select('*')
      .eq('student_uid', accountUid)
      .eq('term_id', '2026-1')
      .maybeSingle(),
    admin
      .from('registrar_tickets')
      .select('*')
      .eq('student_uid', accountUid)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  return {
    token: signSessionToken(accountUid),
    profile,
    enrollment: enrollRes.data
      ? mapSupabaseEnrollmentRow(enrollRes.data as Record<string, unknown>)
      : null,
    tickets: (ticketsRes.data || []).map((t) =>
      mapSupabaseTicketRow(t as Record<string, unknown>),
    ),
  };
}

export interface UpdateStudentProfilePayload {
  firstName?: string;
  middleName?: string;
  lastName?: string;
  suffix?: string;
  phoneNumber?: string;
  campus?: SunnCampusName;
  collegeCode?: SunnCollegeCode;
  program?: string;
  yearLevel?: SunnYearLevel;
}

export async function updateContactStudentProfile(
  uid: string,
  payload: UpdateStudentProfilePayload,
): Promise<StudentAccountProfile | null> {
  const firstName = typeof payload.firstName === 'string' ? payload.firstName.trim().slice(0, 50) : '';
  const middleName = typeof payload.middleName === 'string' ? payload.middleName.trim().slice(0, 50) : '';
  const lastName = typeof payload.lastName === 'string' ? payload.lastName.trim().slice(0, 50) : '';
  const suffix = typeof payload.suffix === 'string' ? payload.suffix.trim().slice(0, 16) : '';
  const rawPhone = typeof payload.phoneNumber === 'string' ? payload.phoneNumber.trim() : '';

  if (firstName && firstName.length < 1) {
    throw new Error('First name cannot be empty.');
  }
  if (lastName && lastName.length < 1) {
    throw new Error('Last name cannot be empty.');
  }
  if (rawPhone && !isValidPhone(rawPhone)) {
    throw new Error('Please enter a valid cellphone number (e.g., 0917 123 4567).');
  }

  const admin = createAdminClient();
  if (admin) {
    const { data: existing } = await admin
      .from('student_accounts')
      .select('*')
      .eq('uid', uid)
      .maybeSingle();

    if (!existing) return null;

    const current = mapSupabaseAccountRow(existing as Record<string, unknown>);
    const nextFirst = firstName || current.firstName || 'Student';
    const nextMiddle = payload.middleName !== undefined ? middleName : (current.middleName || '');
    const nextLast = lastName || current.lastName || 'User';
    const nextSuffix = payload.suffix !== undefined ? suffix : (current.suffix || '');
    const nextFullName = composeFullName({
      firstName: nextFirst,
      middleName: nextMiddle,
      lastName: nextLast,
      suffix: nextSuffix,
    }).slice(0, 100);

    const nextPhone =
      payload.phoneNumber !== undefined
        ? rawPhone
          ? normalizePhone(rawPhone)
          : ''
        : current.phoneNumber;
    const nextCampus =
      payload.campus && ALLOWED_CAMPUSES.has(payload.campus) ? payload.campus : current.campus;
    const nextCollege =
      payload.collegeCode && ALLOWED_COLLEGES.has(payload.collegeCode)
        ? payload.collegeCode
        : current.collegeCode;
    const nextYear =
      payload.yearLevel && ALLOWED_YEAR_LEVELS.has(payload.yearLevel)
        ? payload.yearLevel
        : current.yearLevel;
    const nextProgram =
      typeof payload.program === 'string' && payload.program.trim().length >= 3
        ? payload.program.trim().slice(0, 120)
        : current.program;

    const { data: updatedRow, error } = await admin
      .from('student_accounts')
      .update({
        first_name: nextFirst,
        middle_name: nextMiddle,
        last_name: nextLast,
        suffix: nextSuffix,
        full_name: nextFullName,
        phone_number: nextPhone,
        normalized_phone: nextPhone,
        campus: nextCampus,
        college_code: nextCollege,
        program: nextProgram,
        year_level: nextYear,
      })
      .eq('uid', uid)
      .select('*')
      .single();

    if (error) {
      throw new Error(`Unable to update student profile: ${error.message}`);
    }

    return toPublicProfile(mapSupabaseAccountRow(updatedRow as Record<string, unknown>));
  }

  const store = loadStore();
  const record = store.students[uid];
  if (!record) return null;

  const nextFirst = firstName || record.firstName || 'Student';
  const nextMiddle = payload.middleName !== undefined ? middleName : (record.middleName || '');
  const nextLast = lastName || record.lastName || 'User';
  const nextSuffix = payload.suffix !== undefined ? suffix : (record.suffix || '');

  record.firstName = nextFirst;
  record.middleName = nextMiddle;
  record.lastName = nextLast;
  record.suffix = nextSuffix;
  record.fullName = composeFullName({
    firstName: nextFirst,
    middleName: nextMiddle,
    lastName: nextLast,
    suffix: nextSuffix,
  }).slice(0, 100);

  if (payload.phoneNumber !== undefined) {
    const normalized = rawPhone ? normalizePhone(rawPhone) : '';
    record.phoneNumber = normalized;
    record.normalizedPhone = normalized;
  }
  if (payload.campus && ALLOWED_CAMPUSES.has(payload.campus)) {
    record.campus = payload.campus;
  }
  if (payload.collegeCode && ALLOWED_COLLEGES.has(payload.collegeCode)) {
    record.collegeCode = payload.collegeCode;
  }
  if (payload.yearLevel && ALLOWED_YEAR_LEVELS.has(payload.yearLevel)) {
    record.yearLevel = payload.yearLevel;
  }
  if (typeof payload.program === 'string' && payload.program.trim().length >= 3) {
    record.program = payload.program.trim().slice(0, 120);
  }
  record.updatedAt = new Date().toISOString();
  persistStore(store);

  return toPublicProfile(record);
}
