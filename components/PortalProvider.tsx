'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from '@/lib/firebase';
import {
  DEFAULT_ADMISSIONS_SCHEDULE,
  DEFAULT_LANDING_CMS,
  INITIAL_PORTAL_STATE,
  LAB_FEE,
  MISC_FEE,
  SCHOLARSHIP_OPTIONS,
  TUITION_RATE_PER_UNIT,
  composeFullName,
  findCourseConflict,
  splitDisplayName,
} from '@/lib/portal-data';
import {
  AcademicTerm,
  AdmissionsScheduleState,
  EnrollmentPortalState,
  LandingCmsConfig,
  RegistrarTicket,
  StudentAccountProfile,
  StudentType,
  SunnCampusName,
  SunnCollegeCode,
  SunnYearLevel,
} from '@/lib/portal-types';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'warning' | 'error';
}

interface AdminAuthState {
  authenticated: boolean;
  email: string;
}

export interface StudentRegistrationInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  fullName?: string;
  phoneNumber?: string;
  studentType: StudentType;
  campus: SunnCampusName;
  collegeCode: SunnCollegeCode;
  program: string;
  yearLevel: SunnYearLevel;
}

export interface ContactRegistrationInput extends StudentRegistrationInput {
  email?: string;
  password: string;
}

interface PortalContextValue {
  hydrated: boolean;
  authReady: boolean;
  firebaseUser: User | null;
  studentProfile: StudentAccountProfile | null;
  profileLoading: boolean;
  registerStudentWithContact: (
    input: ContactRegistrationInput,
  ) => Promise<{ registeredContact: string }>;
  signInStudentWithContact: (
    contact: string,
    password: string,
  ) => Promise<StudentAccountProfile>;
  signInStudentWithGoogle: () => Promise<{ user: User; profile: StudentAccountProfile | null }>;
  registerStudentAccount: (
    input: StudentRegistrationInput,
    authenticatedUser?: User | null,
  ) => Promise<StudentAccountProfile>;
  updateStudentProfile: (patch: {
    firstName?: string;
    middleName?: string;
    lastName?: string;
    suffix?: string;
    phoneNumber?: string;
    campus?: SunnCampusName;
    collegeCode?: SunnCollegeCode;
    program?: string;
    yearLevel?: SunnYearLevel;
    photoDataUrl?: string | null;
  }) => Promise<StudentAccountProfile | null>;
  signOutStudent: () => Promise<void>;
  landingCms: LandingCmsConfig;
  publishLandingCms: (next: LandingCmsConfig) => void;
  resetLandingCms: () => LandingCmsConfig;
  admissionsSchedule: AdmissionsScheduleState;
  saveAdmissionsScheduleState: (
    next: AdmissionsScheduleState,
    toastMessage?: string,
  ) => Promise<AdmissionsScheduleState>;
  bookStudentScheduleSlot: (
    applicantId: string,
    slotId: string,
  ) => Promise<AdmissionsScheduleState>;
  resetAdmissionsSchedule: () => Promise<AdmissionsScheduleState>;
  portal: EnrollmentPortalState;
  setStudentType: (type: StudentType) => void;
  setAcademicTerm: (term: AcademicTerm) => void;
  goToStep: (step: number) => void;
  uploadFreshmanDoc: (docId: string, filename: string) => void;
  toggleCourseEnlistment: (code: string) => boolean;
  changeCourseSection: (code: string, sectionIndex: number) => boolean;
  toggleScholarship: (id: string) => void;
  attachVoucher: (filename: string) => void;
  setPaymentPlan: (plan: 'full' | 'installment') => void;
  verifyPayment: (method: string, reference: string, filename: string) => void;
  setIdPhotoUrl: (url: string) => void;
  activateService: (service: 'email' | 'lms' | 'wifi') => void;
  updateChecklist: (patch: Partial<EnrollmentPortalState['checklist']>) => void;
  resetPortal: () => void;
  enrolledUnits: number;
  tuitionFee: number;
  grossFees: number;
  scholarshipDiscount: number;
  netBalance: number;
  amountDueNow: number;
  adminAuth: AdminAuthState;
  signInAdmin: (email: string) => void;
  signOutAdmin: () => void;
  tickets: RegistrarTicket[];
  submitTicket: (
    subject: string,
    category: string,
    message: string,
    requesterName?: string,
  ) => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'warning' | 'error') => void;
  dismissToast: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

const CMS_STORAGE_KEY = 'spsu_landing_cms_v3';
const SCHEDULE_STORAGE_KEY = 'spsu_admissions_schedule_v1';
const PORTAL_STORAGE_KEY = 'spsu_portal_state_v3';
const ADMIN_STORAGE_KEY = 'spsu_admin_auth_v3';
const TICKETS_STORAGE_KEY = 'spsu_tickets_v3';

interface SanitizedStudentRegistrationInput extends StudentRegistrationInput {
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  fullName: string;
  phoneNumber: string;
}

function sanitizeRegistrationInput(
  input: StudentRegistrationInput,
): SanitizedStudentRegistrationInput {
  const firstName = (input.firstName || '').trim().slice(0, BLUEPRINT_LIMITS.namePartMax);
  const middleName = (input.middleName || '').trim().slice(0, BLUEPRINT_LIMITS.namePartMax);
  const lastName = (input.lastName || '').trim().slice(0, BLUEPRINT_LIMITS.namePartMax);
  const suffix = (input.suffix || '').trim().slice(0, BLUEPRINT_LIMITS.suffixMax);
  const fullName = composeFullName({ firstName, middleName, lastName, suffix }).slice(
    0,
    BLUEPRINT_LIMITS.fullNameMax,
  );
  const phoneNumber = (input.phoneNumber || '')
    .trim()
    .replace(/[^0-9+\-\s()]/g, '')
    .slice(0, BLUEPRINT_LIMITS.phoneNumberMax);
  const program = input.program.trim().slice(0, BLUEPRINT_LIMITS.programMax);

  if (firstName.length < BLUEPRINT_LIMITS.namePartMin) {
    throw new Error('Please enter your first name.');
  }
  if (lastName.length < BLUEPRINT_LIMITS.namePartMin) {
    throw new Error('Please enter your last name.');
  }
  if (fullName.length < BLUEPRINT_LIMITS.fullNameMin) {
    throw new Error('Please enter your complete legal first and last name.');
  }
  if (phoneNumber && !BLUEPRINT_LIMITS.phoneNumberPattern.test(phoneNumber)) {
    throw new Error('Please enter a valid cellphone number.');
  }
  if (program.length < BLUEPRINT_LIMITS.programMin) {
    throw new Error('Please select a valid degree program.');
  }

  return {
    firstName,
    middleName,
    lastName,
    suffix,
    fullName,
    phoneNumber,
    studentType: input.studentType,
    campus: input.campus,
    collegeCode: input.collegeCode,
    program,
    yearLevel: input.yearLevel,
  };
}

function generateSystemStudentId(studentType: StudentType): string {
  const buf = new Uint32Array(1);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(buf);
  } else {
    buf[0] = Math.floor(Math.random() * 90000);
  }
  const suffix = 10000 + (buf[0] % 90000);
  return studentType === 'freshman' ? `SPSU-2026-${suffix}` : `2026-${suffix}`;
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [contactToken, setContactToken] = useState<string | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentAccountProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [landingCms, setLandingCms] = useState<LandingCmsConfig>(DEFAULT_LANDING_CMS);
  const [admissionsSchedule, setAdmissionsSchedule] = useState<AdmissionsScheduleState>(
    DEFAULT_ADMISSIONS_SCHEDULE,
  );
  const [portal, setPortal] = useState<EnrollmentPortalState>(INITIAL_PORTAL_STATE);
  const [adminAuth, setAdminAuth] = useState<AdminAuthState>({
    authenticated: false,
    email: 'registrar.admin@solcrest.edu.ph',
  });
  const [tickets, setTickets] = useState<RegistrarTicket[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);

  const contactTokenRef = useRef<string | null>(null);
  const enrollmentDocExistsRef = useRef<Record<string, boolean>>({});
  const skipNextRemoteSaveRef = useRef(false);

  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedCms = window.localStorage.getItem(CMS_STORAGE_KEY);
        if (savedCms) {
          setLandingCms({ ...DEFAULT_LANDING_CMS, ...JSON.parse(savedCms) });
        }
        const savedSchedule = window.localStorage.getItem(SCHEDULE_STORAGE_KEY);
        if (savedSchedule) {
          const parsedSched = JSON.parse(savedSchedule) as Partial<AdmissionsScheduleState>;
          if (parsedSched.banner && Array.isArray(parsedSched.slots) && Array.isArray(parsedSched.applicants)) {
            setAdmissionsSchedule({
              banner: parsedSched.banner,
              slots: parsedSched.slots,
              applicants: parsedSched.applicants,
            });
          }
        }
        const savedPortal = window.localStorage.getItem(PORTAL_STORAGE_KEY);
        if (savedPortal) {
          const parsed = JSON.parse(savedPortal);
          setPortal({ ...INITIAL_PORTAL_STATE, ...parsed });
        }
        const savedAdmin = window.localStorage.getItem(ADMIN_STORAGE_KEY);
        if (savedAdmin) {
          setAdminAuth(JSON.parse(savedAdmin));
        }
        const savedTickets = window.localStorage.getItem(TICKETS_STORAGE_KEY);
        if (savedTickets) {
          setTickets(JSON.parse(savedTickets));
        }
      } catch {
        // Ignore storage read errors in restricted environments
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    void fetch('/api/admin-auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; email?: string } | null) => {
        if (!active || !data) return;
        const next: AdminAuthState = {
          authenticated: Boolean(data.authenticated),
          email: data.email || 'registrar.admin@solcrest.edu.ph',
        };
        setAdminAuth(next);
        try {
          window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage write errors
        }
        if (next.authenticated) {
          void fetch('/api/admissions-schedule', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((sched: AdmissionsScheduleState | null) => {
              if (active && sched && sched.banner && Array.isArray(sched.slots)) {
                setAdmissionsSchedule(sched);
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        // Keep cached admin auth state on transient offline errors
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetch('/api/cms', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LandingCmsConfig | null) => {
        if (!active || !data) return;
        const merged = { ...DEFAULT_LANDING_CMS, ...data };
        setLandingCms(merged);
        try {
          window.localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // Ignore storage write errors
        }
      })
      .catch(() => {
        // Keep cached or default CMS
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetch('/api/admissions-schedule', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AdmissionsScheduleState | null) => {
        if (!active || !data || !data.banner || !Array.isArray(data.slots)) return;
        setAdmissionsSchedule(data);
        try {
          window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(data));
        } catch {
          // Ignore storage write errors
        }
      })
      .catch(() => {
        // Keep cached or default schedule
      });
    return () => {
      active = false;
    };
  }, []);

  const loadStudentCloudData = useCallback(async (user: User) => {
    setProfileLoading(true);
    const profilePath = `students/${user.uid}`;
    try {
      const profileSnap = await getDoc(doc(db, 'students', user.uid));
      if (!profileSnap.exists()) {
        setStudentProfile(null);
        setProfileLoading(false);
        return null;
      }

      const data = profileSnap.data();
      const rawFullName = String(data.fullName || user.displayName || 'SPSU Student');
      const fallbackParts = splitDisplayName(rawFullName);
      const profile: StudentAccountProfile = {
        uid: user.uid,
        email: String(data.email || user.email || ''),
        phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : '',
        firstName: typeof data.firstName === 'string' && data.firstName ? data.firstName : fallbackParts.firstName,
        middleName: typeof data.middleName === 'string' ? data.middleName : (fallbackParts.middleName || ''),
        lastName: typeof data.lastName === 'string' && data.lastName ? data.lastName : fallbackParts.lastName,
        suffix: typeof data.suffix === 'string' ? data.suffix : (fallbackParts.suffix || ''),
        fullName: rawFullName,
        studentIdNumber: String(data.studentIdNumber || '2026-04182'),
        studentType: data.studentType === 'continuing' ? 'continuing' : 'freshman',
        campus: (data.campus as SunnCampusName) || 'Solcrest Main Campus',
        collegeCode: (data.collegeCode as SunnCollegeCode) || 'CICTE',
        program: String(data.program || 'BS in Information Systems'),
        yearLevel: (data.yearLevel as SunnYearLevel) || '1st Year',
        photoURL: user.photoURL,
        authProvider: 'google',
      };
      setStudentProfile(profile);

      const termId: AcademicTerm = '2026-1';
      const enrollPath = `students/${user.uid}/enrollments/${termId}`;
      try {
        const enrollSnap = await getDoc(doc(db, 'students', user.uid, 'enrollments', termId));
        if (enrollSnap.exists()) {
          enrollmentDocExistsRef.current[`${user.uid}:${termId}`] = true;
          const e = enrollSnap.data();
          const enlistedCodes = Array.isArray(e.enlistedCourseCodes)
            ? (e.enlistedCourseCodes as string[])
            : null;
          skipNextRemoteSaveRef.current = true;
          setPortal((prev) => ({
            ...prev,
            studentType: e.studentType === 'continuing' ? 'continuing' : profile.studentType,
            academicTerm: termId,
            currentStep: typeof e.currentStep === 'number' ? e.currentStep : prev.currentStep,
            maxReachedStep:
              typeof e.maxReachedStep === 'number' ? e.maxReachedStep : prev.maxReachedStep,
            courses: enlistedCodes
              ? prev.courses.map((c) => ({ ...c, enlisted: enlistedCodes.includes(c.code) }))
              : prev.courses,
            selectedScholarships: Array.isArray(e.selectedScholarships)
              ? (e.selectedScholarships as string[])
              : prev.selectedScholarships,
            paymentPlan: e.paymentPlan === 'installment' ? 'installment' : 'full',
            orVerified: Boolean(e.orVerified),
            orReference: typeof e.orReference === 'string' && e.orReference ? e.orReference : null,
            paymentMethod:
              typeof e.paymentMethod === 'string' && e.paymentMethod ? e.paymentMethod : null,
            checklist: {
              orientationRsvp:
                typeof e.orientationRsvp === 'boolean'
                  ? e.orientationRsvp
                  : prev.checklist.orientationRsvp,
              kitClaimScheduled:
                typeof e.kitClaimScheduled === 'boolean'
                  ? e.kitClaimScheduled
                  : prev.checklist.kitClaimScheduled,
              pickupSlot:
                typeof e.pickupSlot === 'string' && e.pickupSlot
                  ? e.pickupSlot
                  : prev.checklist.pickupSlot,
            },
          }));
        } else {
          skipNextRemoteSaveRef.current = true;
          setPortal((prev) => ({ ...prev, studentType: profile.studentType }));
        }
      } catch (enrollErr) {
        handleFirestoreError(enrollErr, OperationType.GET, enrollPath);
      }

      const ticketsPath = 'registrarTickets';
      try {
        const q = query(
          collection(db, ticketsPath),
          where('uid', '==', user.uid),
          limit(20),
        );
        const ticketSnaps = await getDocs(q);
        if (!ticketSnaps.empty) {
          const cloudTickets: RegistrarTicket[] = ticketSnaps.docs.map((d) => {
            const t = d.data();
            return {
              id: d.id,
              subject: String(t.subject || ''),
              category: String(t.category || 'Registrar Inquiry'),
              message: String(t.message || ''),
              status: t.status === 'resolved' ? 'resolved' : 'open',
              createdAt:
                t.createdAt && typeof t.createdAt.toDate === 'function'
                  ? t.createdAt.toDate().toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Synced',
            };
          });
          setTickets(cloudTickets);
        }
      } catch (ticketErr) {
        handleFirestoreError(ticketErr, OperationType.LIST, ticketsPath);
      }

      setProfileLoading(false);

      void user
        .getIdToken()
        .then((idToken) =>
          fetch('/api/student-auth/google-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              idToken,
              profileInput: {
                firstName: profile.firstName,
                middleName: profile.middleName,
                lastName: profile.lastName,
                suffix: profile.suffix,
                phoneNumber: profile.phoneNumber,
                studentType: profile.studentType,
                campus: profile.campus,
                collegeCode: profile.collegeCode,
                program: profile.program,
                yearLevel: profile.yearLevel,
                studentIdNumber: profile.studentIdNumber,
              },
            }),
          }),
        )
        .then((res) => (res.ok ? res.json() : null))
        .then((synced: { synced?: boolean; token?: string } | null) => {
          if (synced?.synced && synced.token) {
            contactTokenRef.current = synced.token;
            setContactToken(synced.token);
          }
        })
        .catch(() => {
          // Non-blocking Supabase mirror
        });

      return profile;
    } catch (error) {
      setProfileLoading(false);
      handleFirestoreError(error, OperationType.GET, profilePath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        contactTokenRef.current = null;
        setContactToken(null);
        void loadStudentCloudData(user).catch((err) => {
          console.error('Failed to load student profile:', err);
        });
      } else if (!contactTokenRef.current) {
        setStudentProfile(null);
        setProfileLoading(false);
      }
    });
    return unsubscribe;
  }, [loadStudentCloudData]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(portal));
    } catch {
      // Ignore storage write errors
    }
  }, [hydrated, portal]);

  useEffect(() => {
    if (!studentProfile) return;
    if (skipNextRemoteSaveRef.current) {
      skipNextRemoteSaveRef.current = false;
      return;
    }

    const enlistedCourseCodes = portal.courses
      .filter((c) => c.enlisted)
      .map((c) => c.code)
      .slice(0, BLUEPRINT_LIMITS.enlistedMax);
    const selectedScholarships = portal.selectedScholarships
      .filter((s) => s === 'unifast' || s === 'ched' || s === 'dost')
      .slice(0, BLUEPRINT_LIMITS.scholarshipsMax);

    const commonFields = {
      studentType: portal.studentType,
      currentStep: Math.max(1, Math.min(7, portal.currentStep)),
      maxReachedStep: Math.max(1, Math.min(7, portal.maxReachedStep)),
      enlistedCourseCodes,
      selectedScholarships,
      paymentPlan: portal.paymentPlan,
      orVerified: Boolean(portal.orVerified),
      orReference: (portal.orReference || '').slice(0, 64),
      paymentMethod: (portal.paymentMethod || '').slice(0, 64),
      orientationRsvp: Boolean(portal.checklist.orientationRsvp),
      kitClaimScheduled: Boolean(portal.checklist.kitClaimScheduled),
      pickupSlot: (portal.checklist.pickupSlot || '').slice(0, 80),
    };

    const timers: number[] = [];

    if (contactToken) {
      const tokenSnapshot = contactToken;
      timers.push(
        window.setTimeout(() => {
          void fetch('/api/student-auth/me', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${tokenSnapshot}`,
            },
            body: JSON.stringify({
              termId: portal.academicTerm,
              ...commonFields,
            }),
          }).catch((err) => {
            console.error('Supabase session sync error:', err);
          });
        }, 1200),
      );
    }

    if (authReady && firebaseUser) {
      const uid = firebaseUser.uid;
      const termId = portal.academicTerm;
      const key = `${uid}:${termId}`;
      timers.push(
        window.setTimeout(() => {
          const enrollRef = doc(db, 'students', uid, 'enrollments', termId);
          const enrollPath = `students/${uid}/enrollments/${termId}`;
          const payload = {
            ...commonFields,
            updatedAt: serverTimestamp(),
          };

          const runSync = async () => {
            try {
              if (enrollmentDocExistsRef.current[key]) {
                await updateDoc(enrollRef, payload);
              } else {
                const snap = await getDoc(enrollRef);
                if (snap.exists()) {
                  enrollmentDocExistsRef.current[key] = true;
                  await updateDoc(enrollRef, payload);
                } else {
                  await setDoc(enrollRef, {
                    uid,
                    termId,
                    ...payload,
                    createdAt: serverTimestamp(),
                  });
                  enrollmentDocExistsRef.current[key] = true;
                }
              }
            } catch (error) {
              handleFirestoreError(error, OperationType.WRITE, enrollPath);
            }
          };

          void runSync().catch((err) => {
            console.error('Enrollment cloud sync error:', err);
          });
        }, 1200),
      );
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [authReady, firebaseUser, contactToken, studentProfile, portal]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'warning' | 'error' = 'success') => {
      setToast({ id: Date.now(), message, tone });
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const registerStudentWithContact = useCallback(
    async (input: ContactRegistrationInput): Promise<{ registeredContact: string }> => {
      const clean = sanitizeRegistrationInput(input);
      const res = await fetch('/api/student-auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...clean,
          email: (input.email || '').trim(),
          password: input.password,
        }),
      });
      const data = (await res.json()) as { registeredContact?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to create student account.');
      }
      showToast('Account created! Sign in with your contact info to reveal your SPSU Student ID.');
      return { registeredContact: data.registeredContact || '' };
    },
    [showToast],
  );

  const signInStudentWithContact = useCallback(
    async (contact: string, password: string): Promise<StudentAccountProfile> => {
      const res = await fetch('/api/student-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contact: contact.trim(), password }),
      });
      const data = (await res.json()) as {
        token?: string;
        profile?: StudentAccountProfile;
        enrollment?: {
          studentType?: StudentType;
          currentStep?: number;
          maxReachedStep?: number;
          enlistedCourseCodes?: string[];
          selectedScholarships?: string[];
          paymentPlan?: 'full' | 'installment';
          orVerified?: boolean;
          orReference?: string;
          paymentMethod?: string;
          orientationRsvp?: boolean;
          kitClaimScheduled?: boolean;
          pickupSlot?: string;
        } | null;
        tickets?: RegistrarTicket[];
        error?: string;
      };

      if (!res.ok || !data.token || !data.profile) {
        throw new Error(data.error || 'Invalid contact information or password.');
      }

      if (auth.currentUser) {
        await firebaseSignOut(auth);
        setFirebaseUser(null);
      }

      contactTokenRef.current = data.token;
      setContactToken(data.token);
      setStudentProfile({ ...data.profile, authProvider: 'contact' });

      if (data.enrollment) {
        const e = data.enrollment;
        const enlistedCodes = Array.isArray(e.enlistedCourseCodes)
          ? e.enlistedCourseCodes
          : null;
        skipNextRemoteSaveRef.current = true;
        setPortal((prev) => ({
          ...prev,
          studentType: e.studentType === 'continuing' ? 'continuing' : data.profile!.studentType,
          academicTerm: '2026-1',
          currentStep: typeof e.currentStep === 'number' ? e.currentStep : prev.currentStep,
          maxReachedStep:
            typeof e.maxReachedStep === 'number' ? e.maxReachedStep : prev.maxReachedStep,
          courses: enlistedCodes
            ? prev.courses.map((c) => ({ ...c, enlisted: enlistedCodes.includes(c.code) }))
            : prev.courses,
          selectedScholarships: Array.isArray(e.selectedScholarships)
            ? e.selectedScholarships
            : prev.selectedScholarships,
          paymentPlan: e.paymentPlan === 'installment' ? 'installment' : 'full',
          orVerified: Boolean(e.orVerified),
          orReference: e.orReference || null,
          paymentMethod: e.paymentMethod || null,
          checklist: {
            orientationRsvp:
              typeof e.orientationRsvp === 'boolean'
                ? e.orientationRsvp
                : prev.checklist.orientationRsvp,
            kitClaimScheduled:
              typeof e.kitClaimScheduled === 'boolean'
                ? e.kitClaimScheduled
                : prev.checklist.kitClaimScheduled,
            pickupSlot: e.pickupSlot || prev.checklist.pickupSlot,
          },
        }));
      } else {
        skipNextRemoteSaveRef.current = true;
        setPortal((prev) => ({ ...prev, studentType: data.profile!.studentType }));
      }

      if (Array.isArray(data.tickets) && data.tickets.length > 0) {
        setTickets(data.tickets);
      }

      showToast(`Signed in as ${data.profile.fullName}. Your SPSU Student ID is ready.`);
      return data.profile;
    },
    [showToast],
  );

  const signInStudentWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    contactTokenRef.current = null;
    setContactToken(null);
    setFirebaseUser(user);
    const profile = await loadStudentCloudData(user);
    return { user, profile };
  }, [loadStudentCloudData]);

  const registerStudentAccount = useCallback(
    async (
      input: StudentRegistrationInput,
      authenticatedUser?: User | null,
    ): Promise<StudentAccountProfile> => {
      const clean = sanitizeRegistrationInput(input);
      let user = authenticatedUser ?? auth.currentUser;
      if (!user) {
        const result = await signInWithPopup(auth, googleProvider);
        user = result.user;
        setFirebaseUser(user);
      }

      const email = (user.email || '').trim().slice(0, 150);
      if (!email) {
        throw new Error('Your Google account did not provide a verified email address.');
      }

      const generatedId = generateSystemStudentId(clean.studentType);
      const studentRef = doc(db, 'students', user.uid);
      const termId: AcademicTerm = '2026-1';
      const enrollRef = doc(db, 'students', user.uid, 'enrollments', termId);
      const batch = writeBatch(db);

      const profileDoc = {
        uid: user.uid,
        email,
        phoneNumber: clean.phoneNumber || '',
        firstName: clean.firstName,
        middleName: clean.middleName,
        lastName: clean.lastName,
        suffix: clean.suffix,
        fullName: clean.fullName,
        studentIdNumber: generatedId,
        studentType: clean.studentType,
        campus: clean.campus,
        collegeCode: clean.collegeCode,
        program: clean.program,
        yearLevel: clean.yearLevel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const initialEnlisted = INITIAL_PORTAL_STATE.courses
        .filter((c) => c.enlisted)
        .map((c) => c.code);

      const enrollmentDoc = {
        uid: user.uid,
        termId,
        studentType: clean.studentType,
        currentStep: 1,
        maxReachedStep: 7,
        enlistedCourseCodes: initialEnlisted,
        selectedScholarships: ['unifast'],
        paymentPlan: 'full',
        orVerified: false,
        orReference: '',
        paymentMethod: '',
        orientationRsvp: true,
        kitClaimScheduled: false,
        pickupSlot: INITIAL_PORTAL_STATE.checklist.pickupSlot,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      batch.set(studentRef, profileDoc);
      batch.set(enrollRef, enrollmentDoc);

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `students/${user.uid}`);
      }

      enrollmentDocExistsRef.current[`${user.uid}:${termId}`] = true;
      const createdProfile: StudentAccountProfile = {
        uid: user.uid,
        email,
        phoneNumber: clean.phoneNumber || '',
        firstName: clean.firstName,
        middleName: clean.middleName,
        lastName: clean.lastName,
        suffix: clean.suffix,
        fullName: clean.fullName,
        studentIdNumber: generatedId,
        studentType: clean.studentType,
        campus: clean.campus,
        collegeCode: clean.collegeCode,
        program: clean.program,
        yearLevel: clean.yearLevel,
        photoURL: user.photoURL,
        authProvider: 'google',
      };
      setStudentProfile(createdProfile);
      skipNextRemoteSaveRef.current = true;
      setPortal((prev) => ({
        ...prev,
        studentType: clean.studentType,
        academicTerm: termId,
        currentStep: 1,
      }));

      void user
        .getIdToken()
        .then((idToken) =>
          fetch('/api/student-auth/google-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              idToken,
              profileInput: {
                firstName: clean.firstName,
                middleName: clean.middleName,
                lastName: clean.lastName,
                suffix: clean.suffix,
                phoneNumber: clean.phoneNumber || '',
                studentType: clean.studentType,
                campus: clean.campus,
                collegeCode: clean.collegeCode,
                program: clean.program,
                yearLevel: clean.yearLevel,
                studentIdNumber: generatedId,
              },
            }),
          }),
        )
        .then((res) => (res.ok ? res.json() : null))
        .then((synced: { synced?: boolean; token?: string } | null) => {
          if (synced?.synced && synced.token) {
            contactTokenRef.current = synced.token;
            setContactToken(synced.token);
          }
        })
        .catch(() => {
          // Non-blocking Supabase mirror
        });

      showToast(`Welcome to Solcrest Public State University, ${clean.fullName}! Your Student ID is ready.`);
      return createdProfile;
    },
    [showToast],
  );

  const updateStudentProfile = useCallback(
    async (patch: {
      firstName?: string;
      middleName?: string;
      lastName?: string;
      suffix?: string;
      phoneNumber?: string;
      campus?: SunnCampusName;
      collegeCode?: SunnCollegeCode;
      program?: string;
      yearLevel?: SunnYearLevel;
      photoDataUrl?: string | null;
    }): Promise<StudentAccountProfile | null> => {
      if (!studentProfile) return null;

      if (patch.photoDataUrl !== undefined) {
        setPortal((prev) => ({ ...prev, idPhotoUrl: patch.photoDataUrl ?? null }));
      }

      const token = contactTokenRef.current;
      if (token) {
        const res = await fetch('/api/student-auth/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            firstName: patch.firstName,
            middleName: patch.middleName,
            lastName: patch.lastName,
            suffix: patch.suffix,
            phoneNumber: patch.phoneNumber,
            campus: patch.campus,
            collegeCode: patch.collegeCode,
            program: patch.program,
            yearLevel: patch.yearLevel,
          }),
        });
        const data = (await res.json()) as { profile?: StudentAccountProfile; error?: string };
        if (!res.ok || !data.profile) {
          throw new Error(data.error || 'Unable to update student profile.');
        }
        const merged: StudentAccountProfile = {
          ...data.profile,
          photoURL:
            patch.photoDataUrl !== undefined
              ? patch.photoDataUrl
              : studentProfile.photoURL,
          authProvider: studentProfile.authProvider,
        };
        setStudentProfile(merged);
        showToast('Student profile customization saved.');
        return merged;
      }

      const nextFirst = patch.firstName?.trim() || studentProfile.firstName;
      const nextMiddle =
        patch.middleName !== undefined ? patch.middleName.trim() : studentProfile.middleName;
      const nextLast = patch.lastName?.trim() || studentProfile.lastName;
      const nextSuffix =
        patch.suffix !== undefined ? patch.suffix.trim() : studentProfile.suffix;
      const nextProfile: StudentAccountProfile = {
        ...studentProfile,
        firstName: nextFirst,
        middleName: nextMiddle,
        lastName: nextLast,
        suffix: nextSuffix,
        fullName: composeFullName({
          firstName: nextFirst,
          middleName: nextMiddle,
          lastName: nextLast,
          suffix: nextSuffix,
        }),
        phoneNumber:
          patch.phoneNumber !== undefined
            ? patch.phoneNumber.trim()
            : studentProfile.phoneNumber,
        campus: patch.campus ?? studentProfile.campus,
        collegeCode: patch.collegeCode ?? studentProfile.collegeCode,
        program: patch.program ?? studentProfile.program,
        yearLevel: patch.yearLevel ?? studentProfile.yearLevel,
        photoURL:
          patch.photoDataUrl !== undefined ? patch.photoDataUrl : studentProfile.photoURL,
      };
      setStudentProfile(nextProfile);
      showToast('Student profile customization saved.');
      return nextProfile;
    },
    [showToast, studentProfile],
  );

  const signOutStudent = useCallback(async () => {
    contactTokenRef.current = null;
    setContactToken(null);
    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
    setFirebaseUser(null);
    setStudentProfile(null);
    showToast('Signed out of your SPSU student account.');
  }, [showToast]);

  const publishLandingCms = useCallback(
    (next: LandingCmsConfig) => {
      setLandingCms(next);
      try {
        window.localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      void fetch('/api/cms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      })
        .then(async (res) => {
          if (!res.ok) {
            const err = (await res.json().catch(() => ({}))) as { error?: string };
            showToast(err.error || 'Unable to publish CMS changes to server.');
          }
        })
        .catch(() => {
          // Ignore network errors; local cache preserved
        });
    },
    [showToast],
  );

  const resetLandingCms = useCallback(() => {
    setLandingCms(DEFAULT_LANDING_CMS);
    try {
      window.localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(DEFAULT_LANDING_CMS));
    } catch {
      // Ignore
    }
    void fetch('/api/cms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(DEFAULT_LANDING_CMS),
    })
      .then(async (res) => {
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          showToast(err.error || 'Unable to reset CMS settings on server.');
        }
      })
      .catch(() => {
        // Ignore
      });
    return DEFAULT_LANDING_CMS;
  }, [showToast]);

  const saveAdmissionsScheduleState = useCallback(
    async (
      next: AdmissionsScheduleState,
      toastMessage?: string,
    ): Promise<AdmissionsScheduleState> => {
      const res = await fetch('/api/admissions-schedule', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      const data = (await res.json()) as AdmissionsScheduleState & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to save exam & interview schedule.');
      }
      setAdmissionsSchedule(data);
      try {
        window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Ignore
      }
      if (toastMessage) {
        showToast(toastMessage);
      }
      return data;
    },
    [showToast],
  );

  const bookStudentScheduleSlot = useCallback(
    async (applicantId: string, slotId: string): Promise<AdmissionsScheduleState> => {
      const res = await fetch('/api/admissions-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicantId, slotId }),
      });
      const data = (await res.json()) as AdmissionsScheduleState & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to reserve selected date.');
      }
      setAdmissionsSchedule(data);
      try {
        window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Ignore
      }
      showToast('Exam / interview schedule date updated successfully.');
      return data;
    },
    [showToast],
  );

  const resetAdmissionsSchedule = useCallback(async (): Promise<AdmissionsScheduleState> => {
    return saveAdmissionsScheduleState(
      DEFAULT_ADMISSIONS_SCHEDULE,
      'Exam, interview calendar, and eligibility list restored to defaults.',
    );
  }, [saveAdmissionsScheduleState]);

  const setStudentType = useCallback((studentType: StudentType) => {
    setPortal((prev) => ({ ...prev, studentType }));
  }, []);

  const setAcademicTerm = useCallback((academicTerm: AcademicTerm) => {
    setPortal((prev) => ({ ...prev, academicTerm }));
  }, []);

  const goToStep = useCallback((step: number) => {
    const clamped = Math.max(1, Math.min(7, step));
    setPortal((prev) => ({
      ...prev,
      currentStep: clamped,
      maxReachedStep: Math.max(prev.maxReachedStep, clamped),
    }));
  }, []);

  const uploadFreshmanDoc = useCallback(
    (docId: string, filename: string) => {
      setPortal((prev) => ({
        ...prev,
        freshmanDocs: prev.freshmanDocs.map((docItem) =>
          docItem.id === docId
            ? { ...docItem, status: 'Uploaded', filename }
            : docItem,
        ),
      }));
      showToast(`${filename} uploaded for registrar verification.`);
    },
    [showToast],
  );

  const toggleCourseEnlistment = useCallback(
    (code: string): boolean => {
      let succeeded = true;
      let conflictMsg: string | null = null;

      setPortal((prev) => {
        const target = prev.courses.find((c) => c.code === code);
        if (!target || !target.eligible) {
          succeeded = false;
          return prev;
        }
        if (!target.enlisted) {
          const currentUnits = prev.courses
            .filter((c) => c.enlisted)
            .reduce((sum, c) => sum + c.units, 0);
          if (currentUnits + target.units > 24) {
            conflictMsg = 'Maximum allowed load of 24.0 units exceeded.';
            succeeded = false;
            return prev;
          }
          const conflict = findCourseConflict(code, target.selectedSection, prev.courses);
          if (conflict) {
            conflictMsg = `Schedule conflict with ${conflict}. Select another section.`;
            succeeded = false;
            return prev;
          }
        }
        return {
          ...prev,
          courses: prev.courses.map((c) =>
            c.code === code ? { ...c, enlisted: !c.enlisted } : c,
          ),
        };
      });

      if (conflictMsg) {
        showToast(conflictMsg, 'error');
      }
      return succeeded;
    },
    [showToast],
  );

  const changeCourseSection = useCallback(
    (code: string, sectionIndex: number): boolean => {
      let conflictMsg: string | null = null;
      let succeeded = true;

      setPortal((prev) => {
        const target = prev.courses.find((c) => c.code === code);
        if (!target) return prev;
        if (target.enlisted) {
          const conflict = findCourseConflict(code, sectionIndex, prev.courses);
          if (conflict) {
            conflictMsg = `Section conflicts with ${conflict}.`;
            succeeded = false;
            return prev;
          }
        }
        return {
          ...prev,
          courses: prev.courses.map((c) =>
            c.code === code ? { ...c, selectedSection: sectionIndex } : c,
          ),
        };
      });

      if (conflictMsg) {
        showToast(conflictMsg, 'error');
      }
      return succeeded;
    },
    [showToast],
  );

  const toggleScholarship = useCallback((id: string) => {
    setPortal((prev) => {
      const exists = prev.selectedScholarships.includes(id);
      return {
        ...prev,
        selectedScholarships: exists
          ? prev.selectedScholarships.filter((s) => s !== id)
          : [...prev.selectedScholarships, id],
      };
    });
  }, []);

  const attachVoucher = useCallback(
    (filename: string) => {
      setPortal((prev) => ({ ...prev, voucherFilename: filename }));
      showToast(`Grant voucher "${filename}" attached.`);
    },
    [showToast],
  );

  const setPaymentPlan = useCallback((paymentPlan: 'full' | 'installment') => {
    setPortal((prev) => ({ ...prev, paymentPlan }));
  }, []);

  const verifyPayment = useCallback(
    (method: string, reference: string, filename: string) => {
      setPortal((prev) => ({
        ...prev,
        orVerified: true,
        paymentMethod: method,
        orReference: reference,
        orFilename: filename,
      }));
      showToast(`Official Receipt ${reference} verified.`);
    },
    [showToast],
  );

  const setIdPhotoUrl = useCallback(
    (url: string) => {
      setPortal((prev) => ({ ...prev, idPhotoUrl: url }));
      showToast('Digital Student ID portrait updated.');
    },
    [showToast],
  );

  const activateService = useCallback(
    (service: 'email' | 'lms' | 'wifi') => {
      setPortal((prev) => ({
        ...prev,
        activatedServices: {
          ...prev.activatedServices,
          [service]: true,
        },
      }));
      const labels = {
        email: 'Institutional Email',
        lms: 'SPSU e-Learning (LMS)',
        wifi: 'Campus Wi-Fi',
      };
      showToast(`${labels[service]} credentials activated.`);
    },
    [showToast],
  );

  const updateChecklist = useCallback(
    (patch: Partial<EnrollmentPortalState['checklist']>) => {
      setPortal((prev) => ({
        ...prev,
        checklist: { ...prev.checklist, ...patch },
      }));
    },
    [],
  );

  const resetPortal = useCallback(() => {
    setPortal(INITIAL_PORTAL_STATE);
    try {
      window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(INITIAL_PORTAL_STATE));
    } catch {
      // Ignore
    }
    showToast('Portal progress reset to Step 1.');
  }, [showToast]);

  const signInAdmin = useCallback((email: string) => {
    const next = { authenticated: true, email };
    setAdminAuth(next);
    try {
      window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    void fetch('/api/admissions-schedule', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AdmissionsScheduleState | null) => {
        if (data && data.banner && Array.isArray(data.slots)) {
          setAdmissionsSchedule(data);
        }
      })
      .catch(() => {});
  }, []);

  const signOutAdmin = useCallback(() => {
    const next = { authenticated: false, email: 'registrar.admin@solcrest.edu.ph' };
    setAdminAuth(next);
    try {
      window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    void fetch('/api/admin-auth/logout', { method: 'POST' }).catch(() => {});
  }, []);

  const submitTicket = useCallback(
    (subject: string, category: string, message: string, requesterName?: string) => {
      const cleanSubject = subject.trim().slice(0, BLUEPRINT_LIMITS.ticketSubjectMax);
      const cleanCategory = category.trim().slice(0, BLUEPRINT_LIMITS.ticketCategoryMax);
      const cleanMessage = message.trim().slice(0, BLUEPRINT_LIMITS.ticketMessageMax);
      const cleanRequester = (
        requesterName?.trim() ||
        studentProfile?.fullName ||
        auth.currentUser?.displayName ||
        'SPSU Student'
      ).slice(0, BLUEPRINT_LIMITS.fullNameMax);
      const ticketId = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;
      const ticket: RegistrarTicket = {
        id: ticketId,
        subject: cleanSubject,
        category: cleanCategory,
        message: cleanMessage,
        requesterName: cleanRequester,
        status: 'open',
        createdAt: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setTickets((prev) => {
        const next = [ticket, ...prev];
        try {
          window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      if (contactTokenRef.current) {
        void fetch('/api/student-auth/tickets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${contactTokenRef.current}`,
          },
          body: JSON.stringify({
            subject: cleanSubject,
            category: cleanCategory,
            message: cleanMessage,
          }),
        }).catch((err) => {
          console.error('Failed to sync registrar ticket:', err);
        });
      }

      const currentUser = auth.currentUser;
      if (currentUser && currentUser.email) {
        const ticketPath = `registrarTickets/${ticketId}`;
        void setDoc(doc(db, 'registrarTickets', ticketId), {
          uid: currentUser.uid,
          studentName: cleanRequester,
          studentEmail: currentUser.email.slice(0, 150),
          category: cleanCategory,
          subject: cleanSubject,
          message: cleanMessage,
          status: 'open',
          createdAt: serverTimestamp(),
        }).catch((err) => {
          handleFirestoreError(err, OperationType.CREATE, ticketPath);
        });
      }

      showToast(`Inquiry ${ticket.id} submitted to Registrar Desk.`);
    },
    [showToast, studentProfile?.fullName],
  );

  const financials = useMemo(() => {
    const enrolledUnits =
      portal.studentType === 'freshman'
        ? 21.0
        : portal.courses
            .filter((c) => c.enlisted)
            .reduce((sum, c) => sum + c.units, 0);
    const tuitionFee = enrolledUnits * TUITION_RATE_PER_UNIT;
    const grossFees = enrolledUnits > 0 ? tuitionFee + LAB_FEE + MISC_FEE : 0;

    let rawDiscount = 0;
    for (const id of portal.selectedScholarships) {
      const opt = SCHOLARSHIP_OPTIONS.find((s) => s.id === id);
      if (!opt) continue;
      rawDiscount += opt.isFullTuition ? grossFees : opt.amount;
    }
    const scholarshipDiscount = Math.min(grossFees, rawDiscount);
    const netBalance = Math.max(0, grossFees - scholarshipDiscount);
    const amountDueNow =
      portal.paymentPlan === 'full' ? netBalance : Math.round(netBalance * 0.4);

    return {
      enrolledUnits,
      tuitionFee,
      grossFees,
      scholarshipDiscount,
      netBalance,
      amountDueNow,
    };
  }, [portal.courses, portal.paymentPlan, portal.selectedScholarships, portal.studentType]);

  const value: PortalContextValue = {
    hydrated,
    authReady,
    firebaseUser,
    studentProfile,
    profileLoading,
    registerStudentWithContact,
    signInStudentWithContact,
    signInStudentWithGoogle,
    registerStudentAccount,
    updateStudentProfile,
    signOutStudent,
    landingCms,
    publishLandingCms,
    resetLandingCms,
    admissionsSchedule,
    saveAdmissionsScheduleState,
    bookStudentScheduleSlot,
    resetAdmissionsSchedule,
    portal,
    setStudentType,
    setAcademicTerm,
    goToStep,
    uploadFreshmanDoc,
    toggleCourseEnlistment,
    changeCourseSection,
    toggleScholarship,
    attachVoucher,
    setPaymentPlan,
    verifyPayment,
    setIdPhotoUrl,
    activateService,
    updateChecklist,
    resetPortal,
    ...financials,
    adminAuth,
    signInAdmin,
    signOutAdmin,
    tickets,
    submitTicket,
    toast,
    showToast,
    dismissToast,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used within PortalProvider');
  }
  return ctx;
}
