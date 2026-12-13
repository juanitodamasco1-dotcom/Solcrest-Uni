'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  Megaphone,
  Search,
  X,
} from 'lucide-react';
import { formatFormalName, getCollegeFullLabel } from '@/lib/portal-data';
import {
  AdmissionsScheduleSlot,
  EligibilityScope,
  EligibleApplicantRecord,
} from '@/lib/portal-types';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import { AdmissionsCalendar, formatReadableDate } from './AdmissionsCalendar';
import { usePortal } from './PortalProvider';

interface EligibilityNotificationBarProps {
  compact?: boolean;
  externalOpen?: boolean;
  externalInitialTab?: 'results' | 'calendar';
  onExternalClose?: () => void;
}

function getEligibilityLabel(scope: EligibilityScope): string {
  if (scope === 'both') return 'Eligible for Exam & Interview';
  if (scope === 'exam') return 'Eligible for Entrance Exam';
  return 'Eligible for Admissions Interview';
}

export function EligibilityNotificationBar({
  compact = false,
  externalOpen,
  externalInitialTab = 'results',
  onExternalClose,
}: EligibilityNotificationBarProps) {
  const {
    admissionsSchedule,
    studentProfile,
    bookStudentScheduleSlot,
    showToast,
  } = usePortal();

  const [dismissed, setDismissed] = useState(false);
  const [internalOpen, setInternalOpen] = useState(false);
  const [localTabOverride, setLocalTabOverride] = useState<'results' | 'calendar' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'exam' | 'interview'>('all');

  const isModalOpen = Boolean(externalOpen || internalOpen);
  const modalTab = localTabOverride ?? externalInitialTab;

  useLockBodyScroll(isModalOpen);

  const publishedApplicants = useMemo(
    () => admissionsSchedule.applicants.filter((a) => a.status === 'published'),
    [admissionsSchedule.applicants],
  );

  const slotsById = useMemo(() => {
    const map: Record<string, AdmissionsScheduleSlot> = {};
    for (const s of admissionsSchedule.slots) {
      map[s.id] = s;
    }
    return map;
  }, [admissionsSchedule.slots]);

  const matchedStudentRecord = useMemo<EligibleApplicantRecord | null>(() => {
    if (!studentProfile) return null;
    const targetName = studentProfile.fullName.trim().toLowerCase();
    const targetId = studentProfile.studentIdNumber.trim().toLowerCase();
    return (
      publishedApplicants.find(
        (a) =>
          a.referenceNo.toLowerCase() === targetId ||
          a.fullName.toLowerCase() === targetName ||
          (studentProfile.lastName &&
            studentProfile.firstName &&
            a.lastName.toLowerCase() === studentProfile.lastName.toLowerCase() &&
            a.firstName.toLowerCase() === studentProfile.firstName.toLowerCase()),
      ) || null
    );
  }, [publishedApplicants, studentProfile]);

  const filteredApplicants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedApplicants.filter((a) => {
      const scopeOk =
        scopeFilter === 'all'
          ? true
          : scopeFilter === 'exam'
            ? a.eligibility === 'exam' || a.eligibility === 'both'
            : a.eligibility === 'interview' || a.eligibility === 'both';
      if (!scopeOk) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.firstName.toLowerCase().includes(q) ||
        a.lastName.toLowerCase().includes(q) ||
        a.referenceNo.toLowerCase().includes(q) ||
        a.collegeCode.toLowerCase().includes(q) ||
        getCollegeFullLabel(a.collegeCode).toLowerCase().includes(q) ||
        a.program.toLowerCase().includes(q)
      );
    });
  }, [publishedApplicants, scopeFilter, searchQuery]);

  const examEligibleCount = useMemo(
    () =>
      publishedApplicants.filter(
        (a) => a.eligibility === 'exam' || a.eligibility === 'both',
      ).length,
    [publishedApplicants],
  );

  const interviewEligibleCount = useMemo(
    () =>
      publishedApplicants.filter(
        (a) => a.eligibility === 'interview' || a.eligibility === 'both',
      ).length,
    [publishedApplicants],
  );

  const openModal = (tab: 'results' | 'calendar') => {
    setLocalTabOverride(tab);
    setInternalOpen(true);
  };

  const closeModal = useCallback(() => {
    setInternalOpen(false);
    setLocalTabOverride(null);
    onExternalClose?.();
  }, [onExternalClose]);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, closeModal]);

  const handleStudentSelectSlot = async (applicantId: string, slotId: string) => {
    try {
      await bookStudentScheduleSlot(applicantId, slotId);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to select this schedule slot.',
        'error',
      );
    }
  };

  const showBar = admissionsSchedule.banner.published && !dismissed;

  return (
    <>
      <AnimatePresence initial={false}>
        {showBar && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="region"
            aria-label="Published Admissions Exam and Interview Eligibility Results"
            className="no-print bg-sunn-gold-soft/90 border-b border-sunn-gold/60 text-sunn-navy-deep"
          >
            <div
              className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${
                compact ? 'py-2.5' : 'py-3'
              } flex flex-col lg:flex-row lg:items-center justify-between gap-3`}
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-sunn-navy-deep text-sunn-gold flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                  <Megaphone className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-display font-bold text-xs sm:text-sm text-sunn-navy-deep leading-snug">
                      {admissionsSchedule.banner.headline}
                    </span>
                    <span className="text-[11px] font-mono text-sunn-navy-deep/75 tabular-nums">
                      Updated {admissionsSchedule.banner.publishedAt}
                    </span>
                  </div>
                  <p className="text-xs text-sunn-navy-deep/85 leading-relaxed mt-0.5 line-clamp-2 sm:line-clamp-1">
                    {admissionsSchedule.banner.summary}{' '}
                    <span className="font-semibold tabular-nums">
                      ({examEligibleCount} Exam · {interviewEligibleCount} Interview qualifiers)
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end lg:self-auto">
                <button
                  type="button"
                  onClick={() => openModal('results')}
                  className="btn-spsu-sheen px-3.5 py-2 rounded-lg bg-sunn-navy-deep text-white hover:bg-light-primary-container font-label text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check Eligibility Results
                </button>
                <button
                  type="button"
                  onClick={() => openModal('calendar')}
                  className="btn-spsu-outline px-3 py-2 rounded-lg border border-sunn-navy-deep/30 bg-white/80 hover:bg-white text-sunn-navy-deep font-label text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Exam &amp; Interview Calendar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDismissed(true)}
                  aria-label="Dismiss announcement bar"
                  className="p-1.5 rounded-lg text-sunn-navy-deep/70 hover:text-sunn-navy-deep hover:bg-sunn-navy-deep/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Published Eligibility Results & Schedule Calendar Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-hidden overscroll-none"
            onClick={closeModal}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-light-background rounded-2xl max-w-6xl w-full shadow-2xl border border-light-outline-variant overflow-hidden max-h-[92vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4 bg-sunn-navy-deep text-white border-b-2 border-sunn-gold flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sunn-gold">
                  Solcrest Public State University · Official Admissions Bulletin
                </div>
                <h2 className="font-display font-bold text-lg sm:text-xl text-white mt-0.5">
                  {admissionsSchedule.banner.headline}
                </h2>
                <p className="text-xs text-white/80 mt-0.5">
                  Published {admissionsSchedule.banner.publishedAt} · {publishedApplicants.length}{' '}
                  verified qualifiers listed
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close results viewer"
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Mode Switcher */}
            <div className="px-6 py-3 bg-white border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setLocalTabOverride('results')}
                  className={`relative px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    modalTab === 'results'
                      ? 'text-white'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  {modalTab === 'results' && (
                    <motion.span
                      layoutId="bulletin-mode-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-md bg-light-primary"
                    />
                  )}
                  <span className="relative z-10">
                    Published Eligible Roster ({publishedApplicants.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLocalTabOverride('calendar')}
                  className={`relative px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    modalTab === 'calendar'
                      ? 'text-white'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  {modalTab === 'calendar' && (
                    <motion.span
                      layoutId="bulletin-mode-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-md bg-light-primary"
                    />
                  )}
                  <span className="relative z-10">
                    Exam &amp; Interview Calendar ({admissionsSchedule.slots.length})
                  </span>
                </button>
              </div>

              {modalTab === 'results' && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, ref #, or college..."
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-low text-xs sm:text-sm text-light-on-surface focus:border-light-primary focus:outline-none w-56 sm:w-64"
                    />
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'exam', label: 'Exam' },
                        { id: 'interview', label: 'Interview' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setScopeFilter(f.id)}
                        className={`relative px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                          scopeFilter === f.id
                            ? 'text-light-primary'
                            : 'text-light-on-surface-variant hover:text-light-primary'
                        }`}
                      >
                        {scopeFilter === f.id && (
                          <motion.span
                            layoutId="bulletin-scope-pill"
                            transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                            className="absolute inset-0 rounded bg-white shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto overscroll-contain min-h-0 flex-1 flex flex-col gap-5">
              {matchedStudentRecord && (
                <div className="rounded-xl border border-on-success-container/30 bg-success-container/60 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-5 h-5 text-on-success-container shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-xs font-bold text-on-success-container">
                        Your Eligibility Confirmed · {getEligibilityLabel(matchedStudentRecord.eligibility)}
                      </div>
                      <div className="font-display font-bold text-base text-light-on-surface">
                        {formatFormalName(matchedStudentRecord, matchedStudentRecord.fullName)}{' '}
                        <span className="font-mono text-xs font-semibold text-light-primary ml-1 tabular-nums">
                          ({matchedStudentRecord.referenceNo})
                        </span>
                      </div>
                      <div className="text-xs text-light-on-surface-variant mt-1 flex flex-wrap gap-x-4 gap-y-1">
                        {matchedStudentRecord.assignedExamSlotId &&
                          slotsById[matchedStudentRecord.assignedExamSlotId] && (
                            <span>
                              <strong>Exam:</strong>{' '}
                              {formatReadableDate(
                                slotsById[matchedStudentRecord.assignedExamSlotId].date,
                              )}{' '}
                              · {slotsById[matchedStudentRecord.assignedExamSlotId].timeSlot}
                            </span>
                          )}
                        {matchedStudentRecord.assignedInterviewSlotId &&
                          slotsById[matchedStudentRecord.assignedInterviewSlotId] && (
                            <span>
                              <strong>Interview:</strong>{' '}
                              {formatReadableDate(
                                slotsById[matchedStudentRecord.assignedInterviewSlotId].date,
                              )}{' '}
                              · {slotsById[matchedStudentRecord.assignedInterviewSlotId].timeSlot}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>
                  {modalTab === 'results' && (
                    <button
                      type="button"
                      onClick={() => setLocalTabOverride('calendar')}
                      className="px-3.5 py-2 rounded-lg bg-light-primary text-white text-xs font-semibold hover:bg-light-primary-container transition-colors whitespace-nowrap self-start md:self-auto cursor-pointer"
                    >
                      View / Change Assigned Day
                    </button>
                  )}
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                {modalTab === 'results' ? (
                  <motion.div
                    key="tab-results"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {filteredApplicants.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-light-outline-variant bg-white p-10 text-center">
                        <p className="font-display font-bold text-base text-light-on-surface">
                          No matching eligible applicants found
                        </p>
                        <p className="text-xs text-light-on-surface-variant mt-1">
                          Try clearing your search query or switching the filter to All.
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-light-outline-variant bg-white overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[760px]">
                          <thead className="bg-light-surface-container-low border-b border-light-outline-variant text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant">
                            <tr>
                              <th className="px-4 py-3">Applicant Name</th>
                              <th className="px-4 py-3">Reference No.</th>
                              <th className="px-4 py-3">College &amp; Program</th>
                              <th className="px-4 py-3">Eligibility</th>
                              <th className="px-4 py-3">Assigned Exam Day</th>
                              <th className="px-4 py-3">Assigned Interview Day</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-light-outline-variant/70 text-xs sm:text-sm">
                            {filteredApplicants.map((app) => {
                              const examSlot = app.assignedExamSlotId
                                ? slotsById[app.assignedExamSlotId]
                                : null;
                              const interviewSlot = app.assignedInterviewSlotId
                                ? slotsById[app.assignedInterviewSlotId]
                                : null;
                              return (
                                <tr
                                  key={app.id}
                                  className="hover:bg-light-surface-container-low/50 transition-colors"
                                >
                                  <td className="px-4 py-3 align-top">
                                    <div className="font-semibold text-light-on-surface">
                                      {formatFormalName(app, app.fullName)}
                                    </div>
                                    {app.remarks && (
                                      <div className="text-[11px] text-light-on-surface-variant mt-0.5 max-w-[240px]">
                                        {app.remarks}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 align-top font-mono text-xs text-light-primary tabular-nums whitespace-nowrap">
                                    {app.referenceNo}
                                  </td>
                                  <td className="px-4 py-3 align-top">
                                    <div className="text-xs font-semibold text-light-primary leading-snug">
                                      {getCollegeFullLabel(app.collegeCode)}
                                    </div>
                                    <div className="text-xs text-light-on-surface-variant mt-0.5">
                                      {app.program}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 align-top">
                                    <span className="font-semibold text-xs text-on-success-container">
                                      {getEligibilityLabel(app.eligibility)}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 align-top text-xs">
                                    {app.eligibility === 'interview' ? (
                                      <span className="text-light-on-surface-variant">Not required</span>
                                    ) : examSlot ? (
                                      <div>
                                        <div className="font-semibold text-light-primary tabular-nums">
                                          {formatReadableDate(examSlot.date)}
                                        </div>
                                        <div className="text-light-on-surface-variant tabular-nums">
                                          {examSlot.timeSlot}
                                        </div>
                                        <div className="text-[11px] text-light-on-surface-variant">
                                          {examSlot.venue}
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-amber-700 font-medium">To be assigned</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 align-top text-xs">
                                    {app.eligibility === 'exam' ? (
                                      <span className="text-light-on-surface-variant">Not required</span>
                                    ) : interviewSlot ? (
                                      <div>
                                        <div className="font-semibold text-amber-800 tabular-nums">
                                          {formatReadableDate(interviewSlot.date)}
                                        </div>
                                        <div className="text-light-on-surface-variant tabular-nums">
                                          {interviewSlot.timeSlot}
                                        </div>
                                        <div className="text-[11px] text-light-on-surface-variant">
                                          {interviewSlot.venue}
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-amber-700 font-medium">To be assigned</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="tab-calendar"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <AdmissionsCalendar
                      mode="student"
                      slots={admissionsSchedule.slots}
                      applicants={publishedApplicants}
                      activeApplicant={matchedStudentRecord}
                      onStudentSelectSlot={handleStudentSelectSlot}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
