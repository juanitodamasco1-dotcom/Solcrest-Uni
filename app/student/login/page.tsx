'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { InstitutionalLoader } from '@/components/InstitutionalLoader';
import { NamePartsFields } from '@/components/NamePartsFields';
import { usePortal } from '@/components/PortalProvider';
import { SmartImage } from '@/components/SmartImage';
import { SunnSeal } from '@/components/SunnSeal';
import { BLUEPRINT_LIMITS } from '@/lib/firebase';
import {
  CAMPUS_STUDENTS_IMAGE,
  NameParts,
  SUNN_CAMPUSES,
  SUNN_COLLEGES,
  composeFullName,
  getCollegeFullLabel,
} from '@/lib/portal-data';
import {
  StudentType,
  SunnCampusName,
  SunnCollegeCode,
  SunnYearLevel,
} from '@/lib/portal-types';

const YEAR_LEVELS: SunnYearLevel[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Graduate',
];

function StudentLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'signin';

  const {
    authReady,
    studentProfile,
    profileLoading,
    registerStudentWithContact,
    signInStudentWithContact,
    signOutStudent,
    showToast,
  } = usePortal();

  const [mode, setMode] = useState<'signin' | 'register'>(initialMode);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sign-in form state (cellphone number or Gmail + password)
  const [loginContact, setLoginContact] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration form state (separate name parts; NO student ID field — generated automatically after login)
  const [nameParts, setNameParts] = useState<NameParts>({
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
  });
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [studentType, setStudentType] = useState<StudentType>('freshman');
  const [campus, setCampus] = useState<SunnCampusName>('Solcrest Main Campus');
  const [collegeCode, setCollegeCode] = useState<SunnCollegeCode>('CICTE');
  const [program, setProgram] = useState(SUNN_COLLEGES[0].programs[0]);
  const [yearLevel, setYearLevel] = useState<SunnYearLevel>('1st Year');

  const availablePrograms = useMemo(() => {
    const found = SUNN_COLLEGES.find((c) => c.code === collegeCode);
    return found ? found.programs : SUNN_COLLEGES[0].programs;
  }, [collegeCode]);

  const handleCollegeChange = (nextCode: SunnCollegeCode) => {
    setCollegeCode(nextCode);
    const found = SUNN_COLLEGES.find((c) => c.code === nextCode);
    if (found && found.programs.length > 0) {
      setProgram(found.programs[0]);
    }
    if (nextCode === 'GSO') {
      setYearLevel('Graduate');
    } else if (yearLevel === 'Graduate') {
      setYearLevel(studentType === 'freshman' ? '1st Year' : '3rd Year');
    }
  };

  const handleTrackChange = (nextTrack: StudentType) => {
    setStudentType(nextTrack);
    if (nextTrack === 'freshman') {
      setYearLevel('1st Year');
    } else if (yearLevel === '1st Year') {
      setYearLevel('3rd Year');
    }
  };

  const handleContactSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!loginContact.trim()) {
      setErrorMsg('Enter your registered cellphone number or Gmail address.');
      return;
    }
    if (!loginPassword) {
      setErrorMsg('Enter your account password.');
      return;
    }

    setBusy(true);
    try {
      const profile = await signInStudentWithContact(loginContact.trim(), loginPassword);
      setLoginPassword('');
      setSuccessMsg(`Signed in as ${profile.fullName}. Your system-generated Student ID is now visible below.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanFirst = nameParts.firstName.trim();
    const cleanMiddle = (nameParts.middleName || '').trim();
    const cleanLast = nameParts.lastName.trim();
    const cleanSuffix = (nameParts.suffix || '').trim();
    const resolvedName = composeFullName({
      firstName: cleanFirst,
      middleName: cleanMiddle,
      lastName: cleanLast,
      suffix: cleanSuffix,
    });
    const cleanPhone = phoneNumber.trim();
    const cleanEmail = email.trim();

    if (cleanFirst.length < BLUEPRINT_LIMITS.namePartMin) {
      setErrorMsg('Please enter your first name.');
      return;
    }

    if (cleanLast.length < BLUEPRINT_LIMITS.namePartMin) {
      setErrorMsg('Please enter your last name.');
      return;
    }

    if (resolvedName.length < BLUEPRINT_LIMITS.fullNameMin) {
      setErrorMsg('Please enter your valid first and last name.');
      return;
    }

    if (!cleanPhone && !cleanEmail) {
      setErrorMsg('Please enter at least a cellphone number or a Gmail/email address.');
      return;
    }

    if (cleanPhone && !BLUEPRINT_LIMITS.phoneNumberPattern.test(cleanPhone)) {
      setErrorMsg('Enter a valid cellphone number (digits, spaces, hyphens, or +63).');
      return;
    }

    if (password.length < BLUEPRINT_LIMITS.passwordMin) {
      setErrorMsg(`Password must be at least ${BLUEPRINT_LIMITS.passwordMin} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const { registeredContact } = await registerStudentWithContact({
        firstName: cleanFirst,
        middleName: cleanMiddle,
        lastName: cleanLast,
        suffix: cleanSuffix,
        fullName: resolvedName,
        phoneNumber: cleanPhone,
        email: cleanEmail,
        password,
        studentType,
        campus,
        collegeCode,
        program,
        yearLevel,
      });
      setPassword('');
      setConfirmPassword('');
      setLoginContact(registeredContact || cleanPhone || cleanEmail);
      setLoginPassword('');
      setMode('signin');
      setSuccessMsg(
        'Account created! Sign in with your cellphone number or email and password to view your system-generated SPSU Student ID.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create student account.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyStudentId = async (idValue: string) => {
    try {
      await navigator.clipboard.writeText(idValue);
      showToast(`Student ID ${idValue} copied to clipboard.`);
    } catch {
      showToast(`Your SPSU Student ID: ${idValue}`);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await signOutStudent();
      setMode('signin');
    } finally {
      setBusy(false);
    }
  };

  const alreadySignedIn = Boolean(studentProfile);

  if (!authReady || profileLoading) {
    return (
      <InstitutionalLoader
        title="SPSU Student Account Access"
        subtitle="Checking your active public university student session..."
      />
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {busy && (
        <InstitutionalLoader
          variant="overlay"
          title={
            mode === 'register'
              ? 'Creating SPSU Student Account'
              : 'Signing In to SPSU Portal'
          }
          subtitle="Verifying your credentials with Solcrest Public State University..."
        />
      )}
      <div className="bg-sunn-navy-deep text-white/90 border-b-2 border-sunn-gold">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between text-xs">
          <Link href="/" className="inline-flex items-center gap-2 hover:text-sunn-gold transition-colors font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to SPSU Public Portal</span>
          </Link>
          <span className="hidden sm:inline text-white/70">
            Public State University Student Accounts · Solcrest Public State University
          </span>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg flex flex-col gap-6 my-4">
          <div className="rounded-xl overflow-hidden border border-light-outline-variant bg-sunn-navy-deep shadow-sm relative">
            <div className="relative h-32 sm:h-36 w-full">
              <SmartImage
                src={CAMPUS_STUDENTS_IMAGE}
                alt="Solcrest Public State University students walking across the main plaza wearing royal navy and gold ID lanyards"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071A33]/92 via-[#071A33]/55 to-[#071A33]/20" />
              <div className="absolute inset-x-0 bottom-0 p-4 flex items-center gap-3">
                <SunnSeal className="w-11 h-11 shadow-sm rounded-full shrink-0" />
                <div className="min-w-0">
                  <h1 className="font-headline text-[20px] sm:text-[22px] font-bold text-white tracking-tight leading-tight">
                    SPSU Student Portal
                  </h1>
                  <p className="font-body text-[12px] sm:text-[13px] text-white/85 truncate">
                    Solcrest Public State University • Tuition-Free Public Enrollment Access
                  </p>
                </div>
              </div>
            </div>
          </div>

          {alreadySignedIn && studentProfile ? (
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-5 shadow-sm">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-light-outline-variant">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-success mb-1">
                    Signed In · Active Solcrest Scholar Account
                  </div>
                  <h2 className="font-headline text-[20px] font-bold text-light-primary">
                    {studentProfile.fullName}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-light-on-surface-variant">
                    {studentProfile.phoneNumber && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                        <span>{studentProfile.phoneNumber}</span>
                      </span>
                    )}
                    {studentProfile.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                        <span>{studentProfile.email}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* System-Generated Student ID — Revealed ONLY after login */}
              <div className="rounded-xl bg-sunn-navy-deep text-white p-4 border-t-3 border-sunn-gold flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-white/10 text-sunn-gold flex items-center justify-center shrink-0">
                    <IdCard className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-sunn-gold">
                      Assigned SPSU Student ID
                    </div>
                    <div className="font-mono text-lg sm:text-xl font-bold tracking-wide tabular-nums truncate">
                      {studentProfile.studentIdNumber}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyStudentId(studentProfile.studentIdNumber)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy ID</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm bg-light-surface-container-low rounded-lg p-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
                    Campus
                  </div>
                  <div className="font-semibold text-light-on-surface mt-0.5">
                    {studentProfile.campus}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
                    Year Level
                  </div>
                  <div className="font-semibold text-light-on-surface mt-0.5">
                    {studentProfile.yearLevel}
                  </div>
                </div>
                <div className="col-span-2 pt-2 border-t border-light-outline-variant/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
                    College
                  </div>
                  <div className="font-semibold text-light-on-surface mt-0.5">
                    {getCollegeFullLabel(studentProfile.collegeCode)}
                  </div>
                </div>
                <div className="col-span-2 pt-2 border-t border-light-outline-variant/60">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant">
                    Degree Program
                  </div>
                  <div className="font-semibold text-light-primary mt-0.5">
                    {studentProfile.program}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => router.push('/portal')}
                  className="btn-spsu-sheen flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary text-white hover:bg-light-primary-container font-label text-sm font-semibold cursor-pointer"
                >
                  <span>Continue to Enrollment Portal</span>
                  <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="btn-spsu-outline inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/30 font-label text-sm font-semibold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </article>
          ) : (
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden shadow-sm">
              <div className="grid grid-cols-2 border-b border-light-outline-variant bg-light-surface-container-low">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`py-3.5 px-4 font-label text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                    mode === 'signin'
                      ? 'border-light-primary bg-white text-light-primary'
                      : 'border-transparent text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                  <span>Student Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`py-3.5 px-4 font-label text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'border-light-primary bg-white text-light-primary'
                      : 'border-transparent text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Create Account</span>
                </button>
              </div>

              <div className="p-6 sm:p-8 flex flex-col gap-5">
                {mode === 'signin' ? (
                  <>
                    <header>
                      <h2 className="font-headline text-[18px] font-bold text-light-on-surface">
                        Sign in with your contact information
                      </h2>
                      <p className="font-body text-[13px] text-light-on-surface-variant mt-1">
                        Use your registered cellphone number or Gmail address to access your enrollment portal and view your assigned SPSU Student ID.
                      </p>
                    </header>

                    <form onSubmit={handleContactSignIn} className="flex flex-col gap-4" noValidate>
                      <div>
                        <label
                          htmlFor="login-contact"
                          className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                        >
                          Cellphone Number or Gmail Address
                        </label>
                        <input
                          id="login-contact"
                          type="text"
                          autoComplete="username"
                          value={loginContact}
                          onChange={(e) => setLoginContact(e.target.value)}
                          placeholder="0917 123 4567 or juan.delacruz@gmail.com"
                          className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="login-password"
                          className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="login-password"
                            type={showLoginPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 pr-10 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                          >
                            {showLoginPassword ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-spsu-sheen w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-60 font-label text-[14px] font-semibold cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Lock className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>{busy ? 'Signing In...' : 'Sign In to Student Portal'}</span>
                        {!busy && <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />}
                      </button>
                    </form>

                    <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant/70 p-3.5 flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" aria-hidden="true" />
                      <p className="text-xs text-light-on-surface-variant leading-relaxed">
                        Your official SPSU Student ID is automatically generated by the system and is kept private until you finish signing in.
                      </p>
                    </div>

                    <div className="rounded-lg border border-sunn-gold/60 bg-sunn-gold/10 p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-[11px] font-bold uppercase tracking-wider text-light-primary">
                          Temporary Student Demo Account
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setLoginContact('student.demo@solcrest.edu.ph');
                            setLoginPassword('SpsuStudent2026');
                            setErrorMsg(null);
                          }}
                          className="px-2.5 py-1 rounded bg-light-primary text-white text-[11px] font-semibold hover:bg-light-primary-container cursor-pointer"
                        >
                          Fill Demo Credentials
                        </button>
                      </div>
                      <div className="text-xs text-light-on-surface font-mono space-y-0.5">
                        <div>Email: student.demo@solcrest.edu.ph (or 09171234567)</div>
                        <div>Password: SpsuStudent2026</div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-light-outline-variant/70 flex items-center justify-between text-xs">
                      <span className="text-light-on-surface-variant">Don&apos;t have a student account yet?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('register');
                          setErrorMsg(null);
                          setSuccessMsg(null);
                        }}
                        className="font-bold text-light-primary hover:underline cursor-pointer"
                      >
                        Create Student Account →
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <header>
                      <h2 className="font-headline text-[18px] font-bold text-light-on-surface">
                        Create an SPSU Student Account
                      </h2>
                      <p className="font-body text-[13px] text-light-on-surface-variant mt-1">
                        Register using your cellphone number and/or Gmail address. Your official SPSU Student ID will be generated automatically and shown only after you sign in.
                      </p>
                    </header>

                    <form onSubmit={handleCreateAccount} className="flex flex-col gap-4" noValidate>
                      <div>
                        <span className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5">
                          Enrollment Classification
                        </span>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleTrackChange('freshman')}
                            className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                              studentType === 'freshman'
                                ? 'border-light-primary bg-light-primary text-white'
                                : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                            }`}
                          >
                            <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <div>
                              <div className="text-xs font-bold leading-tight">Incoming Freshman</div>
                              <div className={`text-[11px] ${studentType === 'freshman' ? 'text-white/80' : 'text-light-on-surface-variant'}`}>
                                New / Transferee
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTrackChange('continuing')}
                            className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-colors cursor-pointer ${
                              studentType === 'continuing'
                                ? 'border-light-primary bg-light-primary text-white'
                                : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                            }`}
                          >
                            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <div>
                              <div className="text-xs font-bold leading-tight">Continuing Scholar</div>
                              <div className={`text-[11px] ${studentType === 'continuing' ? 'text-white/80' : 'text-light-on-surface-variant'}`}>
                                Returning Student
                              </div>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Legal Student Name — Separate Parts */}
                      <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-3.5 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-[12px] font-bold text-light-primary">
                            Student Legal Name
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant">
                            Enter each name part separately
                          </span>
                        </div>
                        <NamePartsFields
                          idPrefix="reg-student"
                          value={nameParts}
                          onChange={setNameParts}
                          compact
                        />
                      </div>

                      {/* Contact Information Block (Cellphone Number and/or Gmail) */}
                      <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-3.5 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-[12px] font-bold text-light-primary">
                            Contact Information
                          </span>
                          <span className="text-[11px] text-light-on-surface-variant">
                            Cell number and/or Gmail required
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="reg-phone"
                              className="block font-label text-[11px] font-semibold text-light-on-surface mb-1"
                            >
                              Cellphone Number
                            </label>
                            <input
                              id="reg-phone"
                              type="tel"
                              maxLength={BLUEPRINT_LIMITS.phoneNumberMax}
                              value={phoneNumber}
                              onChange={(e) => setPhoneNumber(e.target.value)}
                              placeholder="0917 123 4567"
                              className="w-full rounded-lg border border-light-outline-variant bg-white px-3 py-2 font-body text-[13px] text-light-on-surface focus:border-light-primary focus:outline-none"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="reg-email"
                              className="block font-label text-[11px] font-semibold text-light-on-surface mb-1"
                            >
                              Gmail / Email Address
                            </label>
                            <input
                              id="reg-email"
                              type="email"
                              maxLength={BLUEPRINT_LIMITS.emailMax}
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="juan.delacruz@gmail.com"
                              className="w-full rounded-lg border border-light-outline-variant bg-white px-3 py-2 font-body text-[13px] text-light-on-surface focus:border-light-primary focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="reg-password"
                            className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                          >
                            Password
                          </label>
                          <div className="relative">
                            <input
                              id="reg-password"
                              type={showRegPassword ? 'text' : 'password'}
                              autoComplete="new-password"
                              minLength={BLUEPRINT_LIMITS.passwordMin}
                              maxLength={BLUEPRINT_LIMITS.passwordMax}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Min. 8 characters"
                              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 pr-9 font-body text-[13px] text-light-on-surface focus:border-light-primary focus:outline-none"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword((prev) => !prev)}
                              aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                            >
                              {showRegPassword ? (
                                <EyeOff className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <Eye className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="reg-confirm-password"
                            className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                          >
                            Confirm Password
                          </label>
                          <input
                            id="reg-confirm-password"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-[13px] text-light-on-surface focus:border-light-primary focus:outline-none"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="reg-campus"
                            className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                          >
                            Campus
                          </label>
                          <select
                            id="reg-campus"
                            value={campus}
                            onChange={(e) => setCampus(e.target.value as SunnCampusName)}
                            className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-[13px] text-light-on-surface focus:border-light-primary focus:outline-none"
                          >
                            {SUNN_CAMPUSES.map((c) => (
                              <option key={c.name} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="reg-year"
                            className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                          >
                            Year Level
                          </label>
                          <select
                            id="reg-year"
                            value={yearLevel}
                            onChange={(e) => setYearLevel(e.target.value as SunnYearLevel)}
                            className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-[13px] text-light-on-surface focus:border-light-primary focus:outline-none"
                          >
                            {YEAR_LEVELS.map((yr) => (
                              <option key={yr} value={yr}>
                                {yr}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        <div>
                          <label
                            htmlFor="reg-college"
                            className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                          >
                            College
                          </label>
                          <select
                            id="reg-college"
                            value={collegeCode}
                            onChange={(e) => handleCollegeChange(e.target.value as SunnCollegeCode)}
                            className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-[13px] font-semibold text-light-primary focus:border-light-primary focus:outline-none"
                          >
                            {SUNN_COLLEGES.map((col) => (
                              <option key={col.code} value={col.code}>
                                {col.name} ({col.code})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="reg-program"
                            className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                          >
                            Degree Program
                          </label>
                          <select
                            id="reg-program"
                            value={program}
                            onChange={(e) => setProgram(e.target.value)}
                            className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-[13px] text-light-on-surface focus:border-light-primary focus:outline-none"
                          >
                            {availablePrograms.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant/70 p-3 flex items-start gap-2.5">
                        <IdCard className="w-4 h-4 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-xs text-light-on-surface-variant leading-relaxed">
                          No need to enter a Student ID. The system automatically assigns your official SPSU Student ID and displays it only after you finish logging in.
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-spsu-sheen w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-60 font-label text-[14px] font-semibold mt-1 cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <UserPlus className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {busy ? 'Creating Student Account...' : 'Create Student Account'}
                        </span>
                      </button>
                    </form>
                  </>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-lg border border-light-error bg-light-error-container text-light-on-error-container p-3 font-label text-[12px] font-semibold"
                  >
                    {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div className="rounded-lg border border-on-success-container bg-success-container text-on-success-container p-3 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="font-label text-[12px] font-semibold">{successMsg}</span>
                  </div>
                )}
              </div>
            </article>
          )}

          <div className="flex flex-col items-center text-center gap-2">
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Protected under the Data Privacy Act of 2012 (RA 10173). Passwords are encrypted and Student IDs are issued automatically upon login.
            </p>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <Link href="/portal" className="text-light-primary hover:underline">
                Preview Enrollment Portal
              </Link>
              <span className="text-light-outline-variant" aria-hidden="true">
                ·
              </span>
              <Link href="/admin/login" className="text-light-on-surface-variant hover:text-light-primary hover:underline">
                Registrar Staff Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function StudentLoginPage() {
  return (
    <Suspense
      fallback={
        <InstitutionalLoader
          title="SPSU Student Account Access"
          subtitle="Preparing secure public university sign-in and account registration..."
        />
      }
    >
      <StudentLoginContent />
    </Suspense>
  );
}
