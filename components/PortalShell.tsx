'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Headphones,
  LogIn,
  LogOut,
  RotateCcw,
  UserCog,
  X,
} from 'lucide-react';
import {
  NameParts,
  STEPS_META,
  STUDENT_AVATAR_IMAGE,
  composeFullName,
  formatPhp,
  getCollegeFullLabel,
  splitDisplayName,
} from '@/lib/portal-data';
import { AcademicTerm } from '@/lib/portal-types';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import { EligibilityNotificationBar } from './EligibilityNotificationBar';
import { NamePartsFields } from './NamePartsFields';
import { usePortal } from './PortalProvider';
import { QuickGuideNotice } from './QuickGuideNotice';
import { SmartImage } from './SmartImage';
import { StudentProfileModal } from './StudentProfileModal';
import { SunnSeal } from './SunnSeal';

interface PortalShellProps {
  children: React.ReactNode;
  onNext: () => void;
  onPrev: () => void;
}

const STEP_HEADERS: Record<number, { title: string; subtitleFreshman: string; subtitleContinuing: string }> = {
  1: {
    title: 'Enrollment Dashboard',
    subtitleFreshman:
      'Follow each step below to finalize your 1st-Time Incoming Freshman registration.',
    subtitleContinuing:
      'Review your clearances, enlist courses, and validate your 3rd Year registration.',
  },
  2: {
    title: 'Advising & Course Enlistment',
    subtitleFreshman:
      'Review your pre-assigned first-year block section and verify your weekly class schedule.',
    subtitleContinuing:
      'Select sections, check prerequisites, and verify your conflict-free weekly timetable.',
  },
  3: {
    title: 'Verify Free Tuition (RA 10931)',
    subtitleFreshman:
      'Confirm your ₱0.00 RA 10931 Free Higher Education coverage or apply additional CHED/DOST grants.',
    subtitleContinuing:
      'Confirm your ₱0.00 RA 10931 Free Higher Education coverage or apply additional CHED/DOST grants.',
  },
  4: {
    title: 'Validation & Settlement',
    subtitleFreshman:
      'Confirm your ₱0.00 RA 10931 validation to unlock your Official COR, or settle any non-covered fees.',
    subtitleContinuing:
      'Confirm your ₱0.00 RA 10931 validation to unlock your Official COR, or settle any non-covered fees.',
  },
  5: {
    title: 'Certificate of Registration (COR)',
    subtitleFreshman:
      'Your official proof of enrollment with QR verification and registrar validation.',
    subtitleContinuing:
      'Your official proof of enrollment with QR verification and registrar validation.',
  },
  6: {
    title: 'Student ID & IT Activation',
    subtitleFreshman:
      'Preview your Digital Student ID card and activate your campus email, LMS, and Wi-Fi accounts.',
    subtitleContinuing:
      'Preview your validated Digital Student ID and activate your campus email, LMS, and Wi-Fi accounts.',
  },
  7: {
    title: 'Post-Enrollment Checklist',
    subtitleFreshman:
      'Finalize your orientation RSVP, uniform/lab kit claiming, and first-day class preparations.',
    subtitleContinuing:
      'Finalize your semester onboarding checklist and first-day class preparations.',
  },
};

const STEP_REMINDERS: Record<
  number,
  { freshman: string[]; continuing: string[] }
> = {
  1: {
    freshman: [
      'Confirm your admitted degree program and campus details in the Notice of Admission card.',
      'Open the Entrance Exam & Interview Schedule calendar to check your assigned date or pick an open day if you are on the published qualifiers list.',
      'Upload clear PDF or JPG scans of your required credentials, then click Proceed to Advising below.',
    ],
    continuing: [
      'Review your previous term GPA, academic standing, and maximum allowed unit load before enlisting.',
      'Verify that all campus offices show Cleared. If any hold appears, use Submit Registrar Inquiry in the sidebar.',
      'Once cleared, click Proceed to Advising to build your conflict-free timetable.',
    ],
  },
  2: {
    freshman: [
      'Your first-year subjects are pre-assigned as a fixed block section so you do not need to search for individual classes.',
      'Review your weekly schedule table to check days, times, and assigned rooms.',
      'Click Confirm Block & Proceed to Assessment once everything looks right.',
    ],
    continuing: [
      'Browse available course sections and click Enlist to add them without exceeding your max unit load.',
      'Watch the weekly timetable to make sure none of your chosen sections overlap in time.',
      'When your study load is complete, click Confirm Enlistment & Proceed to Assessment.',
    ],
  },
  3: {
    freshman: [
      'As a public state university, RA 10931 Free Higher Education is pre-applied so eligible undergraduate tuition and mandatory fees total ₱0.00.',
      'Toggle any additional grants (CHED TES / DOST-SEI) or uncheck RA 10931 only if you are a non-covered enrollee (e.g., graduate or second-degree).',
      'Click Confirm Coverage & Proceed to Validation once your summary looks accurate.',
    ],
    continuing: [
      'RA 10931 Free Higher Education is pre-applied for eligible public university undergraduates, bringing your default balance to ₱0.00.',
      'Toggle additional public grants (CHED TES, DOST-SEI) or upload a scholarship voucher if applicable.',
      'Click Confirm Coverage & Proceed to Validation to finalize your zero-balance enrollment.',
    ],
  },
  4: {
    freshman: [
      'If your net balance is ₱0.00 under Free Higher Education, confirm validation directly to unlock your COR.',
      'If a remaining balance applies, choose Full Payment or Installment, then pay online via LandBank Link.Biz / e-wallet or upload your bank deposit slip.',
      'Wait for the Official Receipt (OR) status to mark Verified before advancing to Step 5.',
    ],
    continuing: [
      'Select your preferred payment plan (Full or Installment) if you have a remaining balance, or validate directly if fully covered by scholarships.',
      'Pay online for instant confirmation or upload a clear copy of your bank deposit slip for Treasury verification.',
      'Proceed to Step 5 as soon as your Official Receipt is verified.',
    ],
  },
  5: {
    freshman: [
      'Double-check your full name, Student ID Number, campus, program, and enlisted block subjects on your Certificate of Registration (COR).',
      'Use Print COR or Save PDF to keep an official QR-verified copy for campus entry and class attendance.',
      'Continue to Step 6 to set up your Digital Student ID and SPSU campus accounts.',
    ],
    continuing: [
      'Confirm that all enlisted courses, section codes, and units match your approved study load on the COR.',
      'Print or download a copy of your QR-verified COR as your official proof of enrollment.',
      'Proceed to Step 6 to validate your Digital ID and check your IT accounts.',
    ],
  },
  6: {
    freshman: [
      'Upload a clear, front-facing portrait photo with a plain background to preview your Digital SPSU Student ID.',
      'Click Activate on your @solcrest.edu.ph email, Learning Management System (LMS), and Campus Wi-Fi accounts.',
      'Once your ID and IT accounts are ready, click Proceed to Post-Enrollment Checklist.',
    ],
    continuing: [
      'Verify your Digital SPSU Student ID validation stamp for the current semester or upload an updated portrait if needed.',
      'Confirm that your @solcrest.edu.ph email, LMS, and Campus Wi-Fi credentials are active.',
      'Continue to Step 7 to wrap up your semester onboarding checklist.',
    ],
  },
  7: {
    freshman: [
      'RSVP for Freshmen Orientation so your college reserves your seat and welcome kit.',
      'Book a claiming slot for your SPSU ID lanyard and laboratory kit, and review your Day 1 room assignments.',
      'You can return to any previous step from the top stepper anytime if you need to reprint your COR.',
    ],
    continuing: [
      'Check off your remaining semester onboarding tasks and note your Day 1 classrooms and lab schedules.',
      'Schedule any laboratory kit or campus locker renewals before classes begin.',
      'Keep your QR-verified COR (Step 5) and Digital ID (Step 6) handy on your first week back.',
    ],
  },
};

export function PortalShell({ children, onNext, onPrev }: PortalShellProps) {
  const {
    portal,
    studentProfile,
    signOutStudent,
    setStudentType,
    setAcademicTerm,
    goToStep,
    enrolledUnits,
    netBalance,
    amountDueNow,
    tickets,
    submitTicket,
    resetPortal,
  } = usePortal();

  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [ticketCategory, setTicketCategory] = useState('Registrar Inquiry');
  const [ticketName, setTicketName] = useState<NameParts>({
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
  });
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  const notifRef = useRef<HTMLDivElement | null>(null);

  useLockBodyScroll(ticketOpen);

  useEffect(() => {
    if (!notifOpen && !ticketOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (ticketOpen) setTicketOpen(false);
        else if (notifOpen) setNotifOpen(false);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [notifOpen, ticketOpen]);

  const isFreshman = portal.studentType === 'freshman';
  const steps = STEPS_META[portal.studentType];
  const currentMeta = steps[portal.currentStep - 1];
  const headerCopy = STEP_HEADERS[portal.currentStep] || STEP_HEADERS[1];

  const openTicketModal = (category: string) => {
    setTicketCategory(category);
    if (studentProfile) {
      setTicketName({
        firstName: studentProfile.firstName || splitDisplayName(studentProfile.fullName).firstName,
        middleName: studentProfile.middleName || '',
        lastName: studentProfile.lastName || splitDisplayName(studentProfile.fullName).lastName,
        suffix: studentProfile.suffix || '',
      });
    }
    setTicketOpen(true);
  };

  const handleToggleNotif = () => {
    setNotifOpen((prev) => !prev);
    if (unreadCount > 0) setUnreadCount(0);
  };

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketName.firstName.trim() || !ticketName.lastName.trim()) return;
    if (!ticketSubject.trim() || !ticketMsg.trim()) return;
    submitTicket(
      ticketSubject.trim(),
      ticketCategory,
      ticketMsg.trim(),
      composeFullName(ticketName),
    );
    setTicketSubject('');
    setTicketMsg('');
    setTicketOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 bg-light-surface-container-lowest border-b-2 border-sunn-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <SunnSeal className="w-9 h-9 shrink-0" />
              <div className="hidden sm:block">
                <div className="font-headline text-[15px] font-bold text-light-primary leading-tight">
                  Solcrest Public State University
                </div>
                <div className="font-body text-[12px] text-light-on-surface-variant">
                  Public University Online Enrollment Portal
                </div>
              </div>
            </Link>

            <div className="h-6 w-px bg-light-outline-variant hidden xl:block shrink-0" />

            <div className="hidden xl:flex items-center gap-2 shrink-0">
              <label htmlFor="term-select" className="sr-only">
                Academic Term
              </label>
              <select
                id="term-select"
                value={portal.academicTerm}
                onChange={(e) => setAcademicTerm(e.target.value as AcademicTerm)}
                className="h-9 w-[225px] whitespace-nowrap truncate rounded border border-light-outline-variant bg-light-surface-container-low px-3 font-label text-[12px] font-semibold text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="2026-1">1st Semester, AY 2026–2027</option>
                <option value="2026-2">2nd Semester, AY 2026–2027 (Preview)</option>
                <option value="2025-S">Midyear Term, AY 2025–2026</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/"
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-light-on-surface-variant hover:text-light-primary font-label text-[12px] font-semibold whitespace-nowrap shrink-0"
            >
              SPSU Home
            </Link>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotif}
                aria-label="View notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors active:scale-95 cursor-pointer"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-light-error text-light-on-error tabular-nums font-label text-[11px] font-semibold"
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="origin-top-right absolute right-0 mt-2 w-80 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-lg p-4 z-40"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-light-outline-variant">
                      <span className="font-label text-[14px] font-semibold text-light-on-surface">
                        Registrar Notices
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="p-1 rounded hover:bg-light-surface-container-low text-light-on-surface-variant hover:text-light-primary transition-colors cursor-pointer"
                        aria-label="Close notifications"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex flex-col gap-2.5">
                      <div className="p-2.5 rounded bg-light-surface-container-low">
                        <div className="font-label text-[12px] font-semibold text-light-on-surface">
                          Enrollment Window Open
                        </div>
                        <p className="font-body text-[12px] text-light-on-surface-variant">
                          Verify your RA 10931 free tuition coverage and complete validation before Aug 14, 2026.
                        </p>
                      </div>
                      <div className="p-2.5 rounded bg-light-surface-container-low">
                        <div className="font-label text-[12px] font-semibold text-light-on-surface">
                          Free Tuition (RA 10931) Ready
                        </div>
                        <p className="font-body text-[12px] text-light-on-surface-variant">
                          RA 10931 Free Higher Education and CHED grants are auto-applied in Step 3.
                        </p>
                      </div>
                      {tickets.slice(0, 2).map((t) => (
                        <div key={t.id} className="p-2.5 rounded bg-success-container text-on-success-container">
                          <div className="font-label text-[12px] font-semibold">
                            Ticket {t.id}: {t.subject}
                          </div>
                          <p className="font-body text-[11px]">
                            Submitted at {t.createdAt} • In Registrar Queue
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-3 pl-3 border-l border-light-outline-variant">
              {studentProfile ? (
                <>
                  <button
                    type="button"
                    onClick={() => setProfileModalOpen(true)}
                    title="Customize student profile"
                    className="flex items-center gap-2.5 text-left rounded-lg px-1.5 py-1 hover:bg-light-surface-container-low transition-colors cursor-pointer"
                  >
                    <SmartImage
                      src={portal.idPhotoUrl || studentProfile.photoURL || STUDENT_AVATAR_IMAGE}
                      alt={`${studentProfile.fullName} portrait`}
                      className="w-9 h-9 rounded-full object-cover border border-light-outline-variant shrink-0"
                      fallbackType="avatar"
                    />
                    <div className="hidden sm:block text-left max-w-[170px] xl:max-w-[230px]">
                      <div className="flex items-center gap-2">
                        <span className="font-label text-[14px] font-semibold text-light-on-surface truncate">
                          {studentProfile.fullName}
                        </span>
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-light-surface-container-low text-light-primary tabular-nums shrink-0">
                          {studentProfile.studentIdNumber}
                        </span>
                      </div>
                      <div
                        className="font-body text-[12px] text-light-on-surface-variant truncate"
                        title={`${studentProfile.program} • ${getCollegeFullLabel(studentProfile.collegeCode)}`}
                      >
                        {studentProfile.program} • {getCollegeFullLabel(studentProfile.collegeCode)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileModalOpen(true)}
                    title="Customize profile"
                    aria-label="Customize student profile"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">Customize</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutStudent()}
                    title="Sign out of student account"
                    aria-label="Sign out of student account"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error/40 font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden md:inline">Sign Out</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/student/login"
                  className="btn-spsu-sheen inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[12px] font-semibold whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign In / Create Account</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Compact Term Selector for < xl viewports */}
      <div className="no-print xl:hidden bg-light-surface-container-low border-b border-light-outline-variant px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
        <label htmlFor="term-select-mobile" className="font-label text-xs font-semibold text-light-on-surface-variant shrink-0">
          Academic Term
        </label>
        <select
          id="term-select-mobile"
          value={portal.academicTerm}
          onChange={(e) => setAcademicTerm(e.target.value as AcademicTerm)}
          className="h-8 max-w-[240px] rounded border border-light-outline-variant bg-white px-2.5 font-label text-xs font-semibold text-light-on-surface focus:border-light-primary focus:outline-none"
        >
          <option value="2026-1">1st Semester, AY 2026–2027</option>
          <option value="2026-2">2nd Semester, AY 2026–2027 (Preview)</option>
          <option value="2025-S">Midyear Term, AY 2025–2026</option>
        </select>
      </div>

      {/* Admin-Published Eligibility Results Notification Bar */}
      <EligibilityNotificationBar compact />

      {/* Subheader: Student Type Switcher & Horizontal Stepper */}
      <section className="no-print bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h1 className="font-headline text-[22px] leading-[28px] font-semibold text-light-on-surface">
                {headerCopy.title}
              </h1>
              <p className="font-body text-[14px] text-light-on-surface-variant">
                {isFreshman ? headerCopy.subtitleFreshman : headerCopy.subtitleContinuing}
              </p>
            </div>

            <div
              className="inline-flex p-1 rounded border border-light-outline-variant bg-light-surface-container-low self-start md:self-auto"
              role="group"
              aria-label="Student type switcher"
            >
              <button
                type="button"
                onClick={() => setStudentType('freshman')}
                className={`relative px-3.5 py-1.5 rounded-sm font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isFreshman
                    ? 'text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {isFreshman && (
                  <motion.span
                    layoutId="portal-student-type-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-sm bg-light-primary shadow-xs"
                  />
                )}
                <span className="relative z-10">1st-Time Freshman</span>
              </button>
              <button
                type="button"
                onClick={() => setStudentType('continuing')}
                className={`relative px-3.5 py-1.5 rounded-sm font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !isFreshman
                    ? 'text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {!isFreshman && (
                  <motion.span
                    layoutId="portal-student-type-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-sm bg-light-primary shadow-xs"
                  />
                )}
                <span className="relative z-10">Continuing Student</span>
              </button>
            </div>
          </div>

          <nav aria-label="Enrollment steps" className="overflow-x-auto pb-1">
            <ol className="grid grid-cols-7 min-w-[780px] gap-2">
              {steps.map((s) => {
                const isCompleted = s.id < portal.currentStep;
                const isCurrent = s.id === portal.currentStep;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => goToStep(s.id)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`w-full p-2.5 rounded border text-left flex items-center gap-2 transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                        isCurrent
                          ? 'border-light-primary bg-light-primary text-light-on-primary shadow-xs'
                          : isCompleted
                            ? 'border-light-outline-variant bg-success-container text-on-success-container hover:border-light-secondary'
                            : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-outline'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-label text-[11px] font-semibold tabular-nums transition-colors ${
                          isCurrent
                            ? 'bg-light-on-primary text-light-primary'
                            : isCompleted
                              ? 'bg-light-secondary text-light-on-secondary'
                              : 'bg-light-surface-variant text-light-on-surface-variant'
                        }`}
                      >
                        {isCompleted ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : s.id}
                      </span>
                      <span className="font-label text-[12px] font-semibold truncate">
                        {s.short}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Smooth step progress rail */}
          <div
            aria-hidden="true"
            className="h-1 w-full rounded-full bg-light-surface-container overflow-hidden"
          >
            <motion.div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-light-primary via-light-primary to-sunn-gold"
              initial={false}
              animate={{ scaleX: portal.currentStep / 7 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (70% -> 8 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="no-print">
              <QuickGuideNotice
                collapsible
                title={`Step ${portal.currentStep} Reminder · First-Time Guide`}
                steps={
                  isFreshman
                    ? STEP_REMINDERS[portal.currentStep]?.freshman
                    : STEP_REMINDERS[portal.currentStep]?.continuing
                }
              />
            </div>

            {children}

            {/* Step Navigation Footer */}
            <div className="no-print flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={portal.currentStep === 1}
                onClick={onPrev}
                className="btn-spsu-outline w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low font-label text-[14px] font-semibold disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 btn-arrow-left" aria-hidden="true" />
                <span>Previous Step</span>
              </button>

              <button
                type="button"
                onClick={onNext}
                className="btn-spsu-sheen w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{currentMeta.cta}</span>
                <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN (30% -> 4 cols): Sticky Summary Sidebar */}
          <aside className="no-print lg:col-span-4 lg:sticky lg:top-20 flex flex-col gap-5">
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-4">
              <header className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  Enrollment Status &amp; Summary
                </h2>
                <span
                  className={`font-mono text-[12px] px-2 py-0.5 rounded tabular-nums ${
                    portal.currentStep === 7
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-surface-container-low text-light-primary'
                  }`}
                >
                  {portal.currentStep} / 7
                </span>
              </header>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded bg-light-surface-container-low">
                  <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                    Enrolled Units
                  </div>
                  <div className="font-headline text-[22px] font-semibold text-light-on-surface tabular-nums">
                    {enrolledUnits.toFixed(1)}
                  </div>
                </div>
                {portal.currentStep === 5 ? (
                  <div
                    className={`p-3 rounded ${
                      portal.orVerified ? 'bg-success-container' : 'bg-warning-container'
                    }`}
                  >
                    <div
                      className={`font-label text-[11px] font-semibold ${
                        portal.orVerified ? 'text-on-success-container' : 'text-on-warning-container'
                      }`}
                    >
                      OR Status
                    </div>
                    <div
                      className={`font-headline text-[18px] font-semibold ${
                        portal.orVerified ? 'text-on-success-container' : 'text-on-warning-container'
                      }`}
                    >
                      {portal.orVerified ? 'Verified' : 'Pending'}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded bg-light-surface-container-low">
                    <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                      {netBalance === 0
                        ? 'Free Tuition (RA 10931)'
                        : portal.currentStep === 4
                          ? 'Amount Due Now'
                          : 'Net Balance'}
                    </div>
                    <div className="font-headline text-[18px] font-semibold text-light-primary tabular-nums">
                      {portal.currentStep === 4
                        ? formatPhp(amountDueNow, 0)
                        : formatPhp(netBalance, 0)}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                  Progress Breakdown
                </div>
                <ul className="flex flex-col gap-1.5">
                  {steps.map((s) => {
                    const isCompleted = s.id < portal.currentStep;
                    const isCurrent = s.id === portal.currentStep;
                    return (
                      <li
                        key={s.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded ${
                          isCurrent
                            ? 'bg-light-surface-container-low border border-light-primary'
                            : 'hover:bg-light-surface-container-low/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => goToStep(s.id)}
                          className={`text-left font-body text-[14px] truncate cursor-pointer ${
                            isCurrent
                              ? 'font-semibold text-light-primary'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {s.id}. {s.full}
                        </button>
                        {isCompleted ? (
                          <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] font-semibold shrink-0">
                            Completed
                          </span>
                        ) : isCurrent ? (
                          <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-[11px] font-semibold shrink-0">
                            In Progress
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-light-surface-variant text-light-on-surface-variant font-label text-[11px] font-semibold shrink-0">
                            Pending
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </article>

            {/* Quick Help / Registrar Contact */}
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
                  Registrar &amp; Help Desk
                </h3>
              </div>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                {portal.currentStep === 2
                  ? 'Need a prerequisite override or closed-section petition? Contact your College Secretary.'
                  : portal.currentStep === 3
                    ? 'Questions about UniFAST eligibility or fee breakdown? Reach Student Accounts directly.'
                    : portal.currentStep === 4
                      ? 'Online payments post immediately. Bank deposits verify upon slip upload.'
                      : 'Need assistance with document verification, prerequisite overrides, or tuition payment?'}
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    openTicketModal(
                      portal.currentStep === 2
                        ? 'Section Override / Prerequisite Petition'
                        : portal.currentStep === 3
                          ? 'Scholarship & Student Accounts'
                          : 'Registrar Inquiry',
                    )
                  }
                  className="group flex items-center justify-between p-2.5 rounded bg-light-surface-container-low hover:bg-light-surface-container text-light-primary font-label text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  <span>
                    {portal.currentStep === 2
                      ? 'Request Section Override'
                      : portal.currentStep === 3
                        ? 'Contact Student Accounts'
                        : 'Submit Registrar Inquiry'}
                  </span>
                  <ChevronRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
                </button>
                <div className="flex items-center justify-between px-2.5 py-1.5 text-[12px] text-light-on-surface-variant">
                  <span>Hotline (Mon–Fri, 8AM–5PM)</span>
                  <span className="font-mono text-[12px] text-light-on-surface tabular-nums">
                    (034) 488-0192
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetPortal}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[12px] font-label font-semibold text-light-on-surface-variant hover:text-light-error transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Enrollment Progress</span>
                </button>
              </div>
            </article>
          </aside>
        </div>
      </main>

      {/* Registrar Inquiry / Override Modal */}
      <AnimatePresence>
        {ticketOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
            onClick={() => setTicketOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 shadow-xl flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  {ticketCategory}
                </h2>
                <button
                  type="button"
                  onClick={() => setTicketOpen(false)}
                  aria-label="Close modal"
                  className="p-1 rounded hover:bg-light-surface-container-low text-light-on-surface-variant transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleTicketSubmit} className="flex flex-col gap-3">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-3">
                  <div className="font-label text-[11px] font-bold uppercase tracking-wider text-light-primary mb-2">
                    Student Name (Separate Parts)
                  </div>
                  <NamePartsFields
                    idPrefix="portal-ticket"
                    value={ticketName}
                    onChange={setTicketName}
                    compact
                  />
                </div>
                <div>
                  <label className="block font-label text-[12px] font-semibold text-light-on-surface mb-1">
                    Category
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-[14px]"
                  >
                    <option>Registrar Inquiry</option>
                    <option>Section Override / Prerequisite Petition</option>
                    <option>Scholarship &amp; Student Accounts</option>
                    <option>Treasury &amp; OR Verification</option>
                  </select>
                </div>
                <div>
                  <label className="block font-label text-[12px] font-semibold text-light-on-surface mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="e.g., Requesting IS 401 co-requisite override"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-[14px]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-label text-[12px] font-semibold text-light-on-surface mb-1">
                    Details
                  </label>
                  <textarea
                    rows={3}
                    value={ticketMsg}
                    onChange={(e) => setTicketMsg(e.target.value)}
                    placeholder="Provide course code, document reference, or question..."
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-[14px]"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTicketOpen(false)}
                    className="px-4 py-2 rounded border border-light-outline-variant font-label text-[13px] font-semibold hover:bg-light-surface-container-low transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[13px] font-semibold transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    Submit Ticket
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <StudentProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
}
