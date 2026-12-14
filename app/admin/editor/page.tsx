'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Headphones,
  LayoutList,
  LogOut,
  Megaphone,
  Monitor,
  Pencil,
  Plus,
  RotateCcw,
  Smartphone,
  Trash2,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { AdminAdmissionsManager } from '@/components/AdminAdmissionsManager';
import { InstitutionalLoader } from '@/components/InstitutionalLoader';
import { usePortal } from '@/components/PortalProvider';
import { QuickGuideNotice } from '@/components/QuickGuideNotice';
import { SunnSeal } from '@/components/SunnSeal';
import { LandingCmsConfig } from '@/lib/portal-types';

export default function AdminEditorPage() {
  const router = useRouter();
  const {
    hydrated,
    landingCms,
    publishLandingCms,
    resetLandingCms,
    admissionsSchedule,
    resetAdmissionsSchedule,
    adminAuth,
    signOutAdmin,
    showToast,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<'cms' | 'calendar' | 'results'>('cms');
  const [draftOverride, setDraftOverride] = useState<LandingCmsConfig | null>(null);
  const [dirty, setDirty] = useState(false);
  const [justPublished, setJustPublished] = useState(false);
  const [sitePreviewOpen, setSitePreviewOpen] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');

  const draft = draftOverride ?? landingCms;
  const publishedQualifiersCount = admissionsSchedule.applicants.filter(
    (a) => a.status === 'published',
  ).length;

  useEffect(() => {
    if (hydrated && !adminAuth.authenticated) {
      router.replace('/admin/login');
    }
  }, [hydrated, adminAuth.authenticated, router]);

  const updateField = <K extends keyof LandingCmsConfig>(
    key: K,
    value: LandingCmsConfig[K],
  ) => {
    setDraftOverride((prev) => ({ ...(prev ?? landingCms), [key]: value }));
    setDirty(true);
    setJustPublished(false);
  };

  const handleDateChange = (idx: number, field: 'label' | 'date', val: string) => {
    setDraftOverride((prev) => {
      const base = prev ?? landingCms;
      return {
        ...base,
        dates: base.dates.map((d, i) => (i === idx ? { ...d, [field]: val } : d)),
      };
    });
    setDirty(true);
    setJustPublished(false);
  };

  const handleAddDate = () => {
    setDraftOverride((prev) => {
      const base = prev ?? landingCms;
      return {
        ...base,
        dates: [
          ...base.dates,
          {
            id: `d-${Date.now()}`,
            label: 'Late Enrollment Period',
            date: 'Aug 17 – Aug 21, 2026',
          },
        ],
      };
    });
    setDirty(true);
    setJustPublished(false);
  };

  const handleRemoveDate = (idx: number) => {
    setDraftOverride((prev) => {
      const base = prev ?? landingCms;
      return {
        ...base,
        dates: base.dates.filter((_, i) => i !== idx),
      };
    });
    setDirty(true);
    setJustPublished(false);
  };

  const handleReset = () => {
    resetLandingCms();
    setDraftOverride(null);
    setDirty(false);
    setJustPublished(false);
    showToast('Landing page content restored to institutional defaults.');
  };

  const handlePublish = () => {
    publishLandingCms(draft);
    setDraftOverride(null);
    setDirty(false);
    setJustPublished(true);
    showToast('Landing page changes published to the live student portal.');
  };

  const handleSignOut = () => {
    signOutAdmin();
    router.push('/admin/login');
  };

  if (!hydrated || !adminAuth.authenticated) {
    return (
      <InstitutionalLoader
        title="SPSU Admin CMS"
        subtitle="Verifying authorized public university staff session..."
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Admin Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b-2 border-sunn-gold">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <SunnSeal className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <div className="font-headline text-[16px] font-bold text-light-primary leading-tight truncate">
                SPSU Admin CMS
              </div>
              <div className="font-body text-[12px] text-light-on-surface-variant truncate">
                Solcrest Public State University • Public Portal Content Manager
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab === 'cms' ? (
              dirty ? (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-[12px] font-semibold">
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Unsaved Changes</span>
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Published</span>
                </span>
              )
            ) : (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-[12px] font-semibold ${
                  admissionsSchedule.banner.published
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {admissionsSchedule.banner.published
                    ? 'Notification Bar Live'
                    : 'Notification Bar Hidden'}
                </span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setSitePreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low font-label text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Preview Website</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low font-label text-[13px] font-semibold whitespace-nowrap shrink-0"
            >
              <span className="hidden md:inline">View Live Site</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>

            {activeTab === 'cms' ? (
              <>
                <button
                  type="button"
                  onClick={handleReset}
                  className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low font-label text-[14px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={handlePublish}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <UploadCloud className="w-4 h-4" aria-hidden="true" />
                  <span>Publish Changes</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void resetAdmissionsSchedule()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low font-label text-[13px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset Schedule Defaults</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="p-2 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/40 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Subheader & Admin Workspace Tabs */}
      <section className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-headline text-[22px] font-semibold text-light-on-surface">
                {activeTab === 'cms'
                  ? 'Edit Enrollment Landing Page'
                  : activeTab === 'calendar'
                    ? 'Exam & Interview Calendar Scheduler'
                    : 'Eligibility Results & Notification Bar'}
              </h1>
              <p className="font-body text-[14px] text-light-on-surface-variant">
                {activeTab === 'cms'
                  ? 'Update hero copy, enrollment status, key dates, and Registrar Help Desk details. Changes preview live on the right.'
                  : activeTab === 'calendar'
                    ? 'Assign specific calendar dates for Entrance Examinations and Admissions Interviews and allocate eligible applicants.'
                    : 'Publish who is eligible to partake in Entrance Exams or Admissions Interviews and control the live notification bar.'}
              </p>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-light-on-surface-variant shrink-0">
              <User className="w-4 h-4 text-light-primary" aria-hidden="true" />
              <span className="font-label text-[12px] font-semibold text-light-on-surface">
                {adminAuth.email}
              </span>
            </div>
          </div>

          <nav aria-label="Admin workspace sections" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('cms')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'cms'
                  ? 'border-light-primary bg-light-primary text-white'
                  : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
              }`}
            >
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span>Landing Page CMS</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'calendar'
                  ? 'border-light-primary bg-light-primary text-white'
                  : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
              }`}
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Exam &amp; Interview Calendar</span>
              <span className="font-mono text-[11px] opacity-85 tabular-nums">
                ({admissionsSchedule.slots.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('results')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'results'
                  ? 'border-light-primary bg-light-primary text-white'
                  : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
              }`}
            >
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              <span>Eligibility Results &amp; Notification Bar</span>
              <span className="font-mono text-[11px] opacity-85 tabular-nums">
                ({publishedQualifiersCount} live)
              </span>
            </button>
          </nav>
        </div>
      </section>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab !== 'cms' ? (
          <AdminAdmissionsManager view={activeTab} />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Editable Sections */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <QuickGuideNotice
              collapsible
              title="First-Time Landing Page CMS Reminder"
              steps={[
                'Edit the hero copy, enrollment status, important dates, pathway cards, or help desk details below—every change previews immediately on the right.',
                'Students will not see your edits until you click Publish Changes in the top navigation bar.',
                'Use the Exam & Interview Calendar and Eligibility Results tabs above to manage entrance exam dates and published qualifiers.',
              ]}
            />

            {/* Section 1: Hero & Term Status */}
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
              <header className="flex items-center justify-between gap-4 pb-3 border-b border-light-outline-variant">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-light-primary" aria-hidden="true" />
                  <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                    Hero Banner &amp; Enrollment Status
                  </h2>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.enrollmentOpen}
                    onChange={(e) => updateField('enrollmentOpen', e.target.checked)}
                    className="rounded border-light-outline text-light-primary focus:ring-light-primary"
                  />
                  <span className="font-label text-[12px] font-semibold text-light-on-surface">
                    Enrollment Open
                  </span>
                </label>
              </header>

              <div className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="input-term-badge"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                  >
                    Academic Term Badge
                  </label>
                  <input
                    id="input-term-badge"
                    type="text"
                    value={draft.termBadge}
                    onChange={(e) => updateField('termBadge', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="input-hero-title"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                  >
                    Hero Headline
                  </label>
                  <input
                    id="input-hero-title"
                    type="text"
                    value={draft.heroTitle}
                    onChange={(e) => updateField('heroTitle', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="input-hero-desc"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                  >
                    Hero Description
                  </label>
                  <textarea
                    id="input-hero-desc"
                    rows={3}
                    value={draft.heroDesc}
                    onChange={(e) => updateField('heroDesc', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="input-cta-freshman"
                      className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                    >
                      Primary Button (Freshman)
                    </label>
                    <input
                      id="input-cta-freshman"
                      type="text"
                      value={draft.ctaFreshman}
                      onChange={(e) => updateField('ctaFreshman', e.target.value)}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="input-cta-continuing"
                      className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                    >
                      Secondary Button (Continuing)
                    </label>
                    <input
                      id="input-cta-continuing"
                      type="text"
                      value={draft.ctaContinuing}
                      onChange={(e) => updateField('ctaContinuing', e.target.value)}
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </article>

            {/* Section 2: Key Enrollment Dates */}
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
              <header className="flex items-center justify-between gap-4 pb-3 border-b border-light-outline-variant">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-light-primary" aria-hidden="true" />
                  <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                    Important Dates &amp; Deadlines
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleAddDate}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-[12px] font-semibold text-light-primary cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Date</span>
                </button>
              </header>

              <div className="flex flex-col gap-3">
                {draft.dates.map((item, idx) => (
                  <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => handleDateChange(idx, 'label', e.target.value)}
                      aria-label="Event label"
                      className="sm:col-span-7 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-body text-[14px] text-light-on-surface"
                    />
                    <input
                      type="text"
                      value={item.date}
                      onChange={(e) => handleDateChange(idx, 'date', e.target.value)}
                      aria-label="Event date"
                      className="sm:col-span-4 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-mono text-[12px] text-light-primary tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveDate(idx)}
                      aria-label="Remove date"
                      className="sm:col-span-1 inline-flex items-center justify-center p-1.5 rounded border border-light-outline-variant text-light-error hover:bg-light-error-container cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </article>

            {/* Section 3: Pathway Cards Visibility & Copy */}
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
              <header className="flex items-center gap-2.5 pb-3 border-b border-light-outline-variant">
                <LayoutList className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  Student Pathway Cards
                </h2>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-[16px] font-semibold text-light-on-surface">
                      Freshman Pathway
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.showFreshmanCard}
                      onChange={(e) => updateField('showFreshmanCard', e.target.checked)}
                      aria-label="Show Freshman Pathway Card"
                      className="rounded border-light-outline text-light-primary focus:ring-light-primary"
                    />
                  </div>
                  <input
                    type="text"
                    value={draft.freshmanSub}
                    onChange={(e) => updateField('freshmanSub', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-[12px] text-light-on-surface"
                  />
                </div>

                <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-[16px] font-semibold text-light-on-surface">
                      Continuing Pathway
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.showContinuingCard}
                      onChange={(e) => updateField('showContinuingCard', e.target.checked)}
                      aria-label="Show Continuing Pathway Card"
                      className="rounded border-light-outline text-light-primary focus:ring-light-primary"
                    />
                  </div>
                  <input
                    type="text"
                    value={draft.continuingSub}
                    onChange={(e) => updateField('continuingSub', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-body text-[12px] text-light-on-surface"
                  />
                </div>
              </div>
            </article>

            {/* Section 4: Help Desk Contact Details */}
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
              <header className="flex items-center gap-2.5 pb-3 border-b border-light-outline-variant">
                <Headphones className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  Registrar &amp; Admissions Help Desk
                </h2>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="input-hotline"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                  >
                    Registrar Hotline
                  </label>
                  <input
                    id="input-hotline"
                    type="text"
                    value={draft.hotline}
                    onChange={(e) => updateField('hotline', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[12px] text-light-on-surface tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="input-email"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                  >
                    Admissions Email
                  </label>
                  <input
                    id="input-email"
                    type="email"
                    value={draft.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[12px] text-light-on-surface"
                  />
                </div>
                <div>
                  <label
                    htmlFor="input-hours"
                    className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
                  >
                    Office Hours
                  </label>
                  <input
                    id="input-hours"
                    type="text"
                    value={draft.hours}
                    onChange={(e) => updateField('hours', e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-[14px] text-light-on-surface"
                  />
                </div>
              </div>
            </article>
          </div>

          {/* RIGHT COLUMN: Live Landing Page Preview */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 flex flex-col gap-5">
            <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden">
              <header className="px-5 py-3.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-light-primary" aria-hidden="true" />
                  <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                    Live Landing Page Preview
                  </h2>
                </div>
                <span className="font-mono text-[12px] text-light-on-surface-variant">
                  solcrest.edu.ph
                </span>
              </header>

              <div className="p-5 flex flex-col gap-5">
                {/* Preview Hero */}
                <div className="p-4 rounded border border-light-primary bg-sunn-navy-deep text-white flex flex-col gap-3">
                  <span
                    className={`self-start inline-flex items-center gap-1.5 border-l-2 pl-2 font-label text-[11px] font-semibold uppercase tracking-wider ${
                      draft.enrollmentOpen
                        ? 'border-sunn-gold text-sunn-gold'
                        : 'border-white/50 text-white/75'
                    }`}
                  >
                    {draft.termBadge}
                  </span>
                  <h3 className="font-headline text-[17px] font-bold text-white leading-snug">
                    {draft.heroTitle}
                  </h3>
                  <p className="font-body text-[12px] text-white/80">
                    {draft.heroDesc}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="px-3 py-1.5 rounded bg-sunn-gold text-sunn-navy-deep font-label text-[11px] font-bold">
                      {draft.ctaFreshman}
                    </span>
                    <span className="px-3 py-1.5 rounded border border-white/40 text-white font-label text-[11px] font-semibold">
                      {draft.ctaContinuing}
                    </span>
                  </div>
                </div>

                {/* Preview Dates */}
                <div className="flex flex-col gap-2">
                  <div className="font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Key Dates Preview
                  </div>
                  <div className="divide-y divide-light-outline-variant rounded border border-light-outline-variant bg-light-surface-container-low">
                    {draft.dates.map((d) => (
                      <div
                        key={d.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
                      >
                        <span className="text-light-on-surface truncate">{d.label}</span>
                        <span className="font-mono text-[12px] text-light-primary tabular-nums shrink-0">
                          {d.date}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Preview Help Desk */}
                <div className="p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-1.5">
                  <div className="font-label text-[12px] font-semibold text-light-on-surface">
                    Help Desk Contact Preview
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-light-on-surface-variant">Hotline</span>
                    <span className="font-mono text-[12px] text-light-on-surface tabular-nums">
                      {draft.hotline}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-light-on-surface-variant">Email</span>
                    <span className="font-mono text-[12px] text-light-primary">
                      {draft.email}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-light-on-surface-variant">Hours</span>
                    <span className="font-body text-[12px] text-light-on-surface">
                      {draft.hours}
                    </span>
                  </div>
                </div>
              </div>
            </article>

            {justPublished && (
              <div className="rounded-xl border border-on-success-container bg-success-container text-on-success-container p-4 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div className="font-label text-[12px] font-semibold">
                  Landing page changes published to the live student portal.
                </div>
              </div>
            )}
          </aside>
        </div>
        )}
      </main>

      {sitePreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col p-3 sm:p-5"
          onClick={() => setSitePreviewOpen(false)}
        >
          <div
            className="w-full h-full max-w-7xl mx-auto rounded-2xl border border-light-outline-variant bg-white shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-light-outline-variant bg-light-surface-container-lowest">
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <span className="font-headline text-sm font-bold text-light-primary">
                  Live Website Preview (Admin Session Active)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-light-outline-variant p-0.5 bg-light-surface-container-low">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      previewViewport === 'desktop'
                        ? 'bg-light-primary text-white'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      previewViewport === 'mobile'
                        ? 'bg-light-primary text-white'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mobile</span>
                  </button>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-light-outline-variant text-xs font-semibold text-light-primary hover:bg-light-surface-container-low"
                >
                  <span>Open Full Page</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSitePreviewOpen(false)}
                  aria-label="Close live preview"
                  className="p-1.5 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-light-surface-container flex items-center justify-center p-2 sm:p-4 overflow-hidden">
              <iframe
                src="/"
                title="Solcrest Public State University Live Website Preview"
                className={`h-full bg-white rounded-xl border border-light-outline-variant shadow-sm transition-all ${
                  previewViewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
                }`}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
