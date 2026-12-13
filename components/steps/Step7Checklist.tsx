'use client';

import React from 'react';
import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { usePortal } from '../PortalProvider';

const PICKUP_SLOTS = [
  'Aug 18, 2026 • 10:00 AM – 12:00 PM',
  'Aug 19, 2026 • 1:00 PM – 3:00 PM',
  'Aug 21, 2026 • 9:00 AM – 11:00 AM',
];

export function Step7Checklist() {
  const { portal, updateChecklist } = usePortal();
  const isFreshman = portal.studentType === 'freshman';

  return (
    <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
            Onboarding &amp; First-Week Tasks
          </h2>
          <p className="font-body text-[12px] text-light-on-surface-variant">
            Classes officially begin on Monday, August 24, 2026.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold">
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          <span>Enrollment Complete</span>
        </span>
      </header>

      <div className="flex flex-col gap-4">
        <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={portal.checklist.orientationRsvp}
              onChange={(e) => updateChecklist({ orientationRsvp: e.target.checked })}
              className="mt-1 rounded border-light-outline text-light-primary focus:ring-light-primary"
            />
            <div>
              <div className="font-title text-[16px] font-semibold text-light-on-surface">
                {isFreshman
                  ? 'Solcrest Scholars Freshmen Orientation & Campus Tour RSVP'
                  : 'Upperclassmen Townhall & CICTE Advising Briefing'}
              </div>
              <div className="font-body text-[12px] text-light-on-surface-variant">
                Thursday, Aug 20, 2026 • 9:00 AM – 12:00 PM at SPSU Public Gymnasium (Solcrest Main)
              </div>
            </div>
          </label>
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-[11px] font-semibold shrink-0 ${
              portal.checklist.orientationRsvp
                ? 'bg-success-container text-on-success-container'
                : 'bg-warning-container text-on-warning-container'
            }`}
          >
            {portal.checklist.orientationRsvp ? 'RSVP Confirmed' : 'Pending RSVP'}
          </span>
        </div>

        <div className="p-4 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={portal.checklist.kitClaimScheduled}
                onChange={(e) => updateChecklist({ kitClaimScheduled: e.target.checked })}
                className="mt-1 rounded border-light-outline text-light-primary focus:ring-light-primary"
              />
              <div>
                <div className="font-title text-[16px] font-semibold text-light-on-surface">
                  Uniform &amp; CICTE Lab Kit Claiming
                </div>
                <div className="font-body text-[12px] text-light-on-surface-variant">
                  SPSU Public Business Affairs Office • Aug 18–22, 2026 (Bring printed or mobile COR)
                </div>
              </div>
            </label>
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full font-label text-[11px] font-semibold shrink-0 ${
                portal.checklist.kitClaimScheduled
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              {portal.checklist.kitClaimScheduled ? 'Pickup Scheduled' : 'Pending Pickup'}
            </span>
          </div>

          <div className="pl-7 flex flex-wrap items-center gap-2">
            <label
              htmlFor="pickup-slot"
              className="font-label text-[12px] font-semibold text-light-on-surface-variant"
            >
              Claiming Window:
            </label>
            <select
              id="pickup-slot"
              value={portal.checklist.pickupSlot}
              onChange={(e) =>
                updateChecklist({
                  pickupSlot: e.target.value,
                  kitClaimScheduled: true,
                })
              }
              className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1 font-body text-[12px] text-light-on-surface"
            >
              {PICKUP_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-5 rounded border border-light-outline-variant bg-light-surface-container-lowest flex items-start gap-3">
          <CalendarClock className="w-6 h-6 text-light-primary shrink-0" aria-hidden="true" />
          <div>
            <div className="font-title text-[16px] font-semibold text-light-on-surface">
              First Day of Classes Reminder — Monday, Aug 24, 2026
            </div>
            <p className="font-body text-[12px] text-light-on-surface-variant mt-1">
              {isFreshman
                ? 'Your first class begins at 8:00 AM in Room CICTE-301 (IS 101 — Fundamentals of Information Systems). Bring your Digital SPSU ID and COR.'
                : 'Your first class begins at 9:00 AM in Room CICTE-304 (IS 301 — Enterprise Architecture & Systems Design). Bring your validated Digital SPSU ID.'}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
