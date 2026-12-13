'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Megaphone,
  Search,
  Trash2,
  UploadCloud,
  UserPlus,
} from 'lucide-react';
import {
  NameParts,
  SUNN_CAMPUSES,
  SUNN_COLLEGES,
  composeFullName,
  formatFormalName,
  getCollegeFullLabel,
} from '@/lib/portal-data';
import {
  AdmissionsScheduleSlot,
  EligibilityBannerConfig,
  EligibilityScope,
  EligibleApplicantRecord,
  SunnCampusName,
  SunnCollegeCode,
} from '@/lib/portal-types';
import { AdmissionsCalendar, formatReadableDate } from './AdmissionsCalendar';
import { NamePartsFields } from './NamePartsFields';
import { usePortal } from './PortalProvider';
import { QuickGuideNotice } from './QuickGuideNotice';

interface AdminAdmissionsManagerProps {
  view: 'calendar' | 'results';
}

function formatNowLabel(): string {
  return new Date().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function generateApplicantRef(): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  return `SPSU-2026-${num}`;
}

export function AdminAdmissionsManager({ view }: AdminAdmissionsManagerProps) {
  const { admissionsSchedule, saveAdmissionsScheduleState, showToast } = usePortal();

  const [saving, setSaving] = useState(false);

  // Notification bar draft override
  const [bannerOverride, setBannerOverride] = useState<EligibilityBannerConfig | null>(null);
  const bannerDraft = bannerOverride ?? admissionsSchedule.banner;

  // Add Eligible Applicant form state (separate name parts)
  const [newName, setNewName] = useState<NameParts>({
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
  });
  const [newRefNo, setNewRefNo] = useState('');
  const [newCampus, setNewCampus] = useState<SunnCampusName>('Solcrest Main Campus');
  const [newCollege, setNewCollege] = useState<SunnCollegeCode>('CICTE');
  const [newProgram, setNewProgram] = useState<string>(
    SUNN_COLLEGES.find((c) => c.code === 'CICTE')?.programs[0] || 'BS in Information Systems',
  );
  const [newEligibility, setNewEligibility] = useState<EligibilityScope>('both');
  const [newExamSlotId, setNewExamSlotId] = useState<string>('');
  const [newInterviewSlotId, setNewInterviewSlotId] = useState<string>('');
  const [newStatus, setNewStatus] = useState<'published' | 'draft'>('published');
  const [newRemarks, setNewRemarks] = useState('');

  // Roster filters
  const [rosterSearch, setRosterSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const examSlots = useMemo(
    () =>
      admissionsSchedule.slots
        .filter((s) => s.type === 'exam')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [admissionsSchedule.slots],
  );

  const interviewSlots = useMemo(
    () =>
      admissionsSchedule.slots
        .filter((s) => s.type === 'interview')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [admissionsSchedule.slots],
  );

  const programsForSelectedCollege = useMemo(() => {
    const col = SUNN_COLLEGES.find((c) => c.code === newCollege);
    return col ? col.programs : SUNN_COLLEGES[0].programs;
  }, [newCollege]);

  const publishedCount = useMemo(
    () => admissionsSchedule.applicants.filter((a) => a.status === 'published').length,
    [admissionsSchedule.applicants],
  );

  const draftCount = admissionsSchedule.applicants.length - publishedCount;

  const totalCapacity = useMemo(
    () => admissionsSchedule.slots.reduce((sum, s) => sum + s.capacity, 0),
    [admissionsSchedule.slots],
  );

  const assignedSeatTotal = useMemo(() => {
    let total = 0;
    for (const a of admissionsSchedule.applicants) {
      if (a.assignedExamSlotId) total += 1;
      if (a.assignedInterviewSlotId) total += 1;
    }
    return total;
  }, [admissionsSchedule.applicants]);

  const filteredApplicants = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return admissionsSchedule.applicants.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.firstName.toLowerCase().includes(q) ||
        a.lastName.toLowerCase().includes(q) ||
        a.referenceNo.toLowerCase().includes(q) ||
        a.collegeCode.toLowerCase().includes(q) ||
        a.program.toLowerCase().includes(q)
      );
    });
  }, [admissionsSchedule.applicants, rosterSearch, statusFilter]);

  const persist = async (
    nextState: typeof admissionsSchedule,
    successMsg: string,
  ) => {
    setSaving(true);
    try {
      await saveAdmissionsScheduleState(nextState);
      showToast(successMsg);
    } catch {
      showToast('Failed to save schedule changes. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Calendar handlers
  const handleAddSlot = (slotInput: Omit<AdmissionsScheduleSlot, 'id'>) => {
    const created: AdmissionsScheduleSlot = {
      ...slotInput,
      id: `slot-${Date.now()}`,
    };
    const nextSlots = [...admissionsSchedule.slots, created].sort((a, b) =>
      a.date.localeCompare(b.date),
    );
    void persist(
      { ...admissionsSchedule, slots: nextSlots },
      `Scheduled ${created.type === 'exam' ? 'Entrance Exam' : 'Admissions Interview'} on ${formatReadableDate(created.date)}.`,
    );
  };

  const handleRemoveSlot = (slotId: string) => {
    const nextSlots = admissionsSchedule.slots.filter((s) => s.id !== slotId);
    const nextApplicants = admissionsSchedule.applicants.map((a) => ({
      ...a,
      assignedExamSlotId: a.assignedExamSlotId === slotId ? null : a.assignedExamSlotId,
      assignedInterviewSlotId:
        a.assignedInterviewSlotId === slotId ? null : a.assignedInterviewSlotId,
    }));
    void persist(
      { ...admissionsSchedule, slots: nextSlots, applicants: nextApplicants },
      'Schedule session removed from the calendar.',
    );
  };

  const handleAssignApplicantToSlot = (
    applicantId: string,
    slot: AdmissionsScheduleSlot,
  ) => {
    const target = admissionsSchedule.applicants.find((a) => a.id === applicantId);
    if (!target) return;
    const nextApplicants = admissionsSchedule.applicants.map((a) => {
      if (a.id !== applicantId) return a;
      return {
        ...a,
        assignedExamSlotId: slot.type === 'exam' ? slot.id : a.assignedExamSlotId,
        assignedInterviewSlotId:
          slot.type === 'interview' ? slot.id : a.assignedInterviewSlotId,
        updatedAt: formatNowLabel(),
      };
    });
    void persist(
      { ...admissionsSchedule, applicants: nextApplicants },
      `Assigned ${formatFormalName(target, target.fullName)} to ${formatReadableDate(slot.date)}.`,
    );
  };

  // Notification bar handlers
  const handleUpdateBannerField = <K extends keyof EligibilityBannerConfig>(
    field: K,
    value: EligibilityBannerConfig[K],
  ) => {
    setBannerOverride((prev) => ({ ...(prev ?? admissionsSchedule.banner), [field]: value }));
  };

  const handleSaveBanner = async (publishNow?: boolean) => {
    const nextBanner: EligibilityBannerConfig = {
      ...bannerDraft,
      published: publishNow !== undefined ? publishNow : bannerDraft.published,
      publishedAt: formatNowLabel(),
    };
    setBannerOverride(null);
    await persist(
      { ...admissionsSchedule, banner: nextBanner },
      nextBanner.published
        ? 'Eligibility notification bar published live across the portal and landing page.'
        : 'Eligibility notification bar hidden from public view.',
    );
  };

  // Applicant roster handlers
  const handleCollegeChange = (code: SunnCollegeCode) => {
    setNewCollege(code);
    const col = SUNN_COLLEGES.find((c) => c.code === code);
    if (col && col.programs.length > 0) {
      setNewProgram(col.programs[0]);
    }
  };

  const handleAddApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.firstName.trim() || !newName.lastName.trim()) {
      showToast('Please enter the applicant first name and last name.', 'warning');
      return;
    }

    const fullName = composeFullName(newName);
    const record: EligibleApplicantRecord = {
      id: `elig-${Date.now()}`,
      firstName: newName.firstName.trim(),
      middleName: newName.middleName?.trim() || '',
      lastName: newName.lastName.trim(),
      suffix: newName.suffix?.trim() || '',
      fullName,
      referenceNo: newRefNo.trim() || generateApplicantRef(),
      campus: newCampus,
      collegeCode: newCollege,
      program: newProgram,
      eligibility: newEligibility,
      assignedExamSlotId:
        newEligibility === 'interview' ? null : newExamSlotId || null,
      assignedInterviewSlotId:
        newEligibility === 'exam' ? null : newInterviewSlotId || null,
      status: newStatus,
      remarks: newRemarks.trim(),
      updatedAt: formatNowLabel(),
    };

    const nextBanner: EligibilityBannerConfig = {
      ...admissionsSchedule.banner,
      publishedAt: formatNowLabel(),
    };

    await persist(
      {
        ...admissionsSchedule,
        banner: nextBanner,
        applicants: [record, ...admissionsSchedule.applicants],
      },
      record.status === 'published'
        ? `${formatFormalName(record, record.fullName)} added and published to the eligibility roster.`
        : `${formatFormalName(record, record.fullName)} saved as a draft qualifier.`,
    );

    setNewName({ firstName: '', middleName: '', lastName: '', suffix: '' });
    setNewRefNo('');
    setNewRemarks('');
  };

  const handleUpdateApplicant = (
    applicantId: string,
    patch: Partial<EligibleApplicantRecord>,
    message: string,
  ) => {
    const nextApplicants = admissionsSchedule.applicants.map((a) =>
      a.id === applicantId ? { ...a, ...patch, updatedAt: formatNowLabel() } : a,
    );
    void persist({ ...admissionsSchedule, applicants: nextApplicants }, message);
  };

  const handleRemoveApplicant = (applicant: EligibleApplicantRecord) => {
    const nextApplicants = admissionsSchedule.applicants.filter(
      (a) => a.id !== applicant.id,
    );
    void persist(
      { ...admissionsSchedule, applicants: nextApplicants },
      `Removed ${formatFormalName(applicant, applicant.fullName)} from the eligibility roster.`,
    );
  };

  const handlePublishAllDrafts = () => {
    if (draftCount === 0) return;
    const now = formatNowLabel();
    const nextApplicants = admissionsSchedule.applicants.map((a) =>
      a.status === 'draft' ? { ...a, status: 'published' as const, updatedAt: now } : a,
    );
    void persist(
      {
        ...admissionsSchedule,
        banner: { ...admissionsSchedule.banner, published: true, publishedAt: now },
        applicants: nextApplicants,
      },
      `Published ${draftCount} draft qualifier${draftCount === 1 ? '' : 's'} and updated the live notification bar.`,
    );
  };

  if (view === 'calendar') {
    return (
      <div className="flex flex-col gap-6">
        <QuickGuideNotice
          collapsible
          title="Calendar Scheduling Quick Guide"
          steps={[
            'Click any date on the calendar below, then use the Schedule Session form on the right to add an Entrance Exam Day (navy) or Interview Day (gold).',
            'Click an existing highlighted date to inspect its room capacity, remove outdated slots, or assign eligible applicants directly from the dropdown.',
            'Switch to Eligibility Results & Notification Bar whenever you are ready to add new qualifiers or broadcast the schedule publicly.',
          ]}
        />

        {/* Flat KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-light-outline-variant bg-white p-4">
            <div className="font-label text-xs font-semibold text-light-on-surface-variant">
              Entrance Exam Days
            </div>
            <div className="font-display text-2xl font-bold text-light-primary mt-1 tabular-nums">
              {examSlots.length}
            </div>
          </div>
          <div className="rounded-xl border border-light-outline-variant bg-white p-4">
            <div className="font-label text-xs font-semibold text-light-on-surface-variant">
              Interview Days
            </div>
            <div className="font-display text-2xl font-bold text-amber-700 mt-1 tabular-nums">
              {interviewSlots.length}
            </div>
          </div>
          <div className="rounded-xl border border-light-outline-variant bg-white p-4">
            <div className="font-label text-xs font-semibold text-light-on-surface-variant">
              Assigned Bookings
            </div>
            <div className="font-display text-2xl font-bold text-light-on-surface mt-1 tabular-nums">
              {assignedSeatTotal} / {totalCapacity}
            </div>
          </div>
          <div className="rounded-xl border border-light-outline-variant bg-white p-4">
            <div className="font-label text-xs font-semibold text-light-on-surface-variant">
              Published Qualifiers
            </div>
            <div className="font-display text-2xl font-bold text-on-success-container mt-1 tabular-nums">
              {publishedCount}
            </div>
          </div>
        </div>

        <AdmissionsCalendar
          mode="admin"
          slots={admissionsSchedule.slots}
          applicants={admissionsSchedule.applicants}
          onAddSlot={handleAddSlot}
          onRemoveSlot={handleRemoveSlot}
          onAssignApplicantToSlot={handleAssignApplicantToSlot}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Notification Bar Publisher */}
      <article className="rounded-xl border border-light-outline-variant bg-white p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-4 h-4 text-light-primary" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Public Eligibility Notification Bar
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Publish or update the announcement bar displayed at the top of the SPSU Landing Page and Student Portal.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low">
              <input
                type="checkbox"
                checked={bannerDraft.published}
                onChange={(e) => handleUpdateBannerField('published', e.target.checked)}
                className="rounded border-light-outline text-light-primary focus:ring-light-primary"
              />
              <span className="font-label text-xs font-semibold text-light-on-surface">
                {bannerDraft.published ? 'Visible on Live Portal' : 'Hidden (Draft)'}
              </span>
            </label>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveBanner()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-50 font-label text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
              <span>Save &amp; Publish Bar</span>
            </button>
          </div>
        </header>

        <QuickGuideNotice
          compact
          collapsible
          title="How to publish eligibility results to students"
          steps={[
            'Write a clear headline and summary below—the Live Notification Bar Preview on the right updates as you type.',
            'Keep Visible on Live Portal checked, then click Save & Publish Bar to show the announcement banner across the SPSU Landing Page and Student Portal.',
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            <div>
              <label
                htmlFor="notif-headline"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Notification Bar Headline
              </label>
              <input
                id="notif-headline"
                type="text"
                value={bannerDraft.headline}
                onChange={(e) => handleUpdateBannerField('headline', e.target.value)}
                placeholder="AY 2026–2027 Entrance Exam & Admissions Interview Qualifiers Published"
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="notif-summary"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Notification Summary Message
              </label>
              <textarea
                id="notif-summary"
                rows={2}
                value={bannerDraft.summary}
                onChange={(e) => handleUpdateBannerField('summary', e.target.value)}
                placeholder="Check if you are eligible to take the SPSU Entrance Examination or Admissions Interview and confirm your scheduled testing day."
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-label text-xs font-semibold text-light-on-surface-variant">
                  Focus Category:
                </span>
                {(
                  [
                    { id: 'all', label: 'Exam & Interview' },
                    { id: 'exam', label: 'Entrance Exams' },
                    { id: 'interview', label: 'Interviews' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleUpdateBannerField('highlightCategory', opt.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      bannerDraft.highlightCategory === opt.id
                        ? 'border-light-primary bg-light-primary text-white'
                        : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                Last published: {admissionsSchedule.banner.publishedAt}
              </span>
            </div>
          </div>

          {/* Exact Live Bar Preview */}
          <div className="lg:col-span-5 flex flex-col gap-2">
            <div className="font-label text-xs font-semibold text-light-on-surface-variant">
              Live Notification Bar Preview
            </div>
            <div
              className={`rounded-xl border p-4 flex flex-col gap-3 ${
                bannerDraft.published
                  ? 'bg-sunn-gold-soft/90 border-sunn-gold/70 text-sunn-navy-deep'
                  : 'bg-light-surface-container-low border-dashed border-light-outline-variant text-light-on-surface-variant'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-md bg-sunn-navy-deep text-sunn-gold flex items-center justify-center shrink-0">
                  <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-xs leading-snug">
                    {bannerDraft.headline || 'Untitled Notification'}
                  </div>
                  <p className="text-[11px] opacity-85 mt-0.5 leading-relaxed">
                    {bannerDraft.summary}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sunn-navy-deep/15">
                <span className="font-mono text-[11px] font-semibold tabular-nums">
                  {publishedCount} published qualifiers
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded bg-sunn-navy-deep text-white text-[11px] font-semibold">
                    Check Eligibility Results
                  </span>
                  <span className="px-2 py-1 rounded border border-sunn-navy-deep/30 bg-white/80 text-sunn-navy-deep text-[11px] font-semibold inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    <span>Calendar</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* 2. Add Eligible Applicant Form */}
      <article className="rounded-xl border border-light-outline-variant bg-white p-6 flex flex-col gap-5">
        <header className="flex items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-4 h-4 text-light-primary" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Add Eligible Applicant &amp; Assign Schedule
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Add qualified examinees or interviewees using separate name fields and assign their Exam and Interview dates.
              </p>
            </div>
          </div>
        </header>

        <QuickGuideNotice
          compact
          title="Reminder for adding qualifiers"
          summary="Enter the applicant's First Name, Middle Name, Last Name, and Suffix in separate boxes. Leave Reference No. blank to auto-generate one, select whether they qualify for the Entrance Exam, Interview, or both, and pick their assigned dates if already decided."
        />

        <form onSubmit={handleAddApplicant} className="flex flex-col gap-4">
          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-4">
            <div className="font-label text-[11px] font-bold uppercase tracking-wider text-light-primary mb-2.5">
              Applicant Name (Separate Fields)
            </div>
            <NamePartsFields
              idPrefix="admin-eligible"
              value={newName}
              onChange={setNewName}
              compact
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="elig-ref"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Applicant Reference / ID No.
              </label>
              <input
                id="elig-ref"
                type="text"
                value={newRefNo}
                onChange={(e) => setNewRefNo(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="elig-campus"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Campus
              </label>
              <select
                id="elig-campus"
                value={newCampus}
                onChange={(e) => setNewCampus(e.target.value as SunnCampusName)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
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
                htmlFor="elig-college"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                College
              </label>
              <select
                id="elig-college"
                value={newCollege}
                onChange={(e) => handleCollegeChange(e.target.value as SunnCollegeCode)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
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
                htmlFor="elig-program"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Degree Program
              </label>
              <select
                id="elig-program"
                value={newProgram}
                onChange={(e) => setNewProgram(e.target.value)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                {programsForSelectedCollege.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="elig-scope"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Eligibility Qualification
              </label>
              <select
                id="elig-scope"
                value={newEligibility}
                onChange={(e) => setNewEligibility(e.target.value as EligibilityScope)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="both">Eligible for Exam &amp; Interview</option>
                <option value="exam">Eligible for Entrance Exam Only</option>
                <option value="interview">Eligible for Interview Only</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="elig-exam-slot"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Assign Exam Day
              </label>
              <select
                id="elig-exam-slot"
                disabled={newEligibility === 'interview'}
                value={newExamSlotId}
                onChange={(e) => setNewExamSlotId(e.target.value)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface disabled:opacity-50 focus:border-light-primary focus:outline-none"
              >
                <option value="">Unassigned (select later)</option>
                {examSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {formatReadableDate(slot.date)} · {slot.timeSlot} ({slot.venue})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="elig-interview-slot"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Assign Interview Day
              </label>
              <select
                id="elig-interview-slot"
                disabled={newEligibility === 'exam'}
                value={newInterviewSlotId}
                onChange={(e) => setNewInterviewSlotId(e.target.value)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface disabled:opacity-50 focus:border-light-primary focus:outline-none"
              >
                <option value="">Unassigned (select later)</option>
                {interviewSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {formatReadableDate(slot.date)} · {slot.timeSlot} ({slot.venue})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="elig-status"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Publish Status
              </label>
              <select
                id="elig-status"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as 'published' | 'draft')}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="published">Publish Immediately</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label
                htmlFor="elig-remarks"
                className="block font-label text-xs font-semibold text-light-on-surface mb-1"
              >
                Admissions Remarks / Instructions (Optional)
              </label>
              <input
                id="elig-remarks"
                type="text"
                value={newRemarks}
                onChange={(e) => setNewRemarks(e.target.value)}
                placeholder="e.g., Bring SHS Grade 12 Report Card and valid school ID."
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-50 font-label text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Add to Eligibility Results</span>
            </button>
          </div>
        </form>
      </article>

      {/* 3. Eligible Applicants Roster & Day Assignment Table */}
      <article className="rounded-xl border border-light-outline-variant bg-white overflow-hidden">
        <header className="px-6 py-4 border-b border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              Eligible Applicants Roster ({admissionsSchedule.applicants.length})
            </h2>
            <p className="font-body text-xs text-light-on-surface-variant tabular-nums">
              {publishedCount} published on notification bar · {draftCount} draft
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder="Search applicant, ref #, college..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-light-outline-variant bg-white text-xs text-light-on-surface focus:border-light-primary focus:outline-none w-52 sm:w-60"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-light-outline-variant">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'published', label: 'Published' },
                  { id: 'draft', label: 'Draft' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-light-primary text-white'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {draftCount > 0 && (
              <button
                type="button"
                disabled={saving}
                onClick={handlePublishAllDrafts}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sunn-gold text-sunn-navy-deep hover:bg-sunn-gold-hover font-label text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Publish All Drafts ({draftCount})</span>
              </button>
            )}
          </div>
        </header>

        <div className="px-6 py-3 border-b border-light-outline-variant bg-white">
          <QuickGuideNotice
            compact
            title="Managing the published roster"
            summary="Use the dropdowns in each row to change an applicant's eligibility or reassign their Exam and Interview dates immediately. Click Published or Draft on the right to control who appears in the public notification bar."
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead className="bg-light-surface-container-low/60 border-b border-light-outline-variant text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
              <tr>
                <th className="px-4 py-3">Applicant &amp; Ref #</th>
                <th className="px-4 py-3">College &amp; Program</th>
                <th className="px-4 py-3">Eligibility</th>
                <th className="px-4 py-3">Assigned Exam Day</th>
                <th className="px-4 py-3">Assigned Interview Day</th>
                <th className="px-4 py-3 text-right">Visibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/70 text-xs">
              {filteredApplicants.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-light-on-surface-variant"
                  >
                    No applicants match your current filter.
                  </td>
                </tr>
              ) : (
                filteredApplicants.map((app) => (
                  <tr
                    key={app.id}
                    className="hover:bg-light-surface-container-low/40 transition-colors"
                  >
                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold text-light-on-surface text-sm">
                        {formatFormalName(app, app.fullName)}
                      </div>
                      <div className="font-mono text-[11px] text-light-primary tabular-nums">
                        {app.referenceNo}
                      </div>
                      {app.remarks && (
                        <div className="text-[11px] text-light-on-surface-variant mt-0.5 max-w-[220px]">
                          {app.remarks}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold text-light-primary max-w-[230px] leading-snug">
                        {getCollegeFullLabel(app.collegeCode)}
                      </div>
                      <div className="text-light-on-surface-variant max-w-[230px] mt-0.5">
                        {app.program}
                      </div>
                    </td>

                    <td className="px-4 py-3 align-top">
                      <select
                        aria-label={`Eligibility for ${app.fullName}`}
                        value={app.eligibility}
                        onChange={(e) => {
                          const nextScope = e.target.value as EligibilityScope;
                          handleUpdateApplicant(
                            app.id,
                            {
                              eligibility: nextScope,
                              assignedExamSlotId:
                                nextScope === 'interview' ? null : app.assignedExamSlotId,
                              assignedInterviewSlotId:
                                nextScope === 'exam' ? null : app.assignedInterviewSlotId,
                            },
                            `Updated eligibility for ${formatFormalName(app, app.fullName)}.`,
                          );
                        }}
                        className="rounded border border-light-outline-variant bg-white px-2 py-1.5 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
                      >
                        <option value="both">Exam &amp; Interview</option>
                        <option value="exam">Exam Only</option>
                        <option value="interview">Interview Only</option>
                      </select>
                    </td>

                    <td className="px-4 py-3 align-top">
                      {app.eligibility === 'interview' ? (
                        <span className="text-light-on-surface-variant">Not required</span>
                      ) : (
                        <select
                          aria-label={`Assigned exam day for ${app.fullName}`}
                          value={app.assignedExamSlotId || ''}
                          onChange={(e) =>
                            handleUpdateApplicant(
                              app.id,
                              { assignedExamSlotId: e.target.value || null },
                              `Updated exam schedule for ${formatFormalName(app, app.fullName)}.`,
                            )
                          }
                          className="rounded border border-light-outline-variant bg-white px-2 py-1.5 text-xs text-light-on-surface max-w-[210px] focus:border-light-primary focus:outline-none"
                        >
                          <option value="">Unassigned</option>
                          {examSlots.map((slot) => (
                            <option key={slot.id} value={slot.id}>
                              {formatReadableDate(slot.date)} · {slot.timeSlot}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top">
                      {app.eligibility === 'exam' ? (
                        <span className="text-light-on-surface-variant">Not required</span>
                      ) : (
                        <select
                          aria-label={`Assigned interview day for ${app.fullName}`}
                          value={app.assignedInterviewSlotId || ''}
                          onChange={(e) =>
                            handleUpdateApplicant(
                              app.id,
                              { assignedInterviewSlotId: e.target.value || null },
                              `Updated interview schedule for ${formatFormalName(app, app.fullName)}.`,
                            )
                          }
                          className="rounded border border-light-outline-variant bg-white px-2 py-1.5 text-xs text-light-on-surface max-w-[210px] focus:border-light-primary focus:outline-none"
                        >
                          <option value="">Unassigned</option>
                          {interviewSlots.map((slot) => (
                            <option key={slot.id} value={slot.id}>
                              {formatReadableDate(slot.date)} · {slot.timeSlot}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateApplicant(
                              app.id,
                              {
                                status: app.status === 'published' ? 'draft' : 'published',
                              },
                              app.status === 'published'
                                ? `Moved ${formatFormalName(app, app.fullName)} to Draft.`
                                : `Published ${formatFormalName(app, app.fullName)} on the live eligibility bulletin.`,
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            app.status === 'published'
                              ? 'border-on-success-container/30 bg-success-container text-on-success-container hover:opacity-85'
                              : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                          }`}
                        >
                          {app.status === 'published' ? (
                            <>
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Published</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Draft</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveApplicant(app)}
                          aria-label={`Remove ${app.fullName}`}
                          className="p-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}
