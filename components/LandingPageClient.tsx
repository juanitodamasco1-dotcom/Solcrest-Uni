'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  FileCheck,
  FileText,
  GraduationCap,
  IdCard,
  Landmark,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Maximize2,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { EligibilityNotificationBar } from '@/components/EligibilityNotificationBar';
import { InstitutionalLoader } from '@/components/InstitutionalLoader';
import { NamePartsFields } from '@/components/NamePartsFields';
import { usePortal } from '@/components/PortalProvider';
import { SmartImage } from '@/components/SmartImage';
import { StudentProfileModal } from '@/components/StudentProfileModal';
import { SunnSeal } from '@/components/SunnSeal';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import {
  BRIGHT_VALUES,
  CAMPUS_HERO_IMAGE,
  CAMPUS_STUDENTS_IMAGE,
  NameParts,
  SPSU_GALLERY_PHOTOS,
  STUDENT_AVATAR_IMAGE,
  STUDENTS_COURTYARD_IMAGE,
  STUDENTS_LIBRARY_IMAGE,
  SUNN_CAMPUSES,
  SUNN_COLLEGES,
  SUNN_LAB_IMAGE,
  SUNN_NEWS_ITEMS,
  SpsuGalleryPhoto,
  SunnCollege,
  SunnNewsItem,
  composeFullName,
  splitDisplayName,
} from '@/lib/portal-data';

type InfoModalType =
  | null
  | 'inquiry'
  | 'transparency'
  | 'charter'
  | 'privacy'
  | 'calendar';

const HERO_SLIDES = [
  {
    id: 'enrollment',
    image: CAMPUS_HERO_IMAGE,
    imageAlt: 'Solcrest Public State University Main Campus facade and landscaped grounds',
    eyebrow: 'Academic Year 2026–2027 • Public State University Admissions',
    ctaPrimaryType: 'freshman' as const,
    ctaSecondaryType: 'continuing' as const,
  },
  {
    id: 'science',
    image: SUNN_LAB_IMAGE,
    imageAlt: 'SPSU students in navy and gold ID lanyards collaborating in the public science and computing laboratory',
    eyebrow: 'Lux, Scientia, Servitium • Public Research & Technovation',
    title: 'Advancing science, sustainable agriculture, and digital innovation for the public good.',
    description:
      'Nine academic colleges and four tuition-free public campuses equipping Solcrest Scholars with applied research laboratories, licensure readiness, and community extension impact.',
    primaryLabel: 'Explore 9 Colleges',
    secondaryLabel: 'Start Enrollment',
  },
  {
    id: 'unifast',
    image: CAMPUS_STUDENTS_IMAGE,
    imageAlt: 'Solcrest Public State University campus courtyard bustling with students wearing matching royal navy and gold ID lanyards',
    eyebrow: 'Republic Act No. 10931 • 100% Tuition-Free Public University',
    title: 'Accessible, tuition-free public higher education for every qualified Solcrest Scholar.',
    description:
      'As a chartered public state university, eligible undergraduate students enjoy 100% free tuition under RA 10931 alongside CHED Tertiary Education Subsidy (TES) and DOST-SEI S&T scholarships.',
    primaryLabel: 'Verify Free Tuition (RA 10931)',
    secondaryLabel: 'View Enrollment Dates',
  },
];

const SECONDARY_NEWS_THUMBS: Record<string, { src: string; alt: string }> = {
  n2: {
    src: STUDENTS_COURTYARD_IMAGE,
    alt: 'Solcrest Scholars smiling together on campus courtyard steps wearing matching navy and gold ID lanyards',
  },
  n3: {
    src: STUDENTS_LIBRARY_IMAGE,
    alt: 'SPSU students researching and studying together in the university library wearing navy and gold ID lanyards',
  },
  n4: {
    src: CAMPUS_HERO_IMAGE,
    alt: 'Solcrest Public State University Main Campus administration and computing hall',
  },
};

const ENROLLMENT_STEPS = [
  {
    step: 1,
    title: 'Admissions & Clearance',
    desc: 'Verify Notice of Admission, submit SHS credentials, or clear departmental accountabilities.',
    icon: FileCheck,
  },
  {
    step: 2,
    title: 'Advising & Course Enlistment',
    desc: 'Confirm assigned freshman block schedule or enlist conflict-free continuing courses.',
    icon: BookOpen,
  },
  {
    step: 3,
    title: 'Verify Free Tuition (RA 10931)',
    desc: 'Confirm ₱0.00 net balance under RA 10931 Free Higher Education, or apply CHED TES & DOST-SEI grants.',
    icon: Sparkles,
  },
  {
    step: 4,
    title: 'RA 10931 Validation / Settlement',
    desc: 'Confirm ₱0.00 Free Higher Education validation directly, or settle non-covered fees via LandBank Link.Biz.',
    icon: CreditCard,
  },
  {
    step: 5,
    title: 'Official QR-Verified COR',
    desc: 'Generate, print, or download your Registrar-verified Certificate of Registration.',
    icon: FileText,
  },
  {
    step: 6,
    title: 'Student ID & IT Setup',
    desc: 'Upload portrait for your Digital SPSU ID and activate @solcrest.edu.ph email, LMS, and Wi-Fi.',
    icon: IdCard,
  },
  {
    step: 7,
    title: 'Solcrest Scholars Onboarding',
    desc: 'RSVP for Freshmen Orientation, schedule lab kit claiming, and check Day 1 classrooms.',
    icon: CheckCircle2,
  },
];

export function LandingPageClient() {
  const router = useRouter();
  const {
    hydrated,
    landingCms,
    setStudentType,
    goToStep,
    adminAuth,
    portal,
    studentProfile,
    signOutStudent,
    submitTicket,
    showToast,
  } = usePortal();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [collegeFilter, setCollegeFilter] = useState<'all' | 'undergraduate' | 'graduate'>('all');
  const [selectedCollege, setSelectedCollege] = useState<SunnCollege | null>(null);
  const [newsCategory, setNewsCategory] = useState<
    'All' | 'Announcements' | 'Academics' | 'Research' | 'BAC Notices'
  >('All');
  const [selectedNews, setSelectedNews] = useState<SunnNewsItem | null>(null);
  const [activeModal, setActiveModal] = useState<InfoModalType>(null);
  const [scheduleModalTab, setScheduleModalTab] = useState<null | 'results' | 'calendar'>(null);
  const [galleryFilter, setGalleryFilter] = useState<'All' | 'Campus Views' | 'Student Life'>('All');
  const [lightboxPhoto, setLightboxPhoto] = useState<SpsuGalleryPhoto | null>(null);
  const [heroPaused, setHeroPaused] = useState(false);

  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const anyModalOpen = Boolean(selectedCollege || selectedNews || activeModal || lightboxPhoto);
  useLockBodyScroll(anyModalOpen);

  // Close open modals on Escape and support arrow keys in photo lightbox
  useEffect(() => {
    if (!anyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCollege(null);
        setSelectedNews(null);
        setActiveModal(null);
        setLightboxPhoto(null);
      } else if (lightboxPhoto && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const idx = SPSU_GALLERY_PHOTOS.findIndex((p) => p.id === lightboxPhoto.id);
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (idx + delta + SPSU_GALLERY_PHOTOS.length) % SPSU_GALLERY_PHOTOS.length;
        setLightboxPhoto(SPSU_GALLERY_PHOTOS[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyModalOpen, lightboxPhoto]);

  // Gentle auto-advance for hero slides (paused on hover or open modal)
  useEffect(() => {
    if (heroPaused || anyModalOpen || scheduleModalTab !== null) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [heroPaused, anyModalOpen, scheduleModalTab]);

  // Inquiry modal form state (separate name parts)
  const [inqName, setInqName] = useState<NameParts | null>(null);
  const [inqCategory, setInqCategory] = useState('Admissions & Document Verification');
  const [inqSubject, setInqSubject] = useState('');
  const [inqMessage, setInqMessage] = useState('');

  const activeInqName = useMemo<NameParts>(() => {
    if (inqName) return inqName;
    if (studentProfile) {
      const parsed = splitDisplayName(studentProfile.fullName);
      return {
        firstName: studentProfile.firstName || parsed.firstName,
        middleName: studentProfile.middleName || parsed.middleName || '',
        lastName: studentProfile.lastName || parsed.lastName,
        suffix: studentProfile.suffix || parsed.suffix || '',
      };
    }
    return { firstName: '', middleName: '', lastName: '', suffix: '' };
  }, [inqName, studentProfile]);

  const enterPortal = (type: 'freshman' | 'continuing', step = 1) => {
    setStudentType(type);
    goToStep(step);
    router.push('/portal');
  };

  const filteredColleges = SUNN_COLLEGES.filter((c) =>
    collegeFilter === 'all' ? true : c.level === collegeFilter,
  );

  const filteredNews = SUNN_NEWS_ITEMS.filter((n) =>
    newsCategory === 'All' ? true : n.category === newsCategory,
  );

  const featuredNews = filteredNews.find((n) => n.featured) ?? filteredNews[0];
  const secondaryNews = filteredNews.filter((n) => n.id !== featuredNews?.id);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInqName.firstName.trim() || !activeInqName.lastName.trim()) {
      showToast('Please enter your first name and last name.', 'warning');
      return;
    }
    if (!inqSubject.trim() || !inqMessage.trim()) {
      showToast('Please complete both the subject and message fields.', 'warning');
      return;
    }
    submitTicket(
      inqSubject.trim(),
      inqCategory,
      inqMessage.trim(),
      composeFullName(activeInqName),
    );
    setInqSubject('');
    setInqMessage('');
    setActiveModal(null);
  };

  const currentSlide = HERO_SLIDES[activeSlide];

  if (!hydrated) {
    return (
      <InstitutionalLoader
        title="Solcrest Public State University"
        subtitle="Loading official tuition-free public university portal..."
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-surface">
      {/* 1. Philippine Public Government Utility Bar */}
      <div className="bg-sunn-navy-deep text-white/90 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-xs gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-bold tracking-wider text-sunn-gold shrink-0">
              GOVPH
            </span>
            <span className="hidden sm:inline text-white/30" aria-hidden="true">
              |
            </span>
            <span className="hidden sm:inline truncate text-white/80">
              Chartered Public State University · Official Web Portal of Solcrest Public State University (SPSU)
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal('transparency')}
              className="hidden md:inline hover:text-sunn-gold transition-colors whitespace-nowrap"
            >
              Transparency Seal
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('charter')}
              className="hidden md:inline hover:text-sunn-gold transition-colors whitespace-nowrap"
            >
              Citizen&apos;s Charter
            </button>
            <button
              type="button"
              onClick={() => enterPortal('freshman', 3)}
              className="hidden lg:inline hover:text-sunn-gold transition-colors whitespace-nowrap"
            >
              Free Tuition (RA 10931)
            </button>
            <Link
              href={adminAuth.authenticated ? '/admin/editor' : '/admin/login'}
              className="inline-flex items-center gap-1.5 text-white/85 hover:text-sunn-gold transition-colors whitespace-nowrap font-medium"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>{adminAuth.authenticated ? 'Admin CMS' : 'Staff Login'}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Institutional Header & Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b-2 border-sunn-gold shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-2.5 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-w-0 group">
            <SunnSeal className="w-11 h-11 shrink-0 transition-transform group-hover:scale-[1.03]" />
            <div className="min-w-0">
              <div className="font-display font-bold text-base sm:text-lg leading-tight text-light-primary tracking-tight truncate">
                Solcrest Public State University
              </div>
              <div className="text-[11px] sm:text-xs text-light-on-surface-variant tracking-wide truncate">
                Tuition-Free Public State University · <span className="italic">Lux, Scientia, Servitium</span>
              </div>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7 text-sm font-semibold text-light-on-surface">
            <a href="#academics" className="hover:text-light-primary transition-colors whitespace-nowrap shrink-0">
              Academics
            </a>
            <a href="#admissions" className="hover:text-light-primary transition-colors whitespace-nowrap shrink-0">
              Admissions
            </a>
            <a href="#news" className="hover:text-light-primary transition-colors whitespace-nowrap shrink-0">
              News &amp; Dates
            </a>
            <a href="#about" className="hover:text-light-primary transition-colors whitespace-nowrap shrink-0">
              About SPSU
            </a>
            <a href="#campuses" className="hover:text-light-primary transition-colors whitespace-nowrap shrink-0">
              Campuses
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            {studentProfile ? (
              <>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  title="Customize student profile"
                  className="btn-spsu-outline px-2.5 py-1.5 text-sm font-semibold text-light-primary border border-light-outline-variant rounded-lg hover:bg-light-surface-container-low inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SmartImage
                    src={portal.idPhotoUrl || studentProfile.photoURL || STUDENT_AVATAR_IMAGE}
                    alt={studentProfile.fullName}
                    className="w-6 h-6 rounded-full object-cover border border-sunn-gold shrink-0"
                    fallbackType="avatar"
                  />
                  <span>{studentProfile.fullName.split(' ')[0]}</span>
                  <UserCog className="w-3.5 h-3.5 text-light-on-surface-variant" aria-hidden="true" />
                </button>
                <Link
                  href="/portal"
                  className="btn-spsu-sheen px-3.5 py-2 text-sm font-semibold bg-light-primary text-white rounded-lg hover:bg-light-primary-container inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span>My Portal</span>
                  <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => void signOutStudent()}
                  className="btn-spsu-outline px-3 py-2 text-sm font-semibold text-light-on-surface-variant border border-light-outline-variant rounded-lg hover:text-light-error hover:border-light-error/40 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/student/login"
                  className="btn-spsu-outline px-3.5 py-2 text-sm font-semibold text-light-primary border border-light-outline-variant rounded-lg hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
                >
                  Student Sign In
                </Link>
                <Link
                  href="/student/login?mode=register"
                  className="btn-spsu-sheen px-4 py-2 text-sm font-semibold bg-light-primary text-white rounded-lg hover:bg-light-primary-container inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Create Account</span>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              key="mobile-nav-drawer"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden border-t border-light-outline-variant bg-white px-4 py-4 space-y-3 shadow-md"
            >
              <div className="grid grid-cols-2 gap-2 text-sm font-semibold text-light-on-surface">
                <a href="#academics" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-light-surface-container-low transition-colors">
                  Academics
                </a>
                <a href="#admissions" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-light-surface-container-low transition-colors">
                  Admissions
                </a>
                <a href="#news" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-light-surface-container-low transition-colors">
                  News &amp; Dates
                </a>
                <a href="#about" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-light-surface-container-low transition-colors">
                  About SPSU
                </a>
                <a href="#campuses" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-light-surface-container-low transition-colors">
                  Campuses
                </a>
                <Link
                  href={adminAuth.authenticated ? '/admin/editor' : '/admin/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-lg hover:bg-light-surface-container-low text-light-primary transition-colors"
                >
                  Staff CMS
                </Link>
              </div>
              <div className="flex gap-2 pt-2 border-t border-light-outline-variant">
                {studentProfile ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setProfileModalOpen(true);
                      }}
                      className="px-3 py-2.5 text-sm font-semibold text-light-primary border border-light-outline-variant rounded-lg inline-flex items-center gap-1.5"
                    >
                      <UserCog className="w-4 h-4" aria-hidden="true" />
                      <span>Profile</span>
                    </button>
                    <Link
                      href="/portal"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 py-2.5 text-center text-sm font-semibold bg-light-primary text-white rounded-lg"
                    >
                      My Portal
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        void signOutStudent();
                      }}
                      className="px-4 py-2.5 text-sm font-semibold text-light-on-surface-variant border border-light-outline-variant rounded-lg"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/student/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 py-2.5 text-center text-sm font-semibold text-light-primary border border-light-outline-variant rounded-lg"
                    >
                      Student Sign In
                    </Link>
                    <Link
                      href="/student/login?mode=register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 py-2.5 text-center text-sm font-semibold bg-light-primary text-white rounded-lg"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Admin-Published Eligibility Results Notification Bar & Calendar Modal */}
      <EligibilityNotificationBar
        externalOpen={scheduleModalTab !== null}
        externalInitialTab={scheduleModalTab ?? 'results'}
        onExternalClose={() => setScheduleModalTab(null)}
      />

      <main className="flex-1">
        {/* 3. Full-Bleed Institutional Hero Banner Slider */}
        <section
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          className="relative bg-sunn-navy-deep text-white overflow-hidden"
        >
          <div className="absolute inset-0">
            <AnimatePresence mode="sync">
              <motion.div
                key={currentSlide.id}
                initial={{ opacity: 0, scale: 1.035 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <SmartImage
                  src={currentSlide.image}
                  alt={currentSlide.imageAlt}
                  className="w-full h-full object-cover object-center"
                />
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-r from-[#071A33]/95 via-[#0B2545]/82 to-[#0B2545]/45" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071A33]/85 via-transparent to-[#071A33]/25" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22 lg:py-24">
            <div className="max-w-3xl">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSlide.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* Institutional Term / Slide Eyebrow */}
                  <div className="flex items-center gap-3 mb-5">
                    <span className="w-6 h-0.5 rounded-full bg-sunn-gold shrink-0" aria-hidden="true" />
                    <span className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-sunn-gold">
                      {activeSlide === 0
                        ? landingCms.enrollmentOpen
                          ? landingCms.termBadge
                          : 'Enrollment Period Closed · View Academic Calendar'
                        : currentSlide.eyebrow}
                    </span>
                  </div>

                  <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[3.1rem] leading-[1.12] tracking-tight text-white text-balance mb-5">
                    {activeSlide === 0 ? landingCms.heroTitle : currentSlide.title}
                  </h1>

                  <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl mb-8">
                    {activeSlide === 0 ? landingCms.heroDesc : currentSlide.description}
                  </p>

                  {/* Hero CTAs */}
                  <div className="flex flex-wrap items-center gap-3.5">
                    {activeSlide === 0 ? (
                      <>
                        <button
                          type="button"
                          onClick={() => enterPortal('freshman', 1)}
                          className="btn-spsu-sheen px-6 py-3.5 rounded-lg bg-sunn-gold text-sunn-navy-deep font-bold text-sm sm:text-base hover:bg-sunn-gold-hover inline-flex items-center gap-2 shadow-sm whitespace-nowrap"
                        >
                          <span>{landingCms.ctaFreshman}</span>
                          <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => enterPortal('continuing', 1)}
                          className="btn-spsu-outline px-6 py-3.5 rounded-lg border border-white/45 bg-white/10 backdrop-blur-xs text-white font-semibold text-sm sm:text-base hover:bg-white/20 inline-flex items-center gap-2 whitespace-nowrap"
                        >
                          <span>{landingCms.ctaContinuing}</span>
                        </button>
                      </>
                    ) : activeSlide === 1 ? (
                      <>
                        <a
                          href="#academics"
                          className="btn-spsu-sheen px-6 py-3.5 rounded-lg bg-sunn-gold text-sunn-navy-deep font-bold text-sm sm:text-base hover:bg-sunn-gold-hover inline-flex items-center gap-2 whitespace-nowrap"
                        >
                          <span>{currentSlide.primaryLabel}</span>
                          <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => enterPortal('freshman', 1)}
                          className="btn-spsu-outline px-6 py-3.5 rounded-lg border border-white/45 bg-white/10 text-white font-semibold text-sm sm:text-base hover:bg-white/20 whitespace-nowrap"
                        >
                          {currentSlide.secondaryLabel}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => enterPortal('freshman', 3)}
                          className="btn-spsu-sheen px-6 py-3.5 rounded-lg bg-sunn-gold text-sunn-navy-deep font-bold text-sm sm:text-base hover:bg-sunn-gold-hover inline-flex items-center gap-2 whitespace-nowrap"
                        >
                          <span>{currentSlide.primaryLabel}</span>
                          <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
                        </button>
                        <a
                          href="#news"
                          className="btn-spsu-outline px-6 py-3.5 rounded-lg border border-white/45 bg-white/10 text-white font-semibold text-sm sm:text-base hover:bg-white/20 whitespace-nowrap"
                        >
                          {currentSlide.secondaryLabel}
                        </a>
                      </>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Hero Slider Controls & Institutional Quick Facts */}
              <div className="mt-10 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-6">
                <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-xs sm:text-sm text-white/85">
                  <div>
                    <span className="font-display font-bold text-sunn-gold text-base tabular-nums">9</span>{' '}
                    Academic Colleges
                  </div>
                  <div>
                    <span className="font-display font-bold text-sunn-gold text-base tabular-nums">4</span>{' '}
                    Public Campuses
                  </div>
                  <div>
                    <span className="font-display font-bold text-sunn-gold text-base">RA 10931</span>{' '}
                    Tuition-Free Public School
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous hero slide"
                    onClick={() =>
                      setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                    }
                    className="w-8 h-8 rounded-md border border-white/25 bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1.5 px-1">
                    {HERO_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`View slide ${idx + 1}`}
                        onClick={() => setActiveSlide(idx)}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeSlide ? 'w-7 bg-sunn-gold' : 'w-2 bg-white/35 hover:bg-white/60'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Next hero slide"
                    onClick={() => setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
                    className="w-8 h-8 rounded-md border border-white/25 bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Quick Access Student Portals Bar */}
        <section aria-label="Quick access online portals" className="bg-white border-b border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-light-outline-variant/60">
              <Link
                href={studentProfile ? '/portal' : '/student/login'}
                className="flex items-center gap-3 py-4 px-3 sm:px-4 text-left hover:bg-light-surface-container-low transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-light-surface-container text-light-primary flex items-center justify-center shrink-0 group-hover:bg-light-primary group-hover:text-white transition-colors">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-light-primary truncate">
                    {studentProfile ? 'My SPSU Account' : 'Student Account'}
                  </div>
                  <div className="text-xs text-light-on-surface-variant truncate">
                    {studentProfile ? studentProfile.studentIdNumber : 'Sign In / Register'}
                  </div>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => enterPortal('freshman', 1)}
                className="flex items-center gap-3 py-4 px-3 sm:px-4 text-left hover:bg-light-surface-container-low transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-light-surface-container text-light-primary flex items-center justify-center shrink-0 group-hover:bg-light-primary group-hover:text-white transition-colors">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-light-primary truncate">Admissions</div>
                  <div className="text-xs text-light-on-surface-variant truncate">Freshmen Clearance</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => enterPortal('continuing', 2)}
                className="flex items-center gap-3 py-4 px-3 sm:px-4 text-left hover:bg-light-surface-container-low transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-light-surface-container text-light-primary flex items-center justify-center shrink-0 group-hover:bg-light-primary group-hover:text-white transition-colors">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-light-primary truncate">Course Enlistment</div>
                  <div className="text-xs text-light-on-surface-variant truncate">Continuing Scholars</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => enterPortal('freshman', 3)}
                className="flex items-center gap-3 py-4 px-3 sm:px-4 text-left hover:bg-light-surface-container-low transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-light-surface-container text-light-primary flex items-center justify-center shrink-0 group-hover:bg-light-primary group-hover:text-white transition-colors">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-light-primary truncate">Free Tuition</div>
                  <div className="text-xs text-light-on-surface-variant truncate">Verify RA 10931 (₱0)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => enterPortal('freshman', 5)}
                className="col-span-2 sm:col-span-1 flex items-center gap-3 py-4 px-3 sm:px-4 text-left hover:bg-light-surface-container-low transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-sunn-gold-soft text-light-primary flex items-center justify-center shrink-0 group-hover:bg-sunn-gold transition-colors">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-light-primary truncate">Official COR</div>
                  <div className="text-xs text-light-on-surface-variant truncate">QR Registration Form</div>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* 5. Academic Colleges & Programs Explorer */}
        <section id="academics" className="py-16 sm:py-20 bg-light-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-light-secondary mb-2">
                  Academic Offerings
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-light-primary tracking-tight">
                  Colleges &amp; Degree Programs
                </h2>
                <p className="text-sm sm:text-base text-light-on-surface-variant mt-2 max-w-2xl">
                  CHED-recognized undergraduate and postgraduate degrees spanning engineering, computing, agriculture, health sciences, fisheries, education, and public governance.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-light-outline-variant self-start md:self-auto">
                {(
                  [
                    { id: 'all', label: 'All Colleges (9)' },
                    { id: 'undergraduate', label: 'Undergraduate (8)' },
                    { id: 'graduate', label: 'Graduate School (1)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCollegeFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      collegeFilter === tab.id
                        ? 'bg-light-primary text-white'
                        : 'text-light-on-surface-variant hover:text-light-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredColleges.map((college) => (
                <article
                  key={college.code}
                  className="bg-white rounded-xl border border-light-outline-variant/80 p-6 flex flex-col justify-between hover:border-light-primary/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-light-on-surface-variant mb-3">
                      <span className="font-mono font-bold text-light-primary tracking-wider">
                        {college.code}
                      </span>
                      <span className="truncate">{college.campuses}</span>
                    </div>
                    <h3 className="font-display font-bold text-base sm:text-lg text-light-on-surface leading-snug mb-2">
                      {college.name}
                    </h3>
                    <p className="text-sm text-light-on-surface-variant leading-relaxed mb-4">
                      {college.summary}
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-light-on-surface border-t border-light-outline-variant/60 pt-3.5 mb-5">
                      {college.programs.slice(0, 3).map((prog) => (
                        <li key={prog} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-sunn-gold mt-1.5 shrink-0" />
                          <span>{prog}</span>
                        </li>
                      ))}
                      {college.programs.length > 3 && (
                        <li className="text-xs font-semibold text-light-primary pl-3.5">
                          +{college.programs.length - 3} more program{college.programs.length - 3 > 1 ? 's' : ''}
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/50">
                    <span className="text-xs text-light-on-surface-variant tabular-nums">
                      {college.programs.length} degree offerings
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedCollege(college)}
                      className="text-xs sm:text-sm font-bold text-light-primary hover:text-light-primary-container inline-flex items-center gap-1"
                    >
                      <span>View Programs</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Admissions Pathways & 7-Step Enrollment Process */}
        <section id="admissions" className="py-16 sm:py-20 bg-white border-y border-light-outline-variant/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-10">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-light-secondary mb-2">
                  Public University Online Registration
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-light-primary tracking-tight">
                  Select Your Solcrest Scholar Enrollment Pathway
                </h2>
                <p className="text-sm sm:text-base text-light-on-surface-variant mt-2">
                  Complete your entire registration online—from admissions verification and advising to UniFAST tuition assessment and QR-verified Certificate of Registration.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setScheduleModalTab('results')}
                  className="btn-spsu-outline px-4 py-2.5 rounded-lg border border-light-primary text-light-primary bg-white hover:bg-light-surface-container-low text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Check Eligibility Results</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleModalTab('calendar')}
                  className="btn-spsu-sheen px-4 py-2.5 rounded-lg bg-sunn-gold text-sunn-navy-deep hover:bg-sunn-gold-hover text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <span>Exam &amp; Interview Calendar</span>
                </button>
              </div>
            </div>

            {/* CMS-Controlled Student Pathway Cards */}
            {(landingCms.showFreshmanCard || landingCms.showContinuingCard) && (
              <div
                className={`grid grid-cols-1 ${
                  landingCms.showFreshmanCard && landingCms.showContinuingCard ? 'lg:grid-cols-2' : ''
                } gap-6 mb-14`}
              >
                {landingCms.showFreshmanCard && (
                  <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-sunn-gold" />
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-light-primary">
                          <GraduationCap className="w-4 h-4 text-light-primary" />
                          <span>Incoming First-Year &amp; Transferees</span>
                        </div>
                        <span className="text-xs font-mono font-semibold text-light-secondary">
                          Block Section
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-xl text-light-primary mb-2">
                        New Student &amp; Freshman Enrollment
                      </h3>
                      <p className="text-sm text-light-on-surface-variant leading-relaxed mb-5">
                        {landingCms.freshmanSub}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-light-on-surface mb-6">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>NOA &amp; Form 138 upload</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>Pre-assigned 21-unit block</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>RA 10931 UniFAST subsidy</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>Digital SPSU ID &amp; Orientation</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => enterPortal('freshman', 1)}
                      className="btn-spsu-sheen w-full sm:w-auto self-start px-5 py-3 rounded-lg bg-light-primary text-white font-semibold text-sm hover:bg-light-primary-container inline-flex items-center gap-2"
                    >
                      <span>{landingCms.ctaFreshman}</span>
                      <ArrowRight className="w-4 h-4 btn-arrow-right" />
                    </button>
                  </div>
                )}

                {landingCms.showContinuingCard && (
                  <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-light-primary" />
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-light-primary">
                          <Users className="w-4 h-4 text-light-primary" />
                          <span>Returning Solcrest Scholars</span>
                        </div>
                        <span className="text-xs font-mono font-semibold text-light-primary">
                          SIAS Self-Enlistment
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-xl text-light-primary mb-2">
                        Continuing Student SIAS Enlistment
                      </h3>
                      <p className="text-sm text-light-on-surface-variant leading-relaxed mb-5">
                        {landingCms.continuingSub}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-light-on-surface mb-6">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>GWA &amp; clearance verification</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>Conflict-checked timetable</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>RA 10931 &amp; OR verification</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                          <span>Instant QR-verified COR</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => enterPortal('continuing', 1)}
                      className="btn-spsu-outline w-full sm:w-auto self-start px-5 py-3 rounded-lg bg-white text-light-primary border border-light-primary font-semibold text-sm hover:bg-light-primary hover:text-white inline-flex items-center gap-2"
                    >
                      <span>{landingCms.ctaContinuing}</span>
                      <ArrowRight className="w-4 h-4 btn-arrow-right" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 7-Step Interactive Enrollment Roadmap */}
            <div>
              <div className="flex items-center justify-between gap-4 mb-5">
                <h3 className="font-display font-bold text-lg text-light-primary">
                  7-Step Guided Registration Workflow
                </h3>
                <span className="text-xs text-light-on-surface-variant hidden sm:inline">
                  Click any step to preview or continue in the portal
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {ENROLLMENT_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => enterPortal('freshman', item.step)}
                      className="text-left p-4 rounded-xl border border-light-outline-variant/80 bg-light-background hover:bg-white hover:border-light-primary/50 hover:shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-mono text-xs font-bold text-light-primary tabular-nums">
                            0{item.step}
                          </span>
                          <Icon className="w-4 h-4 text-light-on-surface-variant group-hover:text-light-primary transition-colors" />
                        </div>
                        <div className="font-display font-bold text-sm text-light-on-surface leading-snug mb-1.5">
                          {item.title}
                        </div>
                        <p className="text-xs text-light-on-surface-variant leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 7. News, Announcements, Important Dates & Registrar Desk */}
        <section id="news" className="py-16 sm:py-20 bg-light-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left 8 Columns: University News & Notices */}
              <div className="lg:col-span-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-light-secondary mb-1.5">
                      SPSU Public Information Office
                    </p>
                    <h2 className="font-display font-bold text-2xl sm:text-3xl text-light-primary tracking-tight">
                      News, Advisories &amp; BAC Notices
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['All', 'Announcements', 'Academics', 'Research', 'BAC Notices'] as const).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setNewsCategory(cat)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                            newsCategory === cat
                              ? 'bg-light-primary text-white'
                              : 'bg-white border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary'
                          }`}
                        >
                          {cat}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                {/* Featured Story */}
                {featuredNews && (
                  <article className="bg-white rounded-xl border border-light-outline-variant/80 overflow-hidden mb-5 shadow-xs">
                    <div className="grid grid-cols-1 md:grid-cols-12">
                      <div className="md:col-span-5 relative min-h-[220px] bg-sunn-navy-deep">
                        <SmartImage
                          src={SUNN_LAB_IMAGE}
                          alt="SPSU public university students collaborating in modern laboratory"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="md:col-span-7 p-6 flex flex-col justify-between">
                        <div>
                          <div className="text-xs font-semibold text-light-secondary mb-2">
                            {featuredNews.category} · <span className="text-light-on-surface-variant tabular-nums">{featuredNews.date}</span>
                          </div>
                          <h3 className="font-display font-bold text-lg sm:text-xl text-light-primary leading-snug mb-2.5">
                            {featuredNews.title}
                          </h3>
                          <p className="text-sm text-light-on-surface-variant leading-relaxed mb-5">
                            {featuredNews.excerpt}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/50">
                          <button
                            type="button"
                            onClick={() => setSelectedNews(featuredNews)}
                            className="text-sm font-bold text-light-primary hover:text-light-primary-container inline-flex items-center gap-1.5"
                          >
                            <span>Read Full Advisory</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => enterPortal('freshman', 1)}
                            className="text-xs font-semibold text-light-secondary hover:underline"
                          >
                            Open Enrollment Portal
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                )}

                {/* Secondary News List */}
                <div className="space-y-3.5">
                  {secondaryNews.map((item) => {
                    const thumb = SECONDARY_NEWS_THUMBS[item.id];
                    return (
                      <article
                        key={item.id}
                        className="bg-white rounded-xl border border-light-outline-variant/80 p-5 hover:border-light-primary/40 transition-colors flex flex-col sm:flex-row gap-4 items-start"
                      >
                        {thumb && (
                          <div className="w-full sm:w-36 h-40 sm:h-28 rounded-lg overflow-hidden bg-sunn-navy-deep shrink-0">
                            <SmartImage
                              src={thumb.src}
                              alt={thumb.alt}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-light-secondary mb-1.5">
                            {item.category} · <span className="text-light-on-surface-variant tabular-nums">{item.date}</span>
                          </div>
                          <h3 className="font-display font-bold text-base text-light-on-surface leading-snug mb-1.5">
                            {item.title}
                          </h3>
                          <p className="text-sm text-light-on-surface-variant leading-relaxed mb-3">
                            {item.excerpt}
                          </p>
                          <button
                            type="button"
                            onClick={() => setSelectedNews(item)}
                            className="text-xs font-bold text-light-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Read full notice</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Right 4 Columns: CMS-Synced Important Dates & Registrar Help Desk */}
              <aside className="lg:col-span-4 space-y-6">
                {/* Key Enrollment Dates (CMS-synced) */}
                <div className="bg-white rounded-xl border border-light-outline-variant/80 p-6">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2 text-light-primary">
                      <Calendar className="w-5 h-5" />
                      <h3 className="font-display font-bold text-lg">Important Dates</h3>
                    </div>
                    <span className="text-xs font-mono text-light-on-surface-variant">AY 2026–27</span>
                  </div>

                  <div className="space-y-1">
                    {landingCms.dates.map((d) => (
                      <div
                        key={d.id}
                        className={`py-3 px-3 rounded-lg transition-colors ${
                          d.highlight
                            ? 'bg-sunn-gold-soft/65 border border-sunn-gold/50'
                            : 'border-b border-light-outline-variant/50 last:border-b-0 rounded-none px-0'
                        }`}
                      >
                        <div className="text-xs font-bold text-light-primary tabular-nums mb-0.5">
                          {d.date}
                        </div>
                        <div className="text-sm text-light-on-surface font-medium leading-snug">
                          {d.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal('calendar')}
                    className="mt-5 w-full py-2.5 px-4 rounded-lg border border-light-outline-variant text-xs sm:text-sm font-semibold text-light-primary hover:bg-light-surface-container-low transition-colors"
                  >
                    View Full Academic Calendar
                  </button>
                </div>

                {/* Registrar & Admissions Help Desk (CMS-synced) */}
                <div className="bg-sunn-navy-deep text-white rounded-xl p-6 border border-white/10">
                  <div className="text-xs font-bold uppercase tracking-[0.15em] text-sunn-gold mb-2">
                    Student Support
                  </div>
                  <h3 className="font-display font-bold text-lg text-white mb-2">
                    Office of the University Registrar
                  </h3>
                  <p className="text-xs sm:text-sm text-white/75 leading-relaxed mb-5">
                    Need help with Notice of Admission, SIAS account recovery, UniFAST eligibility, or COR validation?
                  </p>

                  <div className="space-y-3 text-sm mb-6">
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-sunn-gold shrink-0" />
                      <span className="tabular-nums font-medium">{landingCms.hotline}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-sunn-gold shrink-0" />
                      <span className="truncate font-medium">{landingCms.email}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock className="w-4 h-4 text-sunn-gold shrink-0" />
                      <span className="text-white/85">{landingCms.hours}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal('inquiry')}
                    className="btn-spsu-sheen w-full py-2.5 px-4 rounded-lg bg-sunn-gold text-sunn-navy-deep font-bold text-sm hover:bg-sunn-gold-hover"
                  >
                    Submit Registrar Inquiry
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* 8. Institutional Identity: Vision, Mission & BRIGHT Core Values */}
        <section id="about" className="py-16 sm:py-22 bg-sunn-navy-deep text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-14">
              <div className="lg:col-span-5">
                <div className="flex items-center gap-3 mb-4">
                  <SunnSeal className="w-12 h-12 shrink-0" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.16em] text-sunn-gold">
                      Public State University Charter
                    </div>
                    <div className="font-display font-bold text-lg text-white">
                      Lux, Scientia, Servitium
                    </div>
                  </div>
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-white tracking-tight leading-tight mb-4">
                  Chartered Public Higher Education for Science, Technology &amp; Community Service
                </h2>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  Established as a public state university open to all qualified citizens, Solcrest Public State University (SPSU) delivers tuition-free undergraduate education under RA 10931 through instruction, applied research, public extension, and sustainable innovation.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="rounded-xl bg-white/6 border border-white/12 p-6">
                  <div className="text-xs font-bold uppercase tracking-[0.16em] text-sunn-gold mb-2">
                    University Vision
                  </div>
                  <p className="font-display text-base sm:text-lg font-semibold text-white leading-snug">
                    A premier, tuition-free public state university illuminating futures through science, scholarship, and inclusive civic service.
                  </p>
                </div>
                <div className="rounded-xl bg-white/6 border border-white/12 p-6">
                  <div className="text-xs font-bold uppercase tracking-[0.16em] text-sunn-gold mb-2">
                    University Mission
                  </div>
                  <p className="text-sm text-white/85 leading-relaxed">
                    To educate ethical, resilient, and globally competitive public scholars through accessible quality instruction, community-responsive research, and accountable public stewardship.
                  </p>
                </div>
              </div>
            </div>

            {/* BRIGHT Core Values */}
            <div className="border-t border-white/15 pt-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-sunn-gold mb-1">
                    Core Values
                  </p>
                  <h3 className="font-display font-bold text-xl sm:text-2xl text-white">
                    The B.R.I.G.H.T. Solcrest Scholars Standard
                  </h3>
                </div>
                <span className="text-xs text-white/65">
                  Guiding academic integrity &amp; public service
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                {BRIGHT_VALUES.map((val) => (
                  <div
                    key={val.word}
                    className="rounded-xl bg-white/5 border border-white/10 p-4 hover:bg-white/10 transition-colors"
                  >
                    <div className="font-display font-extrabold text-2xl text-sunn-gold leading-none mb-2">
                      {val.letter}
                    </div>
                    <div className="font-display font-bold text-sm text-white mb-1.5">
                      {val.word}
                    </div>
                    <p className="text-xs text-white/75 leading-relaxed">{val.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 9. Campus Views, Student Life Gallery & Four Public Campuses Directory */}
        <section id="campuses" className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-light-secondary mb-2">
                  Campus &amp; Scholar Photography
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-light-primary tracking-tight">
                  Inside Solcrest Public State University
                </h2>
                <p className="text-sm sm:text-base text-light-on-surface-variant mt-2">
                  Explore our Main Campus architecture and vibrant public university life—featuring Solcrest Scholars proudly wearing the official royal navy and golden-yellow SPSU ID laces across laboratories, libraries, and courtyards.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-light-surface-container-low p-1 rounded-lg border border-light-outline-variant self-start md:self-auto">
                {(
                  [
                    { id: 'All', label: 'All Photos (5)' },
                    { id: 'Campus Views', label: 'Campus Views (2)' },
                    { id: 'Student Life', label: 'Student Life (3)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGalleryFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      galleryFilter === tab.id
                        ? 'bg-light-primary text-white'
                        : 'text-light-on-surface-variant hover:text-light-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Official Main Campus Pair: Campus Only vs. Campus With Students */}
            {(galleryFilter === 'All' || galleryFilter === 'Campus Views') && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {SPSU_GALLERY_PHOTOS.filter((p) => p.category === 'Campus Views').map((photo) => (
                  <figure
                    key={photo.id}
                    className="group rounded-xl border border-light-outline-variant/80 bg-light-surface-container-low overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(photo)}
                      className="relative aspect-[16/9] w-full overflow-hidden bg-sunn-navy-deep text-left cursor-pointer"
                    >
                      <SmartImage
                        src={photo.src}
                        alt={photo.alt}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-sunn-navy-deep/85 text-white text-xs font-semibold opacity-90 group-hover:opacity-100 transition-opacity"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-sunn-gold" />
                        <span>View Full Photo</span>
                      </span>
                    </button>
                    <figcaption className="p-5 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-light-secondary mb-1">
                          {photo.id === 'campus-only' ? 'Campus Architecture Only' : 'Campus With Students'} ·{' '}
                          <span className="text-light-on-surface-variant font-normal">{photo.location}</span>
                        </div>
                        <h3 className="font-display font-bold text-lg text-light-primary leading-snug mb-1.5">
                          {photo.title}
                        </h3>
                        <p className="text-sm text-light-on-surface-variant leading-relaxed">
                          {photo.caption}
                        </p>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {/* Solcrest Scholars Student Life 3-Column Photo Grid */}
            {(galleryFilter === 'All' || galleryFilter === 'Student Life') && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
                {SPSU_GALLERY_PHOTOS.filter((p) => p.category === 'Student Life').map((photo) => (
                  <figure
                    key={photo.id}
                    className="group rounded-xl border border-light-outline-variant/80 bg-white overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(photo)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-sunn-navy-deep text-left cursor-pointer"
                    >
                      <SmartImage
                        src={photo.src}
                        alt={photo.alt}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2.5 right-2.5 p-2 rounded-md bg-sunn-navy-deep/85 text-sunn-gold opacity-90 group-hover:opacity-100 transition-opacity"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </button>
                    <figcaption className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-semibold text-light-secondary mb-1">
                          Student Life · <span className="text-light-on-surface-variant font-normal">{photo.location}</span>
                        </div>
                        <h3 className="font-display font-bold text-base text-light-primary leading-snug mb-1.5">
                          {photo.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-light-on-surface-variant leading-relaxed">
                          {photo.caption}
                        </p>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            {/* Four Public Campuses Directory */}
            <div className="pt-10 border-t border-light-outline-variant/80">
              <div className="max-w-2xl mb-8">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-light-secondary mb-2">
                  Public Campus Network
                </p>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-light-primary tracking-tight">
                  Our Four Public University Campuses
                </h3>
                <p className="text-sm text-light-on-surface-variant mt-1.5">
                  Strategically located across the Solcrest region to bring tuition-free public higher education closer to coastal, agricultural, and urban communities.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {SUNN_CAMPUSES.map((campus) => (
                  <div
                    key={campus.name}
                    className="rounded-xl border border-light-outline-variant/80 bg-light-surface-container-low p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <Building2 className="w-5 h-5 text-light-primary" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-light-secondary">
                          {campus.tag}
                        </span>
                      </div>
                      <h4 className="font-display font-bold text-base text-light-primary mb-2">
                        {campus.name}
                      </h4>
                      <div className="flex items-start gap-1.5 text-xs text-light-on-surface-variant mb-3">
                        <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-light-primary" />
                        <span>{campus.address}</span>
                      </div>
                    </div>
                    <p className="text-xs text-light-on-surface pt-3 border-t border-light-outline-variant/60 leading-relaxed">
                      {campus.focus}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Public State University Institutional Footer */}
      <footer className="bg-[#041122] text-white/80 border-t-4 border-sunn-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Institutional Identity */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <SunnSeal className="w-11 h-11 shrink-0" />
                <div>
                  <div className="font-display font-bold text-base text-white leading-tight">
                    Solcrest Public State University
                  </div>
                  <div className="text-xs text-sunn-gold">Lux, Scientia, Servitium</div>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                Sunrise Boulevard, Solcrest City, Philippines. A chartered, tuition-free Public State University committed to accessible, science-driven higher education for every citizen.
              </p>
            </div>

            {/* Online Student Portals */}
            <div className="lg:col-span-3">
              <h4 className="font-display font-bold text-sm text-white uppercase tracking-wider mb-4">
                Student Portals
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  {studentProfile ? (
                    <Link href="/portal" className="hover:text-sunn-gold transition-colors">
                      Open My Student Portal
                    </Link>
                  ) : (
                    <Link href="/student/login" className="hover:text-sunn-gold transition-colors">
                      Student Sign In &amp; Create Account
                    </Link>
                  )}
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => enterPortal('freshman', 1)}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    Freshman Admissions &amp; Docs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => enterPortal('continuing', 2)}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    SIAS Online Course Enlistment
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => enterPortal('freshman', 3)}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    Verify Free Tuition (RA 10931)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => enterPortal('freshman', 5)}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    QR-Verified Certificate of Registration
                  </button>
                </li>
                <li>
                  <Link
                    href={adminAuth.authenticated ? '/admin/editor' : '/admin/login'}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    Registrar &amp; Landing CMS
                  </Link>
                </li>
              </ul>
            </div>

            {/* Governance & Transparency */}
            <div className="lg:col-span-2">
              <h4 className="font-display font-bold text-sm text-white uppercase tracking-wider mb-4">
                Governance
              </h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('transparency')}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    Transparency Seal
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('charter')}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    Citizen&apos;s Charter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('privacy')}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    Data Privacy Notice
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal('calendar')}
                    className="hover:text-sunn-gold transition-colors"
                  >
                    Academic Calendar
                  </button>
                </li>
              </ul>
            </div>

            {/* Registrar Contact */}
            <div className="lg:col-span-3">
              <h4 className="font-display font-bold text-sm text-white uppercase tracking-wider mb-4">
                Registrar &amp; Admissions
              </h4>
              <ul className="space-y-2.5 text-sm text-white/75">
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-sunn-gold shrink-0" />
                  <span className="tabular-nums">{landingCms.hotline}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-sunn-gold shrink-0" />
                  <span className="truncate">{landingCms.email}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-sunn-gold shrink-0" />
                  <span>{landingCms.hours}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/55">
            <div>
              © 2026 Solcrest Public State University (SPSU) · Chartered Public State University · Republic of the Philippines
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1 text-white/70">
                <Landmark className="w-3.5 h-3.5 text-sunn-gold" />
                <span>Public State University · RA 10931</span>
              </span>
              <span className="inline-flex items-center gap-1 text-white/70">
                <ShieldCheck className="w-3.5 h-3.5 text-sunn-gold" />
                <span>NPC Data Privacy Compliant</span>
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* ================= MODALS ================= */}

      {/* College Program Detail Modal */}
      <AnimatePresence>
        {selectedCollege && (
          <motion.div
            key="modal-college"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
            onClick={() => setSelectedCollege(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto overscroll-contain p-6 sm:p-7 shadow-2xl border border-light-outline-variant"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <div className="text-xs font-mono font-bold text-light-secondary uppercase tracking-wider mb-1">
                    {selectedCollege.code} · {selectedCollege.campuses}
                  </div>
                  <h3 className="font-display font-bold text-xl text-light-primary leading-snug">
                    {selectedCollege.name}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setSelectedCollege(null)}
                  className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-light-on-surface-variant leading-relaxed mb-5">
                {selectedCollege.summary}
              </p>
              <div className="bg-light-surface-container-low rounded-xl p-4 mb-6">
                <div className="text-xs font-bold uppercase tracking-wider text-light-primary mb-2.5">
                  Degree Programs Offered
                </div>
                <ul className="space-y-2 text-sm text-light-on-surface">
                  {selectedCollege.programs.map((prog) => (
                    <li key={prog} className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      <span>{prog}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedCollege(null)}
                  className="px-4 py-2.5 rounded-lg border border-light-outline-variant text-sm font-semibold text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCollege(null);
                    enterPortal('freshman', 1);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Enroll in {selectedCollege.code}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* News Advisory Reader Modal */}
      <AnimatePresence>
        {selectedNews && (
          <motion.div
            key="modal-news"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
            onClick={() => setSelectedNews(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto overscroll-contain p-6 sm:p-7 shadow-2xl border border-light-outline-variant"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="text-xs font-semibold text-light-secondary">
                  {selectedNews.category} · <span className="text-light-on-surface-variant">{selectedNews.date}</span>
                </div>
                <button
                  type="button"
                  aria-label="Close advisory"
                  onClick={() => setSelectedNews(null)}
                  className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="font-display font-bold text-xl text-light-primary leading-snug mb-4">
                {selectedNews.title}
              </h3>
              <p className="text-sm text-light-on-surface leading-relaxed mb-4">
                {selectedNews.excerpt}
              </p>
              <p className="text-sm text-light-on-surface-variant leading-relaxed mb-6">
                Students, faculty, and external stakeholders may coordinate directly with the Office of the University Registrar at {landingCms.email} or call {landingCms.hotline} during official office hours ({landingCms.hours}) for detailed circulars and campus-specific guidelines.
              </p>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  className="px-4 py-2 rounded-lg border border-light-outline-variant text-sm font-semibold hover:bg-light-surface-container-low transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNews(null);
                    enterPortal('freshman', 1);
                  }}
                  className="px-4 py-2 rounded-lg bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors"
                >
                  Proceed to Enrollment Portal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Registrar Inquiry Modal */}
      <AnimatePresence>
        {activeModal === 'inquiry' && (
          <motion.div
            key="modal-inquiry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
            onClick={() => setActiveModal(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto overscroll-contain p-6 sm:p-7 shadow-2xl border border-light-outline-variant"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-display font-bold text-xl text-light-primary">
                    Registrar &amp; Admissions Help Desk
                  </h3>
                  <p className="text-xs text-light-on-surface-variant mt-0.5">
                    Tickets are routed directly to {landingCms.email}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setActiveModal(null)}
                  className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-3.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-light-primary mb-2.5">
                    Your Name (Separate Parts)
                  </div>
                  <NamePartsFields
                    idPrefix="landing-inquiry"
                    value={activeInqName}
                    onChange={setInqName}
                    compact
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-light-on-surface-variant mb-1">
                    Concern Category
                  </label>
                  <select
                    value={inqCategory}
                    onChange={(e) => setInqCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-light-outline-variant text-sm bg-white focus:outline-none focus:ring-2 focus:ring-light-primary"
                  >
                    <option>Admissions &amp; Document Verification</option>
                    <option>SIAS Course Enlistment &amp; Advising</option>
                    <option>UniFAST RA 10931 / Scholarship Grant</option>
                    <option>LandBank Link.Biz / Official Receipt</option>
                    <option>COR &amp; Student ID Issuance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-light-on-surface-variant mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={inqSubject}
                    onChange={(e) => setInqSubject(e.target.value)}
                    placeholder="Brief summary of your concern"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant text-sm focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-light-on-surface-variant mb-1">
                    Details
                  </label>
                  <textarea
                    rows={4}
                    value={inqMessage}
                    onChange={(e) => setInqMessage(e.target.value)}
                    placeholder="Include your Student ID or NOA number, campus, and college..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-light-outline-variant text-sm focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2.5 rounded-lg border border-light-outline-variant text-sm font-semibold hover:bg-light-surface-container-low transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors"
                  >
                    Submit Inquiry
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Governance / Academic Calendar Modals */}
      <AnimatePresence>
        {(activeModal === 'transparency' ||
          activeModal === 'charter' ||
          activeModal === 'privacy' ||
          activeModal === 'calendar') && (
          <motion.div
            key={`modal-info-${activeModal}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
            onClick={() => setActiveModal(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto overscroll-contain p-6 sm:p-7 shadow-2xl border border-light-outline-variant"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <h3 className="font-display font-bold text-xl text-light-primary">
                  {activeModal === 'transparency' && 'SPSU Philippine Transparency Seal'}
                  {activeModal === 'charter' && 'SPSU Citizen’s Charter (RA 11032)'}
                  {activeModal === 'privacy' && 'Data Privacy Notice (RA 10173)'}
                  {activeModal === 'calendar' && 'Academic Calendar — 1st Semester AY 2026–2027'}
                </h3>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setActiveModal(null)}
                  className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {activeModal === 'transparency' && (
                <div className="space-y-3 text-sm text-light-on-surface-variant leading-relaxed">
                  <p>
                    In compliance with the General Appropriations Act and National Budget Circular No. 542, Solcrest Public State University publishes its public mandates, annual financial reports, DBM-approved budgets, Annual Procurement Plan (APP), and System of Ranking Delivery Units.
                  </p>
                  <ul className="space-y-1.5 text-light-on-surface bg-light-surface-container-low p-4 rounded-xl">
                    <li>• Public State University Charter &amp; Board of Regents Resolutions</li>
                    <li>• FY 2026 Budget &amp; Financial Accountability Reports (BFAR)</li>
                    <li>• Annual Procurement Plan &amp; PhilGEPS Bid Notices</li>
                    <li>• ISO 9001:2015 Quality Management System Certification</li>
                  </ul>
                </div>
              )}

              {activeModal === 'charter' && (
                <div className="space-y-3 text-sm text-light-on-surface-variant leading-relaxed">
                  <p>
                    Under the Ease of Doing Business and Efficient Government Service Delivery Act (RA 11032), SPSU guarantees streamlined public frontline turnaround times:
                  </p>
                  <ul className="space-y-2 text-light-on-surface bg-light-surface-container-low p-4 rounded-xl">
                    <li><strong>Online Enrollment &amp; COR Issuance:</strong> Same-day automated verification</li>
                    <li><strong>Free Tuition (RA 10931) Verification:</strong> Instant ₱0.00 coverage confirmation</li>
                    <li><strong>Official Transcript / Certification:</strong> 3 working days</li>
                    <li><strong>Registrar Inquiry Resolution:</strong> Within 24 business hours</li>
                  </ul>
                </div>
              )}

              {activeModal === 'privacy' && (
                <div className="space-y-3 text-sm text-light-on-surface-variant leading-relaxed">
                  <p>
                    Solcrest Public State University processes student admissions, academic records, scholarship grants, and digital ID portraits strictly in accordance with the Data Privacy Act of 2012 (Republic Act No. 10173).
                  </p>
                  <p>
                    All uploaded credentials (Form 138, PSA Birth Certificate, Official Receipts) are restricted to authorized Registrar, Student Accounts, and CHED/UniFAST validation personnel.
                  </p>
                </div>
              )}

              {activeModal === 'calendar' && (
                <div className="space-y-3">
                  <div className="divide-y divide-light-outline-variant/60 bg-light-surface-container-low rounded-xl px-4 py-2">
                    {landingCms.dates.map((d) => (
                      <div key={d.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                        <span className="font-medium text-light-on-surface">{d.label}</span>
                        <span className="font-mono text-xs font-bold text-light-primary tabular-nums shrink-0">
                          {d.date}
                        </span>
                      </div>
                    ))}
                    <div className="py-3 flex items-center justify-between gap-4 text-sm">
                      <span className="font-medium text-light-on-surface">Midterm Examinations</span>
                      <span className="font-mono text-xs font-bold text-light-primary tabular-nums shrink-0">
                        Oct 19 – Oct 23, 2026
                      </span>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4 text-sm">
                      <span className="font-medium text-light-on-surface">Final Examinations</span>
                      <span className="font-mono text-xs font-bold text-light-primary tabular-nums shrink-0">
                        Dec 14 – Dec 18, 2026
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-5 py-2.5 rounded-lg bg-light-primary text-white text-sm font-semibold hover:bg-light-primary-container transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Resolution Campus & Student Photo Lightbox Modal */}
      <AnimatePresence>
        {lightboxPhoto && (() => {
          const currentIdx = SPSU_GALLERY_PHOTOS.findIndex((p) => p.id === lightboxPhoto.id);
          const handleStep = (delta: number) => {
            const nextIdx =
              (currentIdx + delta + SPSU_GALLERY_PHOTOS.length) % SPSU_GALLERY_PHOTOS.length;
            setLightboxPhoto(SPSU_GALLERY_PHOTOS[nextIdx]);
          };
          return (
            <motion.div
              key="modal-lightbox"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
              onClick={() => setLightboxPhoto(null)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto overscroll-contain shadow-2xl border border-light-outline-variant"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative bg-sunn-navy-deep aspect-[16/10] sm:aspect-[16/9] overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={lightboxPhoto.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="w-full h-full"
                    >
                      <SmartImage
                        src={lightboxPhoto.src}
                        alt={lightboxPhoto.alt}
                        className="w-full h-full object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                  <button
                    type="button"
                    aria-label="Close photo viewer"
                    onClick={() => setLightboxPhoto(null)}
                    className="absolute top-3 right-3 p-2 rounded-lg bg-sunn-navy-deep/85 text-white hover:bg-sunn-navy-deep transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => handleStep(-1)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-sunn-navy-deep/80 text-white hover:bg-sunn-navy-deep active:scale-95 transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => handleStep(1)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-sunn-navy-deep/80 text-white hover:bg-sunn-navy-deep active:scale-95 transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-light-secondary mb-1">
                      {lightboxPhoto.category} · <span className="text-light-on-surface-variant font-normal">{lightboxPhoto.location}</span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-light-primary">
                      {lightboxPhoto.title}
                    </h3>
                    <p className="text-sm text-light-on-surface-variant mt-1">
                      {lightboxPhoto.caption}
                    </p>
                  </div>
                  <div className="text-xs font-mono font-semibold text-light-on-surface-variant tabular-nums shrink-0">
                    {currentIdx + 1} / {SPSU_GALLERY_PHOTOS.length}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
      <StudentProfileModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
}
