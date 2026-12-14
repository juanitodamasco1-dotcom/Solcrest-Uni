'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Info,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  SUNN_CAMPUSES,
  SUNN_COLLEGES,
  formatFormalName,
  getCollegeFullLabel,
} from '@/lib/portal-data';
import {
  AdmissionsScheduleSlot,
  EligibleApplicantRecord,
  ScheduleEventType,
  SunnCampusName,
  SunnCollegeCode,
} from '@/lib/portal-types';
import { QuickGuideNotice } from './QuickGuideNotice';

interface AdmissionsCalendarProps {
  mode: 'admin' | 'student';
  slots: AdmissionsScheduleSlot[];
  applicants: EligibleApplicantRecord[];
  activeApplicant?: EligibleApplicantRecord | null;
  onAddSlot?: (slot: Omit<AdmissionsScheduleSlot, 'id'>) => void;
  onRemoveSlot?: (slotId: string) => void;
  onAssignApplicantToSlot?: (applicantId: string, slot: AdmissionsScheduleSlot) => void;
  onStudentSelectSlot?: (applicantId: string, slotId: string) => Promise<void>;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AdmissionsCalendar({
  mode,
  slots,
  applicants,
  activeApplicant,
  onAddSlot,
  onRemoveSlot,
  onAssignApplicantToSlot,
  onStudentSelectSlot,
}: AdmissionsCalendarProps) {
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(7); // August 2026 (0-indexed)
  const [monthDir, setMonthDir] = useState<1 | -1>(1);
  const [selectedDate, setSelectedDate] = useState('2026-08-06');
  const [typeFilter, setTypeFilter] = useState<'all' | ScheduleEventType>('all');
  const [bookingSlotId, setBookingSlotId] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [confirmedSlotIds, setConfirmedSlotIds] = useState<Record<string, boolean>>({});

  // Admin add-slot form state
  const [newType, setNewType] = useState<ScheduleEventType>('exam');
  const [newTimeSlot, setNewTimeSlot] = useState('8:00 AM – 11:00 AM');
  const [newCampus, setNewCampus] = useState<SunnCampusName>('Solcrest Main Campus');
  const [newCollege, setNewCollege] = useState<SunnCollegeCode | 'ALL'>('ALL');
  const [newVenue, setNewVenue] = useState('');
  const [newCapacity, setNewCapacity] = useState(35);
  const [newNotes, setNewNotes] = useState('');
  const [assignSelectBySlot, setAssignSelectBySlot] = useState<Record<string, string>>({});

  const visibleSlots = useMemo(
    () =>
      typeFilter === 'all' ? slots : slots.filter((s) => s.type === typeFilter),
    [slots, typeFilter],
  );

  const slotsByDate = useMemo(() => {
    const map: Record<string, AdmissionsScheduleSlot[]> = {};
    for (const slot of visibleSlots) {
      if (!map[slot.date]) map[slot.date] = [];
      map[slot.date].push(slot);
    }
    return map;
  }, [visibleSlots]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDayOfMonth; i += 1) {
      cells.push({ iso: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ iso: toIsoDate(viewYear, viewMonth, d), day: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, day: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDaySlots = slotsByDate[selectedDate] || [];

  const assignedCountBySlot = useMemo(() => {
    const counts: Record<string, EligibleApplicantRecord[]> = {};
    for (const a of applicants) {
      if (a.assignedExamSlotId) {
        if (!counts[a.assignedExamSlotId]) counts[a.assignedExamSlotId] = [];
        counts[a.assignedExamSlotId].push(a);
      }
      if (a.assignedInterviewSlotId) {
        if (!counts[a.assignedInterviewSlotId]) counts[a.assignedInterviewSlotId] = [];
        counts[a.assignedInterviewSlotId].push(a);
      }
    }
    return counts;
  }, [applicants]);

  const handlePrevMonth = () => {
    setMonthDir(-1);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setMonthDir(1);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleCreateSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddSlot || !newVenue.trim()) return;
    onAddSlot({
      type: newType,
      date: selectedDate,
      timeSlot: newTimeSlot.trim() || '8:00 AM – 11:00 AM',
      campus: newCampus,
      venue: newVenue.trim(),
      collegeCode: newCollege,
      capacity: Math.max(1, Number(newCapacity) || 30),
      notes: newNotes.trim(),
    });
    setNewVenue('');
    setNewNotes('');
  };

  const handleBookClick = async (slotId: string) => {
    if (!activeApplicant || !onStudentSelectSlot) return;
    setBookingSlotId(slotId);
    try {
      await onStudentSelectSlot(activeApplicant.id, slotId);
    } finally {
      setBookingSlotId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 7 cols: Monthly Calendar Grid */}
      <div className="xl:col-span-7 rounded-xl border border-light-outline-variant bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg border border-light-outline-variant bg-white text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h3 className="font-display font-bold text-base sm:text-lg text-light-primary min-w-[165px] text-center tabular-nums">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h3>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg border border-light-outline-variant bg-white text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setViewYear(2026);
                setViewMonth(7);
                setSelectedDate('2026-08-06');
              }}
              className="ml-1 px-2.5 py-1 rounded-md border border-light-outline-variant bg-white text-xs font-semibold text-light-primary hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
            >
              Aug 2026
            </button>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-light-outline-variant">
            {(
              [
                { id: 'all', label: 'All Days' },
                { id: 'exam', label: 'Exams' },
                { id: 'interview', label: 'Interviews' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`relative px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  typeFilter === tab.id
                    ? 'text-white'
                    : 'text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                {typeFilter === tab.id && (
                  <motion.span
                    layoutId="calendar-type-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-md bg-light-primary"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-light-outline-variant bg-light-surface-container-low/50 text-center">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2 text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${viewYear}-${viewMonth}`}
            initial={{ opacity: 0, x: monthDir * 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: monthDir * -10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-7 divide-x divide-y divide-light-outline-variant/60"
          >
            {calendarCells.map((cell, idx) => {
              if (!cell.iso || cell.day === null) {
                return <div key={`empty-${idx}`} className="min-h-[78px] sm:min-h-[88px] bg-light-surface-container-low/30" />;
              }
              const daySlots = slotsByDate[cell.iso] || [];
              const examSlots = daySlots.filter((s) => s.type === 'exam');
              const interviewSlots = daySlots.filter((s) => s.type === 'interview');
              const isSelected = cell.iso === selectedDate;
              const isMyAssignedDay =
                Boolean(activeApplicant) &&
                daySlots.some(
                  (s) =>
                    s.id === activeApplicant?.assignedExamSlotId ||
                    s.id === activeApplicant?.assignedInterviewSlotId,
                );

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso!)}
                  className={`min-h-[78px] sm:min-h-[88px] p-2 text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary ${
                    isSelected
                      ? 'bg-light-primary/8 ring-2 ring-inset ring-light-primary'
                      : isMyAssignedDay
                        ? 'bg-sunn-gold-soft/45 hover:bg-sunn-gold-soft/70'
                        : 'bg-white hover:bg-light-surface-container-low/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
                        isSelected ? 'text-light-primary' : 'text-light-on-surface'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {isMyAssignedDay && (
                      <span className="text-[10px] font-bold text-light-primary uppercase tracking-tight">
                        Yours
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 mt-1">
                    {examSlots.length > 0 && (
                      <div className="px-1.5 py-0.5 rounded bg-sunn-navy-deep text-white text-[10px] font-semibold leading-tight truncate tabular-nums">
                        Exam · {examSlots.length}
                      </div>
                    )}
                    {interviewSlots.length > 0 && (
                      <div className="px-1.5 py-0.5 rounded bg-sunn-gold text-sunn-navy-deep text-[10px] font-bold leading-tight truncate tabular-nums">
                        Interview · {interviewSlots.length}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Calendar Legend Footer */}
        <div className="px-5 py-3 border-t border-light-outline-variant bg-light-surface-container-low/60 flex flex-wrap items-center justify-between gap-3 text-xs text-light-on-surface-variant">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-light-on-surface">
              <span className="w-3 h-3 rounded-xs bg-sunn-navy-deep inline-block" aria-hidden="true" />
              Entrance Exam Day
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-light-on-surface">
              <span className="w-3 h-3 rounded-xs bg-sunn-gold inline-block" aria-hidden="true" />
              Admissions Interview Day
            </span>
          </div>
          <span className="font-mono tabular-nums">
            {slots.filter((s) => s.type === 'exam').length} exam ·{' '}
            {slots.filter((s) => s.type === 'interview').length} interview schedules
          </span>
        </div>
      </div>

      {/* Right 5 cols: Selected Day Schedule & Assignment Controls */}
      <div className="xl:col-span-5 flex flex-col gap-4">
        <div className="rounded-xl border border-light-outline-variant bg-white p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
            <div>
              <div className="text-xs font-semibold text-light-secondary">
                Selected Calendar Date
              </div>
              <h4 className="font-display font-bold text-lg text-light-primary tabular-nums">
                {formatReadableDate(selectedDate)}
              </h4>
            </div>
            <span className="font-mono text-xs font-semibold text-light-on-surface-variant tabular-nums">
              {selectedDaySlots.length} session{selectedDaySlots.length === 1 ? '' : 's'}
            </span>
          </div>

          {mode === 'student' && (
            <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-low/70 overflow-hidden">
              <button
                type="button"
                onClick={() => setGuideOpen((prev) => !prev)}
                aria-expanded={guideOpen}
                className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-light-surface-container-low transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-light-primary">
                  <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>How to use this calendar</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-light-on-surface-variant transition-transform duration-200 ${
                    guideOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <AnimatePresence initial={false}>
                {guideOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="px-3.5 pb-3 pt-0.5 text-xs text-light-on-surface-variant leading-relaxed">
                      Click any highlighted navy (Entrance Exam) or gold (Interview) day on the calendar to inspect times, rooms, and open seats. Click{' '}
                      <span className="font-semibold text-light-primary">Confirm Examination Date</span> or{' '}
                      <span className="font-semibold text-light-primary">Confirm Interview Date</span> to reserve or confirm your slot.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selectedDate}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-3"
            >
              {selectedDaySlots.length === 0 ? (
                <div className="rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low/50 p-5 text-center flex flex-col items-center gap-2">
                  <CalendarIcon className="w-6 h-6 text-light-on-surface-variant/70" aria-hidden="true" />
                  <p className="text-sm font-semibold text-light-on-surface">
                    No exam or interview scheduled on this day
                  </p>
                  <p className="text-xs text-light-on-surface-variant">
                    {mode === 'admin'
                      ? 'Use the form below to assign an Entrance Exam or Admissions Interview schedule to this date.'
                      : 'Select a highlighted navy (Exam) or gold (Interview) day on the calendar to inspect session details.'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {selectedDaySlots.map((slot) => {
                const assignedList = assignedCountBySlot[slot.id] || [];
                const seatsLeft = Math.max(0, slot.capacity - assignedList.length);
                const isExam = slot.type === 'exam';
                const isStudentAssignedHere =
                  activeApplicant &&
                  (isExam
                    ? activeApplicant.assignedExamSlotId === slot.id
                    : activeApplicant.assignedInterviewSlotId === slot.id);
                const canStudentSelectThisType =
                  Boolean(activeApplicant) &&
                  (isExam
                    ? activeApplicant?.eligibility === 'exam' || activeApplicant?.eligibility === 'both'
                    : activeApplicant?.eligibility === 'interview' || activeApplicant?.eligibility === 'both');

                const assignableApplicants = applicants.filter((a) => {
                  const typeOk = isExam
                    ? a.eligibility === 'exam' || a.eligibility === 'both'
                    : a.eligibility === 'interview' || a.eligibility === 'both';
                  const notAlreadyHere = isExam
                    ? a.assignedExamSlotId !== slot.id
                    : a.assignedInterviewSlotId !== slot.id;
                  return typeOk && notAlreadyHere;
                });

                return (
                  <div
                    key={slot.id}
                    className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/50 p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <span
                            className={
                              isExam ? 'text-light-primary' : 'text-amber-700'
                            }
                          >
                            {isExam ? 'Entrance Examination' : 'Admissions Interview'}
                          </span>
                          <span aria-hidden="true" className="text-light-outline">·</span>
                          <span className="text-light-on-surface-variant">
                            {getCollegeFullLabel(slot.collegeCode)}
                          </span>
                        </div>
                        <div className="font-headline text-sm font-bold text-light-on-surface mt-0.5">
                          {slot.venue}
                        </div>
                      </div>

                      {mode === 'admin' && onRemoveSlot && (
                        <button
                          type="button"
                          onClick={() => onRemoveSlot(slot.id)}
                          aria-label={`Remove ${slot.venue} schedule`}
                          className="p-1.5 rounded text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-light-on-surface-variant">
                      <div className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-light-primary shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">{slot.timeSlot}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-light-primary shrink-0" aria-hidden="true" />
                        <span className="truncate">{slot.campus}</span>
                      </div>
                    </div>

                    {slot.notes && (
                      <p className="text-xs text-light-on-surface-variant leading-relaxed">
                        {slot.notes}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono text-light-on-surface tabular-nums">
                        <Users className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                        <span>
                          {assignedList.length} / {slot.capacity} assigned ({seatsLeft} open)
                        </span>
                      </span>

                      {mode === 'student' && (
                        activeApplicant ? (
                          isStudentAssignedHere ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-on-success-container">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Your Assigned Date</span>
                            </span>
                          ) : canStudentSelectThisType && onStudentSelectSlot ? (
                            <button
                              type="button"
                              disabled={seatsLeft === 0 || bookingSlotId === slot.id}
                              onClick={() => void handleBookClick(slot.id)}
                              className="btn-spsu-sheen px-3 py-1.5 rounded-md bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-50 font-label text-xs font-semibold whitespace-nowrap cursor-pointer"
                            >
                              {bookingSlotId === slot.id
                                ? 'Confirming...'
                                : isExam
                                  ? 'Confirm Examination Date'
                                  : 'Confirm Interview Date'}
                            </button>
                          ) : null
                        ) : confirmedSlotIds[slot.id] ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-on-success-container">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {isExam ? 'Examination Date Confirmed' : 'Interview Date Confirmed'}
                            </span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={seatsLeft === 0}
                            onClick={() =>
                              setConfirmedSlotIds((prev) => ({
                                ...prev,
                                [slot.id]: true,
                              }))
                            }
                            className="btn-spsu-sheen px-3 py-1.5 rounded-md bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-50 font-label text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            {isExam ? 'Confirm Examination Date' : 'Confirm Interview Date'}
                          </button>
                        )
                      )}
                    </div>

                    {/* Admin inline applicant assignment per calendar slot */}
                    {mode === 'admin' && (
                      <div className="pt-2 border-t border-light-outline-variant/60 flex flex-col gap-2">
                        {assignedList.length > 0 && (
                          <div className="text-[11px] text-light-on-surface-variant">
                            <span className="font-semibold text-light-on-surface">Assigned: </span>
                            {assignedList
                              .map((a) => formatFormalName(a, a.fullName))
                              .join(' · ')}
                          </div>
                        )}
                        {onAssignApplicantToSlot && assignableApplicants.length > 0 && seatsLeft > 0 && (
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Assign eligible applicant to ${slot.venue}`}
                              value={assignSelectBySlot[slot.id] || ''}
                              onChange={(e) =>
                                setAssignSelectBySlot((prev) => ({
                                  ...prev,
                                  [slot.id]: e.target.value,
                                }))
                              }
                              className="flex-1 min-w-0 rounded border border-light-outline-variant bg-white px-2.5 py-1.5 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
                            >
                              <option value="">Assign eligible applicant to this day...</option>
                              {assignableApplicants.map((app) => (
                                <option key={app.id} value={app.id}>
                                  {formatFormalName(app, app.fullName)} ({getCollegeFullLabel(app.collegeCode)})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!assignSelectBySlot[slot.id]}
                              onClick={() => {
                                const targetId = assignSelectBySlot[slot.id];
                                if (!targetId) return;
                                onAssignApplicantToSlot(targetId, slot);
                                setAssignSelectBySlot((prev) => ({ ...prev, [slot.id]: '' }));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-45 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Assign</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Admin Add New Exam / Interview Day Form */}
        {mode === 'admin' && onAddSlot && (
          <form
            onSubmit={handleCreateSlot}
            className="rounded-xl border border-light-outline-variant bg-white p-5 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-light-outline-variant">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <h4 className="font-display font-bold text-sm text-light-primary">
                  Schedule Session on {formatReadableDate(selectedDate)}
                </h4>
              </div>
            </div>

            <QuickGuideNotice
              compact
              title="First time scheduling a session?"
              steps={[
                'Click any date on the calendar on the left to choose the day for this session.',
                'Select Entrance Exam Day or Interview Day, then fill in the time window, seat capacity, campus, and testing room.',
                'Click Add to Calendar. Once created, you can assign eligible applicants directly on the session card above or under the Eligibility Results tab.',
              ]}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNewType('exam')}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  newType === 'exam'
                    ? 'border-sunn-navy-deep bg-sunn-navy-deep text-white'
                    : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                }`}
              >
                Entrance Exam Day
              </button>
              <button
                type="button"
                onClick={() => setNewType('interview')}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  newType === 'interview'
                    ? 'border-sunn-gold bg-sunn-gold text-sunn-navy-deep'
                    : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                }`}
              >
                Interview Day
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-label text-[11px] font-semibold text-light-on-surface mb-1">
                  Time Window
                </label>
                <input
                  type="text"
                  required
                  value={newTimeSlot}
                  onChange={(e) => setNewTimeSlot(e.target.value)}
                  placeholder="8:00 AM – 11:00 AM"
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-label text-[11px] font-semibold text-light-on-surface mb-1">
                  Seat Capacity
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(Number(e.target.value))}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-xs text-light-on-surface tabular-nums focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-label text-[11px] font-semibold text-light-on-surface mb-1">
                  Campus
                </label>
                <select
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
                <label className="block font-label text-[11px] font-semibold text-light-on-surface mb-1">
                  College Scope
                </label>
                <select
                  value={newCollege}
                  onChange={(e) => setNewCollege(e.target.value as SunnCollegeCode | 'ALL')}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="ALL">All Colleges</option>
                  {SUNN_COLLEGES.map((col) => (
                    <option key={col.code} value={col.code}>
                      {col.name} ({col.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-label text-[11px] font-semibold text-light-on-surface mb-1">
                Testing Hall / Interview Room
              </label>
              <input
                type="text"
                required
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
                placeholder={
                  newType === 'exam'
                    ? 'e.g., Academic Hall Rooms 201–203'
                    : 'e.g., CICTE Faculty Panel Room 304'
                }
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-label text-[11px] font-semibold text-light-on-surface mb-1">
                Instructions / Requirements (Optional)
              </label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="e.g., Bring valid school ID and Notice of Admission"
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="btn-spsu-sheen w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-light-primary text-white hover:bg-light-primary-container font-label text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>
                Add {newType === 'exam' ? 'Exam' : 'Interview'} Date to Calendar
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
