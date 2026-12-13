'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Upload,
} from 'lucide-react';
import { AdmissionsCalendar, formatReadableDate } from '../AdmissionsCalendar';
import { usePortal } from '../PortalProvider';

export function Step1Clearance() {
  const {
    portal,
    studentProfile,
    uploadFreshmanDoc,
    admissionsSchedule,
    bookStudentScheduleSlot,
    showToast,
  } = usePortal();
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [calendarExpanded, setCalendarExpanded] = useState(false);

  const admissionRef = studentProfile?.studentIdNumber || 'SPSU-NOA-2026-8841';
  const admittedProgram = studentProfile?.program || 'BS in Information Systems';
  const campusAndCollege = studentProfile
    ? `${studentProfile.campus.replace(' Campus', '')} • ${studentProfile.collegeCode}`
    : 'Solcrest Main • CICTE';

  const publishedApplicants = useMemo(
    () => admissionsSchedule.applicants.filter((a) => a.status === 'published'),
    [admissionsSchedule.applicants],
  );

  const matchedApplicant = useMemo(() => {
    if (!studentProfile) return null;
    const targetName = studentProfile.fullName.trim().toLowerCase();
    const targetId = studentProfile.studentIdNumber.trim().toLowerCase();
    return (
      publishedApplicants.find(
        (a) =>
          a.referenceNo.toLowerCase() === targetId ||
          a.fullName.toLowerCase() === targetName ||
          (studentProfile.firstName &&
            studentProfile.lastName &&
            a.firstName.toLowerCase() === studentProfile.firstName.toLowerCase() &&
            a.lastName.toLowerCase() === studentProfile.lastName.toLowerCase()),
      ) || null
    );
  }, [publishedApplicants, studentProfile]);

  const assignedExamSlot = useMemo(
    () =>
      matchedApplicant?.assignedExamSlotId
        ? admissionsSchedule.slots.find((s) => s.id === matchedApplicant.assignedExamSlotId) || null
        : null,
    [admissionsSchedule.slots, matchedApplicant],
  );

  const assignedInterviewSlot = useMemo(
    () =>
      matchedApplicant?.assignedInterviewSlotId
        ? admissionsSchedule.slots.find((s) => s.id === matchedApplicant.assignedInterviewSlotId) ||
          null
        : null,
    [admissionsSchedule.slots, matchedApplicant],
  );

  const handleSelectSlot = async (applicantId: string, slotId: string) => {
    try {
      await bookStudentScheduleSlot(applicantId, slotId);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to update your schedule date.',
        'error',
      );
    }
  };

  const handleFileChange = (docId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFreshmanDoc(docId, file.name);
      e.target.value = '';
    }
  };

  if (portal.studentType === 'freshman') {
    return (
      <div className="flex flex-col gap-6">
        <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Notice of Admission Confirmation
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                SPSU Public Office of Admissions &amp; Scholarships • Ref #{admissionRef}
              </p>
            </div>
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Confirmed</span>
            </span>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded bg-light-surface-container-low">
            <div>
              <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                Admitted Program
              </div>
              <div className="font-title text-[16px] font-semibold text-light-on-surface">
                {admittedProgram}
              </div>
            </div>
            <div>
              <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                Campus &amp; College
              </div>
              <div className="font-title text-[16px] font-semibold text-light-on-surface">
                {campusAndCollege}
              </div>
            </div>
            <div>
              <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
                Entrance Status
              </div>
              <div className="font-title text-[16px] font-semibold text-on-success-container">
                Qualified (Regular)
              </div>
            </div>
          </div>
        </article>

        {/* Entrance Exam & Admissions Interview Schedule Card */}
        <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  Entrance Exam &amp; Interview Schedule
                </h2>
              </div>
              <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
                {matchedApplicant
                  ? 'You are on the published SPSU qualifiers list. Review your assigned dates or choose an open schedule on the calendar.'
                  : 'Inspect upcoming SPSU Entrance Examination and Admissions Interview dates published by the Office of Admissions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCalendarExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-primary text-light-primary bg-white hover:bg-light-surface-container-low font-label text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{calendarExpanded ? 'Hide Calendar' : 'Open Schedule Calendar'}</span>
              {calendarExpanded ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-1.5">
              <div className="text-xs font-bold text-light-primary">
                Entrance Examination Day
              </div>
              {assignedExamSlot ? (
                <>
                  <div className="font-display font-bold text-base text-light-on-surface tabular-nums">
                    {formatReadableDate(assignedExamSlot.date)}
                  </div>
                  <div className="text-xs text-light-on-surface-variant inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-light-primary shrink-0" aria-hidden="true" />
                    <span>{assignedExamSlot.timeSlot}</span>
                  </div>
                  <div className="text-xs text-light-on-surface-variant inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-light-primary shrink-0" aria-hidden="true" />
                    <span>
                      {assignedExamSlot.venue} · {assignedExamSlot.campus}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-light-on-surface-variant leading-relaxed">
                  {matchedApplicant && matchedApplicant.eligibility === 'interview'
                    ? 'Exempted — qualified directly for Admissions Interview.'
                    : 'Not yet assigned. Open the schedule calendar to view available Entrance Exam days.'}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-1.5">
              <div className="text-xs font-bold text-amber-800">
                Admissions Interview Day
              </div>
              {assignedInterviewSlot ? (
                <>
                  <div className="font-display font-bold text-base text-light-on-surface tabular-nums">
                    {formatReadableDate(assignedInterviewSlot.date)}
                  </div>
                  <div className="text-xs text-light-on-surface-variant inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>{assignedInterviewSlot.timeSlot}</span>
                  </div>
                  <div className="text-xs text-light-on-surface-variant inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>
                      {assignedInterviewSlot.venue} · {assignedInterviewSlot.campus}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-light-on-surface-variant leading-relaxed">
                  {matchedApplicant && matchedApplicant.eligibility === 'exam'
                    ? 'Interview scheduling opens once entrance examination results are posted.'
                    : 'Not yet assigned. Open the schedule calendar to view available Interview days.'}
                </p>
              )}
            </div>
          </div>

          {calendarExpanded && (
            <div className="pt-2 border-t border-light-outline-variant">
              <AdmissionsCalendar
                mode="student"
                slots={admissionsSchedule.slots}
                applicants={publishedApplicants}
                activeApplicant={matchedApplicant}
                onStudentSelectSlot={handleSelectSlot}
              />
            </div>
          )}
        </article>

        <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Freshman Admission Requirements
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                Upload clear PDF or JPG scans (max 5 MB per file) for registrar verification.
              </p>
            </div>
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-[12px] font-semibold"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Medical: Pending Review</span>
            </span>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portal.freshmanDocs.map((doc) => {
              const isUploaded = doc.status === 'Uploaded';
              const isPending = doc.status === 'Pending Review';
              return (
                <div
                  key={doc.id}
                  className={`rounded border ${
                    isPending ? 'border-light-outline-variant' : 'border-dashed border-light-outline-variant'
                  } bg-light-surface-container-low p-4 flex flex-col gap-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-label text-[14px] font-semibold text-light-on-surface">
                        {doc.title}
                      </div>
                      <div className="font-body text-[12px] text-light-on-surface-variant">
                        {doc.subtitle}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-[11px] font-semibold shrink-0 ${
                        isUploaded
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>

                  {doc.note ? (
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      {doc.note}
                    </p>
                  ) : (
                    <>
                      <input
                        ref={(el) => {
                          fileInputRefs.current[doc.id] = el;
                        }}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={(e) => handleFileChange(doc.id, e)}
                      />
                      {isUploaded && doc.filename ? (
                        <div className="flex items-center justify-between text-[12px] text-light-on-surface-variant bg-light-surface-container-lowest px-3 py-2 rounded border border-light-outline-variant">
                          <span className="truncate font-mono text-[12px]">{doc.filename}</span>
                          <button
                            type="button"
                            onClick={() => fileInputRefs.current[doc.id]?.click()}
                            className="font-label text-[12px] font-semibold text-light-primary hover:underline shrink-0 ml-2 cursor-pointer"
                          >
                            Replace
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRefs.current[doc.id]?.click()}
                          className="btn-spsu-outline w-full py-2.5 px-3 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-[12px] font-semibold text-light-primary inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Upload className="w-4 h-4" aria-hidden="true" />
                          <span>Select File to Upload</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              Previous Term Grade &amp; Prerequisite Check
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              2nd Semester, AY 2025–2026 • Academic Standing Summary
            </p>
          </div>
          <span
            role="status"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Eligible to Enlist</span>
          </span>
        </header>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded bg-light-surface-container-low">
          <div>
            <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
              Term GPA
            </div>
            <div className="font-headline text-[22px] font-semibold text-light-primary tabular-nums">
              1.45
            </div>
          </div>
          <div>
            <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
              Academic Standing
            </div>
            <div className="font-title text-[16px] font-semibold text-on-success-container">
              Good Standing (Dean&apos;s List)
            </div>
          </div>
          <div>
            <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
              Max Allowed Load
            </div>
            <div className="font-title text-[16px] font-semibold text-light-on-surface tabular-nums">
              24.0 Units
            </div>
          </div>
        </div>
      </article>

      <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
        <header>
          <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
            Departmental Clearance Checklist
          </h2>
          <p className="font-body text-[12px] text-light-on-surface-variant">
            All campus holds must be cleared prior to course enlistment.
          </p>
        </header>
        <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded">
          {[
            {
              dept: 'University Library',
              detail: 'No unreturned books or overdue fines',
            },
            {
              dept: 'Accounting & Student Accounts',
              detail: 'Zero prior-term balance',
            },
            {
              dept: 'CICTE Laboratory & Equipment',
              detail: 'Hardware kits & locker accountability settled',
            },
          ].map((item) => (
            <div key={item.dept} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-title text-[16px] font-semibold text-light-on-surface">
                  {item.dept}
                </div>
                <div className="font-body text-[12px] text-light-on-surface-variant">
                  {item.detail}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cleared</span>
              </span>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}
