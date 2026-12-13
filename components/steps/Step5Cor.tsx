'use client';

import React, { useMemo } from 'react';
import { BadgeCheck, Download, Printer } from 'lucide-react';
import { FRESHMAN_COURSES, formatFormalName } from '@/lib/portal-data';
import { usePortal } from '../PortalProvider';

const QR_MATRIX = [
  1, 1, 1, 0, 1, 0, 1, 1, 1,
  1, 0, 1, 0, 0, 1, 1, 0, 1,
  1, 1, 1, 0, 1, 0, 1, 1, 1,
  0, 0, 0, 1, 0, 1, 0, 0, 0,
  1, 0, 1, 1, 1, 0, 1, 0, 1,
  0, 1, 0, 0, 1, 1, 0, 1, 0,
  1, 1, 1, 0, 1, 0, 1, 0, 1,
  1, 0, 1, 0, 0, 1, 0, 1, 0,
  1, 1, 1, 0, 1, 1, 1, 0, 1,
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function Step5Cor() {
  const { portal, studentProfile, enrolledUnits, showToast } = usePortal();
  const isFreshman = portal.studentType === 'freshman';
  const orRef = portal.orReference || '#SPSU-2026-99412';
  const studentName = studentProfile
    ? formatFormalName(studentProfile, studentProfile.fullName)
    : 'Mendoza, Camille R.';
  const studentId =
    studentProfile?.studentIdNumber || (isFreshman ? '2026-04182' : '2024-01947');
  const programAndYear = studentProfile
    ? `${studentProfile.collegeCode} • ${studentProfile.yearLevel}`
    : isFreshman
      ? 'BSIS • 1st Year'
      : 'BSIS • 3rd Year';

  const rows = useMemo(() => {
    if (isFreshman) {
      return FRESHMAN_COURSES.map((c) => ({
        code: c.code,
        title: c.title,
        sched: `${c.sched} • ${c.room}`,
        units: c.units,
      }));
    }
    return portal.courses
      .filter((c) => c.enlisted)
      .map((c) => {
        const sec = c.sections[c.selectedSection] || c.sections[0];
        return {
          code: c.code,
          title: c.title,
          sched: `${sec.label.split('•')[1]?.trim() || sec.time} • ${sec.room}`,
          units: c.units,
        };
      });
  }, [isFreshman, portal.courses]);

  const handleDownloadCor = () => {
    const htmlContent = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Solcrest Public State University — Official COR (${studentId})</title>
<style>
  body { font-family: Arial, sans-serif; color: #1A1B1E; padding: 32px; max-width: 800px; margin: 0 auto; }
  h1 { color: #0B2545; font-size: 18px; margin: 0 0 4px; }
  .meta { color: #44474E; font-size: 12px; margin-bottom: 16px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; background: #F2F4F8; padding: 12px; border-radius: 6px; margin-bottom: 16px; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border: 1px solid #C9D0DC; padding: 8px 10px; text-align: left; }
  th { background: #F2F4F8; }
  .right { text-align: right; }
</style>
</head>
<body>
  <h1>SOLCREST PUBLIC STATE UNIVERSITY — OFFICE OF THE UNIVERSITY REGISTRAR</h1>
  <div class="meta">Solcrest City • Tuition-Free Public State University • Official COR • 1st Semester, AY 2026–2027 • OR ${escapeHtml(orRef)}</div>
  <div class="grid">
    <div><strong>Student Name</strong><br/>${escapeHtml(studentName)}</div>
    <div><strong>Student ID</strong><br/>${escapeHtml(studentId)}</div>
    <div><strong>Program &amp; Year</strong><br/>${escapeHtml(programAndYear)}</div>
    <div><strong>Total Load</strong><br/>${enrolledUnits.toFixed(1)} Units</div>
  </div>
  <table>
    <thead><tr><th>Code</th><th>Course Title</th><th>Schedule &amp; Room</th><th class="right">Units</th></tr></thead>
    <tbody>
      ${rows
        .map(
          (r) =>
            `<tr><td>${escapeHtml(r.code)}</td><td>${escapeHtml(r.title)}</td><td>${escapeHtml(r.sched)}</td><td class="right">${r.units.toFixed(1)}</td></tr>`,
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SPSU_COR_${studentId}_AY2026_1.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Official SPSU COR (${studentId}) downloaded.`);
  };

  return (
    <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-6 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <BadgeCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-headline text-[17px] font-bold text-light-primary">
              SOLCREST PUBLIC STATE UNIVERSITY — OFFICE OF THE UNIVERSITY REGISTRAR
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Solcrest City • Public State University • Official COR • 1st Semester, AY 2026–2027 • OR {orRef}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold border border-on-success-container">
          <BadgeCheck className="w-4 h-4" aria-hidden="true" />
          <span>OFFICIALLY ENROLLED</span>
        </span>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded bg-light-surface-container-low">
        <div>
          <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
            Student Name
          </div>
          <div className="font-title text-[16px] font-semibold text-light-on-surface">
            {studentName}
          </div>
        </div>
        <div>
          <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
            Student ID
          </div>
          <div className="font-mono text-[14px] text-light-primary tabular-nums">{studentId}</div>
        </div>
        <div>
          <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
            Program &amp; Year
          </div>
          <div className="font-title text-[16px] font-semibold text-light-on-surface">
            {programAndYear}
          </div>
        </div>
        <div>
          <div className="font-label text-[11px] font-semibold text-light-on-surface-variant">
            Total Load
          </div>
          <div className="font-mono text-[14px] text-light-on-surface tabular-nums">
            {enrolledUnits.toFixed(1)} Units
          </div>
        </div>
      </div>

      {/* Enrolled Subjects Summary Table */}
      <div className="overflow-x-auto rounded border border-light-outline-variant">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant">
                Code
              </th>
              <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant">
                Course Title
              </th>
              <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant">
                Schedule &amp; Room
              </th>
              <th scope="col" className="px-4 py-2.5 font-label text-[12px] font-semibold text-light-on-surface-variant text-right">
                Units
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {rows.map((r) => (
              <tr key={r.code}>
                <td className="px-4 py-2.5 font-mono text-[12px] text-light-primary">{r.code}</td>
                <td className="px-4 py-2.5 font-body text-[14px] text-light-on-surface">
                  {r.title}
                </td>
                <td className="px-4 py-2.5 font-body text-[12px] text-light-on-surface-variant">
                  {r.sched}
                </td>
                <td className="px-4 py-2.5 font-body text-[14px] text-right tabular-nums">
                  {r.units.toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* QR Verification & Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-light-outline-variant">
        <div className="flex items-center gap-4">
          <div
            className="p-2 rounded bg-light-surface-container-lowest border border-light-outline-variant shrink-0"
            aria-label="Verified COR QR Code"
          >
            <div className="grid grid-cols-9 gap-0.5 w-14 h-14">
              {QR_MATRIX.map((cell, idx) => (
                <div
                  key={idx}
                  className={cell ? 'bg-light-primary rounded-[1px]' : 'bg-transparent'}
                />
              ))}
            </div>
          </div>
          <div>
            <div className="font-label text-[14px] font-semibold text-light-on-surface">
              Digital Registrar Verification
            </div>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Signed electronically by the University Registrar • Valid for campus entry &amp; ID claiming.
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-spsu-outline flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low font-label text-[13px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print COR</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCor}
            className="btn-spsu-sheen flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Official COR</span>
          </button>
        </div>
      </div>
    </article>
  );
}
