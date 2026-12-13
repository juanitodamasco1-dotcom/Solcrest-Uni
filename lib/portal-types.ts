export type StudentType = 'freshman' | 'continuing';

export type AcademicTerm = '2026-1' | '2026-2' | '2025-S';

export interface CourseSection {
  label: string;
  day: 'MWF' | 'TTh' | 'Sat';
  time: string;
  startMinutes: number;
  endMinutes: number;
  room: string;
  slots: string;
}

export interface ContinuingCourse {
  code: string;
  title: string;
  category: 'core' | 'ge';
  prereq: string;
  eligible: boolean;
  units: number;
  selectedSection: number;
  sections: CourseSection[];
  enlisted: boolean;
}

export interface FreshmanCourse {
  code: string;
  title: string;
  units: number;
  day: 'MWF' | 'TTh' | 'Sat';
  time: string;
  sched: string;
  room: string;
}

export interface StepMeta {
  id: number;
  short: string;
  full: string;
  cta: string;
}

export interface LandingKeyDate {
  id: string;
  label: string;
  date: string;
  highlight?: boolean;
}

export interface LandingCmsConfig {
  enrollmentOpen: boolean;
  termBadge: string;
  heroTitle: string;
  heroDesc: string;
  ctaFreshman: string;
  ctaContinuing: string;
  showFreshmanCard: boolean;
  freshmanSub: string;
  showContinuingCard: boolean;
  continuingSub: string;
  hotline: string;
  email: string;
  hours: string;
  dates: LandingKeyDate[];
}

export interface UploadedDoc {
  id: string;
  title: string;
  subtitle: string;
  status: 'Uploaded' | 'Required' | 'Pending Review';
  filename?: string;
  note?: string;
}

export interface EnrollmentPortalState {
  studentType: StudentType;
  academicTerm: AcademicTerm;
  currentStep: number;
  maxReachedStep: number;
  freshmanDocs: UploadedDoc[];
  courses: ContinuingCourse[];
  selectedScholarships: string[];
  voucherFilename: string | null;
  paymentPlan: 'full' | 'installment';
  orVerified: boolean;
  orReference: string | null;
  orFilename: string | null;
  paymentMethod: string | null;
  idPhotoUrl: string | null;
  activatedServices: {
    email: boolean;
    lms: boolean;
    wifi: boolean;
  };
  checklist: {
    orientationRsvp: boolean;
    kitClaimScheduled: boolean;
    pickupSlot: string;
  };
}

export interface RegistrarTicket {
  id: string;
  subject: string;
  category: string;
  message: string;
  requesterName?: string;
  createdAt: string;
  status?: 'open' | 'resolved';
}

export type SunnCampusName =
  | 'Solcrest Main Campus'
  | 'Bayshore Campus'
  | 'Highland Campus'
  | 'Eastview Campus';

export type SunnCollegeCode =
  | 'CICTE'
  | 'CAAS'
  | 'CBM'
  | 'COED'
  | 'CHAS'
  | 'CCJE'
  | 'CFNS'
  | 'CALSS'
  | 'GSO';

export type SunnYearLevel =
  | '1st Year'
  | '2nd Year'
  | '3rd Year'
  | '4th Year'
  | 'Graduate';

export interface StudentAccountProfile {
  uid: string;
  email: string;
  phoneNumber?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  fullName: string;
  studentIdNumber: string;
  studentType: StudentType;
  campus: SunnCampusName;
  collegeCode: SunnCollegeCode;
  program: string;
  yearLevel: SunnYearLevel;
  photoURL?: string | null;
  authProvider?: 'contact' | 'google';
}

export type ScheduleEventType = 'exam' | 'interview';

export interface AdmissionsScheduleSlot {
  id: string;
  type: ScheduleEventType;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  campus: SunnCampusName;
  venue: string;
  collegeCode: SunnCollegeCode | 'ALL';
  capacity: number;
  notes?: string;
}

export type EligibilityScope = 'exam' | 'interview' | 'both';

export interface EligibleApplicantRecord {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  fullName: string;
  referenceNo: string;
  campus: SunnCampusName;
  collegeCode: SunnCollegeCode;
  program: string;
  eligibility: EligibilityScope;
  assignedExamSlotId: string | null;
  assignedInterviewSlotId: string | null;
  status: 'published' | 'draft';
  remarks?: string;
  updatedAt: string;
}

export interface EligibilityBannerConfig {
  published: boolean;
  headline: string;
  summary: string;
  publishedAt: string;
  highlightCategory: 'all' | 'exam' | 'interview';
}

export interface AdmissionsScheduleState {
  banner: EligibilityBannerConfig;
  slots: AdmissionsScheduleSlot[];
  applicants: EligibleApplicantRecord[];
}


