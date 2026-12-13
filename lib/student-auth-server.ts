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

function generateUniqueStudentId(
  studentType: StudentType,
  store: StudentStoreSchema,
): string {
  const existing = new Set(
    Object.values(store.students).map((s) => s.studentIdNumber),
  );
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const num = crypto.randomInt(10000, 99999);
    const candidate =
      studentType === 'freshman' ? `SPSU-2026-${num}` : `2026-${num}`;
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

export function registerContactStudent(input: RegisterContactPayload): {
  registeredContact: string;
} {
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

  const store = loadStore();
  for (const existing of Object.values(store.students)) {
    if (normalizedEmail && existing.normalizedEmail === normalizedEmail) {
      throw new Error('An account with this Gmail/email address already exists. Please sign in.');
    }
    if (normalizedPhone && existing.normalizedPhone === normalizedPhone) {
      throw new Error('An account with this cellphone number already exists. Please sign in.');
    }
  }

  const uid = `stu_${crypto.randomBytes(12).toString('hex')}`;
  const studentIdNumber = generateUniqueStudentId(input.studentType, store);
  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, passwordSalt);
  const now = new Date().toISOString();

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

  // Do NOT return studentIdNumber before the student has finished logging in.
  return {
    registeredContact: rawPhone ? normalizedPhone : normalizedEmail,
  };
}

export function loginContactStudent(contactRaw: string, password: string): {
  token: string;
  profile: StudentAccountProfile;
  enrollment: StoredEnrollmentRecord | null;
  tickets: RegistrarTicket[];
} {
  const contact = typeof contactRaw === 'string' ? contactRaw.trim() : '';
  const pass = typeof password === 'string' ? password : '';

  if (!contact || !pass) {
    throw new Error('Enter your registered cellphone number or Gmail and your password.');
  }

  const isEmailLookup = contact.includes('@');
  const normalizedTarget = isEmailLookup ? normalizeEmail(contact) : normalizePhone(contact);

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

export function getStudentSessionData(uid: string): {
  profile: StudentAccountProfile;
  enrollment: StoredEnrollmentRecord | null;
  tickets: RegistrarTicket[];
} | null {
  const store = loadStore();
  const record = store.students[uid];
  if (!record) return null;
  return {
    profile: toPublicProfile(record),
    enrollment: record.enrollments['2026-1'] || null,
    tickets: record.tickets || [],
  };
}

export function saveContactStudentEnrollment(
  uid: string,
  payload: Partial<StoredEnrollmentRecord>,
): StoredEnrollmentRecord | null {
  const store = loadStore();
  const record = store.students[uid];
  if (!record) return null;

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

  record.enrollments[termId] = updated;
  record.updatedAt = updated.updatedAt;
  persistStore(store);
  return updated;
}

export function addContactStudentTicket(
  uid: string,
  subjectRaw: string,
  categoryRaw: string,
  messageRaw: string,
): RegistrarTicket | null {
  const store = loadStore();
  const record = store.students[uid];
  if (!record) return null;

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

  record.tickets = [ticket, ...(record.tickets || [])].slice(0, 20);
  persistStore(store);
  return ticket;
}
