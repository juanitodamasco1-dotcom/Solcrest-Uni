import {
  AdmissionsScheduleState,
  ContinuingCourse,
  EnrollmentPortalState,
  FreshmanCourse,
  LandingCmsConfig,
  StepMeta,
  StudentType,
} from './portal-types';

export const CAMPUS_HERO_IMAGE = '/images/spsu_campus_only.jpg';

export const CAMPUS_STUDENTS_IMAGE = '/images/spsu_campus_students_v2.jpg';

export const SUNN_LAB_IMAGE = '/images/spsu_students_lab_v2.jpg';

export const STUDENTS_LIBRARY_IMAGE = '/images/spsu_students_library.jpg';

export const STUDENTS_COURTYARD_IMAGE = '/images/spsu_students_courtyard.jpg';

export const STUDENT_AVATAR_IMAGE = '/images/spsu_student_portrait_v2.jpg';

export interface SpsuGalleryPhoto {
  id: string;
  src: string;
  alt: string;
  category: 'Campus Views' | 'Student Life';
  title: string;
  caption: string;
  location: string;
}

export const SPSU_GALLERY_PHOTOS: SpsuGalleryPhoto[] = [
  {
    id: 'campus-only',
    src: CAMPUS_HERO_IMAGE,
    alt: 'Solcrest Public State University Main Campus facade and landscaped grounds with no students present',
    category: 'Campus Views',
    title: 'Solcrest Main Campus — Architecture & Grounds',
    caption:
      'The tranquil morning facade of the Main Administration and Academic Hall featuring the rising-sun monument seal and navy-and-gold campus banners.',
    location: 'Solcrest Main Campus · Sunrise Boulevard',
  },
  {
    id: 'campus-students',
    src: CAMPUS_STUDENTS_IMAGE,
    alt: 'Solcrest Public State University campus courtyard bustling with students wearing matching royal navy and gold ID lanyards',
    category: 'Campus Views',
    title: 'Solcrest Main Campus — Active Academic Day',
    caption:
      'Solcrest Scholars crossing the central plaza between morning lectures, wearing the signature royal navy and golden-yellow SPSU ID laces.',
    location: 'Solcrest Main Campus · Central Plaza',
  },
  {
    id: 'students-lab',
    src: SUNN_LAB_IMAGE,
    alt: 'Four SPSU students wearing matching navy and gold ID lanyards collaborating in the computing and engineering laboratory',
    category: 'Student Life',
    title: 'CICTE Computing & Engineering Laboratory',
    caption:
      'Undergraduate scholars prototyping software and engineering coursework inside sunlit public computing workstations.',
    location: 'CICTE Building · CS Lab 301',
  },
  {
    id: 'students-library',
    src: STUDENTS_LIBRARY_IMAGE,
    alt: 'Four SPSU students wearing matching royal navy and gold ID lanyards studying together in the university library',
    category: 'Student Life',
    title: 'University Library & Learning Commons',
    caption:
      'Collaborative study sessions with open reference collections, research journals, and campus-wide Wi-Fi.',
    location: 'Main Library · Second Floor Commons',
  },
  {
    id: 'students-courtyard',
    src: STUDENTS_COURTYARD_IMAGE,
    alt: 'Five SPSU students wearing matching royal navy and gold ID lanyards chatting on shaded stone courtyard steps',
    category: 'Student Life',
    title: 'Campus Steps & Scholar Community',
    caption:
      'First-year and continuing scholars sharing notes and preparing for afternoon classes beneath the shaded courtyard canopy.',
    location: 'Solcrest Main Campus · Academic Courtyard',
  },
];

export const TUITION_RATE_PER_UNIT = 1500;
export const LAB_FEE = 4850;
export const MISC_FEE = 6500;

export interface SunnCollege {
  code: string;
  name: string;
  level: 'undergraduate' | 'graduate';
  campuses: string;
  programs: string[];
  summary: string;
}

export const SUNN_COLLEGES: SunnCollege[] = [
  {
    code: 'CICTE',
    name: 'College of Information & Communications Technology and Engineering',
    level: 'undergraduate',
    campuses: 'Solcrest Main Campus',
    summary: 'Advancing public digital transformation, software systems, multimedia computing, and regional engineering.',
    programs: [
      'BS in Information Systems',
      'BS in Information Technology',
      'BS in Entertainment & Multimedia Computing',
      'BS in Computer Science',
    ],
  },
  {
    code: 'CAAS',
    name: 'College of Agriculture and Allied Sciences',
    level: 'undergraduate',
    campuses: 'Solcrest Main • Highland • Eastview',
    summary: 'Driving sustainable public food security, climate-resilient agronomy, and animal health across the region.',
    programs: [
      'BS in Agriculture',
      'BS in Agribusiness',
      'Doctor of Veterinary Medicine',
      'Diploma in Agricultural Technology',
    ],
  },
  {
    code: 'CBM',
    name: 'College of Business and Management',
    level: 'undergraduate',
    campuses: 'Solcrest Main • Highland',
    summary: 'Preparing ethical entrepreneurs, hospitality leaders, and accounting information specialists.',
    programs: [
      'BS in Hospitality Management',
      'BS in Tourism Management',
      'BS in Accounting Information System',
      'BS in Business Administration',
    ],
  },
  {
    code: 'COED',
    name: 'College of Education',
    level: 'undergraduate',
    campuses: 'Solcrest Main • Highland • Eastview',
    summary: 'Forming futures-ready public school educators grounded in pedagogy, science literacy, and inclusive instruction.',
    programs: [
      'Bachelor of Elementary Education',
      'Bachelor of Secondary Education (Math, Science, English, Filipino)',
      'Bachelor of Technology & Livelihood Education',
    ],
  },
  {
    code: 'CHAS',
    name: 'College of Health and Allied Sciences',
    level: 'undergraduate',
    campuses: 'Solcrest Main Campus',
    summary: 'Cultivating compassionate public health practitioners and community nursing advocates.',
    programs: [
      'BS in Nursing',
      'BS in Midwifery',
      'Community Health & Clinical Practicum Tracks',
    ],
  },
  {
    code: 'CCJE',
    name: 'College of Criminal Justice Education',
    level: 'undergraduate',
    campuses: 'Solcrest Main • Bayshore',
    summary: 'Developing disciplined public safety officers anchored in forensic science and rule of law.',
    programs: [
      'BS in Criminology',
      'BS in Industrial Security Management',
    ],
  },
  {
    code: 'CFNS',
    name: 'College of Fisheries and Natural Sciences',
    level: 'undergraduate',
    campuses: 'Bayshore Campus',
    summary: 'Safeguarding coastal marine biodiversity through public aquaculture research and food technology.',
    programs: [
      'BS in Fisheries',
      'BS in Marine Biology',
      'BS in Food Technology',
    ],
  },
  {
    code: 'CALSS',
    name: 'College of Arts, Literature and Social Sciences',
    level: 'undergraduate',
    campuses: 'Solcrest Main Campus',
    summary: 'Strengthening critical inquiry across communication, public administration, and humanities.',
    programs: [
      'BA in English Language Studies',
      'BS in Biology',
      'Bachelor of Public Administration',
    ],
  },
  {
    code: 'GSO',
    name: 'Graduate School Office',
    level: 'graduate',
    campuses: 'Solcrest Main Campus',
    summary: 'Accessible public postgraduate degrees in educational management, governance, and applied science.',
    programs: [
      'Doctor of Philosophy in Educational Management',
      'Master of Arts in Education',
      'Master in Public Administration',
      'Master of Science in Agriculture',
    ],
  },
];

export function getCollegeFullLabel(code: string): string {
  if (code === 'ALL') return 'All Colleges';
  const found = SUNN_COLLEGES.find((c) => c.code === code);
  return found ? `${found.name} (${found.code})` : code;
}

export interface SunnNewsItem {
  id: string;
  category: 'Announcements' | 'Academics' | 'Research' | 'BAC Notices';
  date: string;
  title: string;
  excerpt: string;
  featured?: boolean;
}

export const SUNN_NEWS_ITEMS: SunnNewsItem[] = [
  {
    id: 'n1',
    category: 'Announcements',
    date: 'August 1, 2026',
    title: 'Welcome Home, Solcrest Scholars: 1st Semester AY 2026–2027 Public Online Enrollment Now Open',
    excerpt:
      'All incoming first-year qualifiers and continuing public university students across Solcrest Main, Bayshore, Highland, and Eastview campuses may now complete clearance, advising, and COR validation online.',
    featured: true,
  },
  {
    id: 'n2',
    category: 'Academics',
    date: 'July 26, 2026',
    title: 'SPSU Achieves High National Passing Rates in Nursing, Criminology & Teacher Licensure Exams',
    excerpt:
      'The Office of the University President congratulates our newest licensed public university graduates from CHAS, CCJE, and COED for exceeding national board averages.',
  },
  {
    id: 'n3',
    category: 'Research',
    date: 'July 19, 2026',
    title: 'Solcrest Regional Innovation & Public Agriculture Symposium Opens Call for Papers',
    excerpt:
      'Faculty researchers and undergraduate scholars are invited to submit abstracts on sustainable fisheries, climate-smart agronomy, and community resilience.',
  },
  {
    id: 'n4',
    category: 'BAC Notices',
    date: 'July 14, 2026',
    title: 'Public Invitation to Bid: Upgrade of Campus Fiber Backbone & CICTE Computing Laboratories',
    excerpt:
      'Bids and Awards Committee public procurement notice for Phase II Digital Campus Infrastructure under the FY 2026 General Appropriations Act.',
  },
];

export const SUNN_CAMPUSES = [
  {
    name: 'Solcrest Main Campus',
    tag: 'Principal Public Seat',
    address: 'Rizal Ave., Solcrest City 6122, Republic of the Philippines',
    focus: 'Public Administration, CICTE, CHAS, CBM, COED, CALSS, CCJE, CAAS & Graduate School',
  },
  {
    name: 'Bayshore Campus',
    tag: 'Marine & Fisheries Hub',
    address: 'Coastal Road, Bayshore District, Solcrest City',
    focus: 'College of Fisheries and Natural Sciences & Public Marine Sanctuary Research Station',
  },
  {
    name: 'Highland Campus',
    tag: 'Regional Public Campus',
    address: 'National Highway, Highland Municipality',
    focus: 'Agriculture, Public Teacher Education, and Business & Hospitality Programs',
  },
  {
    name: 'Eastview Campus',
    tag: 'Extension Public Campus',
    address: 'Barangay Eastview, Eastern District',
    focus: 'Upland Agriculture, Agribusiness & Public Community Extension Programs',
  },
];

export const BRIGHT_VALUES = [
  { letter: 'B', word: 'Balance', desc: 'Harmonizing academic rigor with student well-being and public stewardship.' },
  { letter: 'R', word: 'Resilience', desc: 'Building adaptive, futures-ready public communities across our region.' },
  { letter: 'I', word: 'Integrity', desc: 'Upholding transparent public governance, ethics, and civic accountability.' },
  { letter: 'G', word: 'Gender-Responsiveness', desc: 'Ensuring safe, inclusive, and equitable spaces for every Solcrest Scholar.' },
  { letter: 'H', word: 'Honesty', desc: 'Practicing truth and scholarly rigor in public instruction and research.' },
  { letter: 'T', word: 'Technovation', desc: 'Harnessing open science and technology to solve real community challenges.' },
];

export const SCHOLARSHIP_OPTIONS = [
  {
    id: 'unifast',
    name: 'UniFAST Free Higher Education (RA 10931)',
    badge: '-100% Free Tuition & Fees',
    description: 'Universal Access to Quality Tertiary Education Act subsidy covering 100% of tuition and mandatory school fees (₱0.00 balance) for eligible public university undergraduates.',
    isFullTuition: true,
    amount: 0,
  },
  {
    id: 'ched',
    name: 'CHED Tertiary Education Subsidy (TES)',
    badge: '-₱10,000.00',
    description: 'CHED-UniFAST grant supporting miscellaneous and academic stipends.',
    isFullTuition: false,
    amount: 10000,
  },
  {
    id: 'dost',
    name: 'DOST-SEI S&T Undergraduate Scholarship',
    badge: '-₱20,000.00',
    description: 'Priority Science & Technology tuition and laboratory allowance.',
    isFullTuition: false,
    amount: 20000,
  },
];

export const FRESHMAN_COURSES: FreshmanCourse[] = [
  { code: 'IS 101', title: 'Fundamentals of Information Systems', units: 3.0, day: 'MWF', time: '8:00 AM', sched: 'MWF 8:00–9:00 AM', room: 'CICTE-301' },
  { code: 'CC 102', title: 'Computer Programming 1 (Lab)', units: 3.0, day: 'TTh', time: '9:00 AM', sched: 'TTh 9:00–11:30 AM', room: 'Lab-B2' },
  { code: 'MATH 101', title: 'Mathematics in the Modern World', units: 3.0, day: 'MWF', time: '10:00 AM', sched: 'MWF 10:00–11:00 AM', room: 'AB-204' },
  { code: 'GE 101', title: 'Purposive Communication', units: 3.0, day: 'TTh', time: '1:00 PM', sched: 'TTh 1:00–2:30 PM', room: 'HB-112' },
  { code: 'GE 102', title: 'Understanding the Self', units: 3.0, day: 'MWF', time: '1:00 PM', sched: 'MWF 1:00–2:00 PM', room: 'HB-205' },
  { code: 'NSTP 1', title: 'Civic Welfare Training Service 1', units: 3.0, day: 'Sat', time: '8:00 AM', sched: 'Sat 8:00–11:00 AM', room: 'Oval-A' },
  { code: 'PATHFIT 1', title: 'Movement Competency Training', units: 3.0, day: 'TTh', time: '3:00 PM', sched: 'TTh 3:00–4:30 PM', room: 'SPSU Public Gym' },
];

export const INITIAL_CONTINUING_COURSES: ContinuingCourse[] = [
  {
    code: 'IS 301',
    title: 'Enterprise Architecture & Systems Design',
    category: 'core',
    prereq: 'Passed IS 201',
    eligible: true,
    units: 3.0,
    selectedSection: 0,
    sections: [
      { label: 'Sec A • MWF 9:00–10:00 AM', day: 'MWF', time: '9:00 AM', startMinutes: 540, endMinutes: 600, room: 'CICTE-304', slots: '12/40' },
      { label: 'Sec B • TTh 9:00–10:30 AM', day: 'TTh', time: '9:00 AM', startMinutes: 540, endMinutes: 630, room: 'CICTE-302', slots: '8/40' },
    ],
    enlisted: true,
  },
  {
    code: 'CC 302',
    title: 'Operating Systems & Cloud Infrastructure',
    category: 'core',
    prereq: 'Passed CC 202',
    eligible: true,
    units: 3.0,
    selectedSection: 0,
    sections: [
      { label: 'Sec A • TTh 10:30–12:00 PM', day: 'TTh', time: '10:30 AM', startMinutes: 630, endMinutes: 720, room: 'Lab-A1', slots: '18/35' },
      { label: 'Sec B • MWF 11:00–12:00 PM', day: 'MWF', time: '11:00 AM', startMinutes: 660, endMinutes: 720, room: 'Lab-A2', slots: '5/35' },
    ],
    enlisted: true,
  },
  {
    code: 'IS 303',
    title: 'Software Engineering 1',
    category: 'core',
    prereq: 'Passed CC 204',
    eligible: true,
    units: 3.0,
    selectedSection: 0,
    sections: [
      { label: 'Sec B • MWF 1:00–2:00 PM', day: 'MWF', time: '1:00 PM', startMinutes: 780, endMinutes: 840, room: 'CICTE-202', slots: '22/40' },
      { label: 'Sec C • TTh 1:30–3:00 PM', day: 'TTh', time: '1:30 PM', startMinutes: 810, endMinutes: 900, room: 'CICTE-204', slots: '11/40' },
    ],
    enlisted: true,
  },
  {
    code: 'IS 304',
    title: 'Database Management Systems',
    category: 'core',
    prereq: 'Passed IS 201',
    eligible: true,
    units: 3.0,
    selectedSection: 0,
    sections: [
      { label: 'Sec A • TTh 1:30–3:00 PM', day: 'TTh', time: '1:30 PM', startMinutes: 810, endMinutes: 900, room: 'Lab-B1', slots: '14/35' },
      { label: 'Sec B • MWF 2:00–3:00 PM', day: 'MWF', time: '2:00 PM', startMinutes: 840, endMinutes: 900, room: 'Lab-B3', slots: '9/35' },
    ],
    enlisted: true,
  },
  {
    code: 'IS 310',
    title: 'Applied Data Analytics Elective',
    category: 'core',
    prereq: 'Passed MATH 201',
    eligible: true,
    units: 3.0,
    selectedSection: 0,
    sections: [
      { label: 'Sec A • Sat 9:00–12:00 PM', day: 'Sat', time: '9:00 AM', startMinutes: 540, endMinutes: 720, room: 'CICTE-401', slots: '9/30' },
    ],
    enlisted: false,
  },
  {
    code: 'GE 301',
    title: 'Technopreneurship & Innovation',
    category: 'ge',
    prereq: 'None',
    eligible: true,
    units: 3.0,
    selectedSection: 0,
    sections: [
      { label: 'Sec C • MWF 3:00–4:00 PM', day: 'MWF', time: '3:00 PM', startMinutes: 900, endMinutes: 960, room: 'CBM-105', slots: '27/45' },
    ],
    enlisted: false,
  },
  {
    code: 'IS 401',
    title: 'Capstone Project & Research 1',
    category: 'core',
    prereq: 'Needs IS 303',
    eligible: false,
    units: 3.0,
    selectedSection: 0,
    sections: [
      { label: 'Sec A • Sat 1:00–4:00 PM', day: 'Sat', time: '1:00 PM', startMinutes: 780, endMinutes: 960, room: 'CICTE-405', slots: '15/25' },
    ],
    enlisted: false,
  },
];

export const STEPS_META: Record<StudentType, StepMeta[]> = {
  freshman: [
    { id: 1, short: 'Admissions', full: 'Admissions & Docs', cta: 'Confirm & Proceed to Advising' },
    { id: 2, short: 'Block Section', full: 'Block Section Schedule', cta: 'Verify Free Tuition (RA 10931)' },
    { id: 3, short: 'Free Tuition', full: 'Verify Free Tuition (RA 10931)', cta: 'Confirm Coverage & Proceed to Validation' },
    { id: 4, short: 'Validation', full: 'Validation & Settlement', cta: 'Proceed to Official COR' },
    { id: 5, short: 'Official COR', full: 'Certificate of Registration', cta: 'Proceed to Student ID & IT Setup' },
    { id: 6, short: 'ID & IT Setup', full: 'Student ID & IT Activation', cta: 'Continue to Post-Enrollment Checklist' },
    { id: 7, short: 'Onboarding', full: 'Post-Enrollment Checklist', cta: 'Return to SPSU Homepage' },
  ],
  continuing: [
    { id: 1, short: 'Clearance', full: 'Clearance & Grades Check', cta: 'Proceed to Course Enlistment' },
    { id: 2, short: 'Enlistment', full: 'Course Enlistment', cta: 'Lock Enlistment & Verify Free Tuition' },
    { id: 3, short: 'Free Tuition', full: 'Verify Free Tuition (RA 10931)', cta: 'Confirm Coverage & Proceed to Validation' },
    { id: 4, short: 'Validation', full: 'Validation & Settlement', cta: 'Proceed to Official COR' },
    { id: 5, short: 'Official COR', full: 'Certificate of Registration', cta: 'Proceed to Student ID & IT Setup' },
    { id: 6, short: 'ID & IT Setup', full: 'ID Validation & IT Access', cta: 'Continue to Post-Enrollment Checklist' },
    { id: 7, short: 'Checklist', full: 'Post-Enrollment Checklist', cta: 'Return to SPSU Homepage' },
  ],
};

export const DEFAULT_LANDING_CMS: LandingCmsConfig = {
  enrollmentOpen: true,
  termBadge: '1st Semester, AY 2026–2027 • Public State University Enrollment Open',
  heroTitle: 'Tuition-free, inclusive, and futures-ready public higher education for all.',
  heroDesc:
    'Welcome, Solcrest Scholars. Access the official Solcrest Public State University (SPSU) public school portal for admissions, online course enlistment, RA 10931 Free Higher Education assessment, LandBank Link.Biz validation, and QR-verified COR issuance.',
  ctaFreshman: 'Start Freshman Enrollment',
  ctaContinuing: 'Continuing Student Enlistment',
  showFreshmanCard: true,
  freshmanSub: 'For admitted first-year public university qualifiers across Solcrest Main, Bayshore, Highland, and Eastview campuses.',
  showContinuingCard: true,
  continuingSub: 'For returning SPSU students advancing to 2nd, 3rd, or 4th Year standing via SIAS Online.',
  hotline: '(034) 488-0192',
  email: 'registrar@solcrest.edu.ph',
  hours: 'Mon–Fri, 8:00 AM – 5:00 PM',
  dates: [
    { id: 'd1', label: 'Freshmen Document Submission & Advising', date: 'Aug 3 – Aug 10, 2026' },
    { id: 'd2', label: 'Continuing Student SIAS Enlistment', date: 'Aug 5 – Aug 14, 2026' },
    { id: 'd3', label: 'Solcrest Scholars Freshmen Orientation & Campus Tour', date: 'Aug 20, 2026' },
    { id: 'd4', label: 'First Day of Classes (All Public Campuses)', date: 'Aug 24, 2026', highlight: true },
  ],
};

export const INITIAL_PORTAL_STATE: EnrollmentPortalState = {
  studentType: 'freshman',
  academicTerm: '2026-1',
  currentStep: 1,
  maxReachedStep: 7,
  freshmanDocs: [
    {
      id: 'form138',
      title: 'Form 138 (SHS Report Card)',
      subtitle: 'Signed by School Principal',
      status: 'Uploaded',
      filename: 'Form138_Mendoza_C.pdf',
    },
    {
      id: 'psa',
      title: 'PSA Birth Certificate',
      subtitle: 'Official security paper copy',
      status: 'Uploaded',
      filename: 'PSA_BirthCert_2026.pdf',
    },
    {
      id: 'gmc',
      title: 'Certificate of Good Moral',
      subtitle: 'Issued within last 6 months',
      status: 'Required',
    },
    {
      id: 'medical',
      title: 'Medical & Dental Clearance',
      subtitle: 'SPSU Public University Health Services',
      status: 'Pending Review',
      note: 'Chest X-ray & CBC submitted Aug 02. Clinic validation completes within 24 hours; you may proceed to advising.',
    },
  ],
  courses: INITIAL_CONTINUING_COURSES,
  selectedScholarships: ['unifast'],
  voucherFilename: null,
  paymentPlan: 'full',
  orVerified: false,
  orReference: null,
  orFilename: null,
  paymentMethod: null,
  idPhotoUrl: null,
  activatedServices: {
    email: false,
    lms: false,
    wifi: false,
  },
  checklist: {
    orientationRsvp: true,
    kitClaimScheduled: false,
    pickupSlot: 'Aug 18, 2026 • 10:00 AM – 12:00 PM',
  },
};

export function formatPhp(amount: number, decimals = 2): string {
  return (
    '₱' +
    Math.max(0, amount).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

export function findCourseConflict(
  candidateCode: string,
  candidateSectionIndex: number,
  allCourses: ContinuingCourse[],
): string | null {
  const candidate = allCourses.find((c) => c.code === candidateCode);
  if (!candidate) return null;
  const candSec = candidate.sections[candidateSectionIndex] ?? candidate.sections[0];
  if (!candSec) return null;

  for (const other of allCourses) {
    if (!other.enlisted || other.code === candidateCode) continue;
    const otherSec = other.sections[other.selectedSection] ?? other.sections[0];
    if (!otherSec) continue;
    if (candSec.day !== otherSec.day) continue;
    const overlaps =
      candSec.startMinutes < otherSec.endMinutes &&
      otherSec.startMinutes < candSec.endMinutes;
    if (overlaps) {
      return `${other.code} (${otherSec.label.split('•')[1]?.trim() || otherSec.time})`;
    }
  }
  return null;
}

export interface NameParts {
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
}

const KNOWN_SUFFIXES = new Set([
  'jr',
  'jr.',
  'sr',
  'sr.',
  'ii',
  'iii',
  'iv',
  'v',
]);

export function composeFullName(parts: NameParts): string {
  const first = (parts.firstName || '').trim();
  const middle = (parts.middleName || '').trim();
  const last = (parts.lastName || '').trim();
  const suffix = (parts.suffix || '').trim();
  return [first, middle, last, suffix].filter(Boolean).join(' ');
}

export function formatFormalName(parts: Partial<NameParts>, fallbackFullName = ''): string {
  const first = (parts.firstName || '').trim();
  const middle = (parts.middleName || '').trim();
  const last = (parts.lastName || '').trim();
  const suffix = (parts.suffix || '').trim();
  if (!first || !last) return fallbackFullName;
  const middleInitial = middle ? `${middle.charAt(0).toUpperCase()}.` : '';
  const rightSide = [first, middleInitial].filter(Boolean).join(' ');
  const leftSide = [last, suffix].filter(Boolean).join(' ');
  return `${leftSide}, ${rightSide}`;
}

export function splitDisplayName(displayName?: string | null): NameParts {
  const raw = (displayName || '').trim().replace(/\s+/g, ' ');
  if (!raw) {
    return { firstName: '', middleName: '', lastName: '', suffix: '' };
  }
  const tokens = raw.split(' ');
  let suffix = '';
  if (tokens.length > 2 && KNOWN_SUFFIXES.has(tokens[tokens.length - 1].toLowerCase())) {
    suffix = tokens.pop() || '';
  }
  if (tokens.length === 1) {
    return { firstName: tokens[0], middleName: '', lastName: '', suffix };
  }
  if (tokens.length === 2) {
    return { firstName: tokens[0], middleName: '', lastName: tokens[1], suffix };
  }
  return {
    firstName: tokens[0],
    middleName: tokens.slice(1, -1).join(' '),
    lastName: tokens[tokens.length - 1],
    suffix,
  };
}

export const DEFAULT_ADMISSIONS_SCHEDULE: AdmissionsScheduleState = {
  banner: {
    published: true,
    headline: 'AY 2026–2027 Entrance Exam & Admissions Interview Eligibility Results Published',
    summary:
      'Qualified applicants for 1st Semester AY 2026–2027 may now check their eligibility status and assigned examination or panel interview schedule.',
    publishedAt: 'Aug 2, 2026 · 9:00 AM',
    highlightCategory: 'all',
  },
  slots: [
    {
      id: 'slot-exam-01',
      type: 'exam',
      date: '2026-08-06',
      timeSlot: '8:00 AM – 11:00 AM',
      campus: 'Solcrest Main Campus',
      venue: 'CICTE Testing Hall A (2nd Floor)',
      collegeCode: 'ALL',
      capacity: 45,
      notes: 'Bring Notice of Admission, valid school ID, and two #2 pencils.',
    },
    {
      id: 'slot-exam-02',
      type: 'exam',
      date: '2026-08-08',
      timeSlot: '1:00 PM – 4:00 PM',
      campus: 'Solcrest Main Campus',
      venue: 'Academic Hall Rooms 101–104',
      collegeCode: 'CICTE',
      capacity: 40,
      notes: 'Includes Mathematics & Computing Aptitude subtest.',
    },
    {
      id: 'slot-exam-03',
      type: 'exam',
      date: '2026-08-12',
      timeSlot: '8:00 AM – 11:00 AM',
      campus: 'Bayshore Campus',
      venue: 'CFNS Science Auditorium',
      collegeCode: 'CFNS',
      capacity: 35,
      notes: 'Open for Bayshore Marine & Fisheries qualifiers.',
    },
    {
      id: 'slot-int-01',
      type: 'interview',
      date: '2026-08-10',
      timeSlot: '9:00 AM – 12:00 PM',
      campus: 'Solcrest Main Campus',
      venue: 'CICTE Faculty Conference Room 302',
      collegeCode: 'CICTE',
      capacity: 20,
      notes: 'Departmental screening interview for BSIS, BSIT, and BSCS applicants.',
    },
    {
      id: 'slot-int-02',
      type: 'interview',
      date: '2026-08-13',
      timeSlot: '1:30 PM – 4:30 PM',
      campus: 'Solcrest Main Campus',
      venue: 'CHAS Clinical Assessment Suite',
      collegeCode: 'CHAS',
      capacity: 18,
      notes: 'Mandatory nursing and midwifery aptitude panel interview.',
    },
    {
      id: 'slot-int-03',
      type: 'interview',
      date: '2026-08-15',
      timeSlot: '9:00 AM – 12:00 PM',
      campus: 'Highland Campus',
      venue: 'Highland Admin Panel Room B',
      collegeCode: 'COED',
      capacity: 25,
      notes: 'Teaching demonstration and admissions interview for Education qualifiers.',
    },
  ],
  applicants: [
    {
      id: 'app-001',
      firstName: 'Camille',
      middleName: 'Reyes',
      lastName: 'Mendoza',
      suffix: '',
      fullName: 'Camille Reyes Mendoza',
      referenceNo: 'SPSU-2026-04182',
      campus: 'Solcrest Main Campus',
      collegeCode: 'CICTE',
      program: 'BS in Information Systems',
      eligibility: 'both',
      assignedExamSlotId: 'slot-exam-01',
      assignedInterviewSlotId: 'slot-int-01',
      status: 'published',
      remarks: 'Cleared for entrance exam and CICTE panel interview.',
      updatedAt: 'Aug 2, 2026',
    },
    {
      id: 'app-002',
      firstName: 'Rafael',
      middleName: 'Santos',
      lastName: 'Villanueva',
      suffix: 'Jr.',
      fullName: 'Rafael Santos Villanueva Jr.',
      referenceNo: 'SPSU-2026-04195',
      campus: 'Solcrest Main Campus',
      collegeCode: 'CICTE',
      program: 'BS in Computer Science',
      eligibility: 'both',
      assignedExamSlotId: 'slot-exam-02',
      assignedInterviewSlotId: 'slot-int-01',
      status: 'published',
      remarks: 'Bring SHS STEM transcript for computing panel.',
      updatedAt: 'Aug 2, 2026',
    },
    {
      id: 'app-003',
      firstName: 'Althea',
      middleName: 'Cruz',
      lastName: 'Bautista',
      suffix: '',
      fullName: 'Althea Cruz Bautista',
      referenceNo: 'SPSU-2026-04210',
      campus: 'Solcrest Main Campus',
      collegeCode: 'CHAS',
      program: 'BS in Nursing',
      eligibility: 'interview',
      assignedExamSlotId: null,
      assignedInterviewSlotId: 'slot-int-02',
      status: 'published',
      remarks: 'Passed initial exam batch; scheduled for CHAS clinical interview.',
      updatedAt: 'Aug 2, 2026',
    },
    {
      id: 'app-004',
      firstName: 'Miguel',
      middleName: 'Diaz',
      lastName: 'Navarro',
      suffix: '',
      fullName: 'Miguel Diaz Navarro',
      referenceNo: 'SPSU-2026-04224',
      campus: 'Bayshore Campus',
      collegeCode: 'CFNS',
      program: 'BS in Marine Biology',
      eligibility: 'exam',
      assignedExamSlotId: 'slot-exam-03',
      assignedInterviewSlotId: null,
      status: 'published',
      remarks: 'Report 30 minutes prior to Bayshore testing session.',
      updatedAt: 'Aug 2, 2026',
    },
    {
      id: 'app-005',
      firstName: 'Clarisse',
      middleName: 'Lim',
      lastName: 'Soriano',
      suffix: '',
      fullName: 'Clarisse Lim Soriano',
      referenceNo: 'SPSU-2026-04238',
      campus: 'Highland Campus',
      collegeCode: 'COED',
      program: 'Bachelor of Secondary Education (Math, Science, English, Filipino)',
      eligibility: 'both',
      assignedExamSlotId: 'slot-exam-01',
      assignedInterviewSlotId: 'slot-int-03',
      status: 'published',
      remarks: 'Prepare a 5-minute sample lesson outline for interview.',
      updatedAt: 'Aug 2, 2026',
    },
  ],
};


