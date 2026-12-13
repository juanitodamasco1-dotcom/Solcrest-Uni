'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Search } from 'lucide-react';
import { FRESHMAN_COURSES } from '@/lib/portal-data';
import { usePortal } from '../PortalProvider';

const DAYS: Array<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'> = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
];

export function Step2Advising() {
  const { portal, enrolledUnits, toggleCourseEnlistment, changeCourseSection } = usePortal();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'enlisted' | 'core' | 'ge'>('all');

  const isFreshman = portal.studentType === 'freshman';

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return portal.courses.filter((c) => {
      const matchesQuery =
        !q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (filter === 'enlisted') return c.enlisted;
      if (filter === 'core') return c.category === 'core';
      if (filter === 'ge') return c.category === 'ge';
      return true;
    });
  }, [filter, portal.courses, search]);

  const timetableItems = useMemo(() => {
    if (isFreshman) {
      return FRESHMAN_COURSES.map((c) => ({
        code: c.code,
        title: c.title,
        day: c.day,
        time: c.time,
        room: c.room,
      }));
    }
    return portal.courses
      .filter((c) => c.enlisted)
      .map((c) => {
        const sec = c.sections[c.selectedSection] || c.sections[0];
        return {
          code: c.code,
          title: c.title,
          day: sec.day,
          time: sec.time,
          room: sec.room,
        };
      });
  }, [isFreshman, portal.courses]);

  return (
    <div className="flex flex-col gap-6">
      {/* Advising Approval Card */}
      <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Academic Advising Clearance
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[11px] font-semibold">
                Approved
              </span>
            </div>
            <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
              {isFreshman
                ? 'Block Adviser: Prof. Marco Reyes (CICTE) • Pre-Assigned Block: BSIS-1A'
                : 'Faculty Adviser: Dr. Elena Santos (CICTE) • Allowed Load: 12.0–24.0 Units • Curriculum: BSIS 2024'}
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
            Selected Load
          </div>
          <div className="font-headline text-[22px] font-semibold text-light-primary tabular-nums">
            {isFreshman ? '21.0 Units' : `${enrolledUnits.toFixed(1)} / 24.0 Units`}
          </div>
        </div>
      </article>

      {isFreshman ? (
        /* Freshman Pre-Assigned Block Section */
        <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Pre-Assigned Block Section: BSIS-1A
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                First-year block schedules are curated by the College of Information &amp; Communications Technology and Engineering (CICTE).
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold tabular-nums">
              21.0 Units Assigned
            </span>
          </header>

          <div className="overflow-x-auto rounded border border-light-outline-variant">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Code
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Course Title
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-right">
                    Units
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Schedule
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Room
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {FRESHMAN_COURSES.map((c) => (
                  <tr key={c.code} className="hover:bg-light-surface-container-low/50">
                    <td className="px-4 py-3 font-mono text-[12px] text-light-primary">{c.code}</td>
                    <td className="px-4 py-3 font-body text-[14px] text-light-on-surface">{c.title}</td>
                    <td className="px-4 py-3 font-body text-[14px] text-right tabular-nums">
                      {c.units.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 font-body text-[14px] text-light-on-surface-variant">
                      {c.sched}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-light-on-surface-variant">
                      {c.room}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : (
        /* Continuing Student Course Enlistment Table */
        <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden">
          <div className="p-5 border-b border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Available Courses for Enlistment
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                Choose sections below. Schedule conflicts are checked automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search code or title..."
                  className="w-full sm:w-52 pl-9 pr-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>
              <select
                aria-label="Filter courses"
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-label text-[12px] font-semibold text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="all">All Courses</option>
                <option value="enlisted">Enlisted Only</option>
                <option value="core">Core IS / Computing</option>
                <option value="ge">General Ed</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Course
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Prerequisite
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                    Section &amp; Schedule
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-right">
                    Units
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center font-body text-[14px] text-light-on-surface-variant"
                    >
                      No courses match your search or filter.
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((c) => (
                    <tr key={c.code} className="hover:bg-light-surface-container-low/40">
                      <td className="px-4 py-3">
                        <div className="font-mono text-[12px] text-light-primary">{c.code}</div>
                        <div className="font-body text-[14px] text-light-on-surface">{c.title}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full font-label text-[11px] font-semibold whitespace-nowrap ${
                            c.eligible
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-light-error-container text-light-on-error-container'
                          }`}
                        >
                          {c.prereq}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Select section for ${c.code}`}
                          disabled={!c.eligible}
                          value={c.selectedSection}
                          onChange={(e) => changeCourseSection(c.code, Number(e.target.value))}
                          className="rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 font-body text-[12px] text-light-on-surface disabled:opacity-60"
                        >
                          {c.sections.map((sec, idx) => (
                            <option key={sec.label} value={idx}>
                              {sec.label} ({sec.slots})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right font-body text-[14px] tabular-nums">
                        {c.units.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!c.eligible ? (
                          <button
                            type="button"
                            disabled
                            className="px-3 py-1.5 rounded bg-light-surface-container-low text-light-on-surface-variant font-label text-[12px] font-semibold cursor-not-allowed"
                          >
                            Locked
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleCourseEnlistment(c.code)}
                            className={`px-3 py-1.5 rounded font-label text-[12px] font-semibold cursor-pointer whitespace-nowrap ${
                              c.enlisted
                                ? 'btn-spsu-outline border border-light-outline-variant bg-light-surface-container-low text-light-error hover:bg-light-error-container'
                                : 'btn-spsu-sheen bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                            }`}
                          >
                            {c.enlisted ? 'Drop' : 'Enlist'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </article>
      )}

      {/* Weekly Visual Timetable */}
      <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              Weekly Visual Timetable
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Monday–Saturday schedule grid with room assignments and conflict status
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>No Conflicts</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-light-surface-container-low text-light-primary font-label text-[12px] font-semibold tabular-nums">
              {enrolledUnits.toFixed(1)} Units
            </span>
          </div>
        </header>

        <div className="overflow-x-auto">
          <div className="grid grid-cols-6 min-w-[680px] gap-3">
            {DAYS.map((day) => {
              const matches = timetableItems.filter((item) => {
                if (day === 'Mon' || day === 'Wed' || day === 'Fri') return item.day === 'MWF';
                if (day === 'Tue' || day === 'Thu') return item.day === 'TTh';
                return item.day === 'Sat';
              });

              return (
                <div
                  key={day}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low p-2.5 flex flex-col gap-2 min-h-[160px]"
                >
                  <div className="font-label text-[12px] font-semibold text-light-on-surface-variant pb-1.5 border-b border-light-outline-variant">
                    {day}
                  </div>
                  {matches.length === 0 ? (
                    <div className="font-body text-[12px] text-light-on-surface-variant py-4 text-center">
                      No classes
                    </div>
                  ) : (
                    matches.map((m) => (
                      <div
                        key={`${day}-${m.code}`}
                        className="p-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-0.5"
                      >
                        <div className="font-mono text-[12px] text-light-primary">{m.code}</div>
                        <div className="font-label text-[11px] font-semibold text-light-on-surface truncate">
                          {m.title}
                        </div>
                        <div className="font-body text-[11px] text-light-on-surface-variant tabular-nums">
                          {m.time} • {m.room}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </article>
    </div>
  );
}
