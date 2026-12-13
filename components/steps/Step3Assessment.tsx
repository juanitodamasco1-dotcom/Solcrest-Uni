'use client';

import React, { useRef } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import {
  LAB_FEE,
  MISC_FEE,
  SCHOLARSHIP_OPTIONS,
  TUITION_RATE_PER_UNIT,
  formatPhp,
} from '@/lib/portal-data';
import { usePortal } from '../PortalProvider';

export function Step3Assessment() {
  const {
    portal,
    enrolledUnits,
    tuitionFee,
    grossFees,
    scholarshipDiscount,
    netBalance,
    toggleScholarship,
    attachVoucher,
  } = usePortal();

  const voucherInputRef = useRef<HTMLInputElement | null>(null);

  const handleVoucherChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      attachVoucher(file.name);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              Free Tuition Coverage &amp; Fee Summary (RA 10931)
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              1st Semester, AY 2026–2027 • Eligible public university undergraduates have a ₱0.00 balance under RA 10931 Free Higher Education.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {netBalance === 0 && enrolledUnits > 0 && (
              <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold">
                ₱0.00 • Free Tuition Covered
              </span>
            )}
            <span className="px-3 py-1 rounded-full bg-light-surface-container-low text-light-primary font-label text-[12px] font-semibold tabular-nums">
              {enrolledUnits.toFixed(1)} Units
            </span>
          </div>
        </header>

        <div className="overflow-x-auto rounded border border-light-outline-variant">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                  Fee Category
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant">
                  Details
                </th>
                <th scope="col" className="px-4 py-3 font-label text-[12px] font-semibold text-light-on-surface-variant text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant tabular-nums">
              <tr>
                <td className="px-4 py-3 font-title text-[16px] font-semibold text-light-on-surface">
                  Tuition Fee
                </td>
                <td className="px-4 py-3 font-body text-[14px] text-light-on-surface-variant">
                  {enrolledUnits.toFixed(1)} Units × {formatPhp(TUITION_RATE_PER_UNIT)} / unit
                </td>
                <td className="px-4 py-3 font-mono text-[14px] text-right text-light-on-surface">
                  {formatPhp(tuitionFee)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-title text-[16px] font-semibold text-light-on-surface">
                  Computer &amp; Science Laboratory
                </td>
                <td className="px-4 py-3 font-body text-[14px] text-light-on-surface-variant">
                  Workstation access, cloud credits &amp; lab licenses
                </td>
                <td className="px-4 py-3 font-mono text-[14px] text-right text-light-on-surface">
                  {formatPhp(enrolledUnits > 0 ? LAB_FEE : 0)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-title text-[16px] font-semibold text-light-on-surface">
                  Miscellaneous Fees
                </td>
                <td className="px-4 py-3 font-body text-[14px] text-light-on-surface-variant">
                  Library, Medical/Dental, Athletics, IT Portal, Student Council
                </td>
                <td className="px-4 py-3 font-mono text-[14px] text-right text-light-on-surface">
                  {formatPhp(enrolledUnits > 0 ? MISC_FEE : 0)}
                </td>
              </tr>
              <tr className="bg-light-surface-container-low">
                <td colSpan={2} className="px-4 py-3 font-label text-[14px] font-semibold text-light-on-surface">
                  Gross Assessed Fees
                </td>
                <td className="px-4 py-3 font-mono text-[14px] text-right font-semibold text-light-on-surface">
                  {formatPhp(grossFees)}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="px-4 py-3 font-label text-[14px] font-semibold text-on-success-container">
                  Scholarships &amp; Grants Applied
                </td>
                <td className="px-4 py-3 font-mono text-[14px] text-right text-on-success-container">
                  - {formatPhp(scholarshipDiscount)}
                </td>
              </tr>
              <tr className="bg-light-surface-container-low border-t-2 border-light-primary">
                <td colSpan={2} className="px-4 py-3.5 font-headline text-[18px] font-semibold text-light-primary">
                  Net Student Balance
                </td>
                <td className="px-4 py-3.5 font-mono text-[16px] text-right font-semibold text-light-primary">
                  {formatPhp(netBalance)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>

      <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
        <header>
          <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
            UniFAST Free Higher Education &amp; Scholarships
          </h2>
          <p className="font-body text-[12px] text-light-on-surface-variant">
            Toggle RA 10931 Free Higher Education, CHED TES, or DOST-SEI grants verified by SPSU Public Student Accounts, or attach a scholarship voucher.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SCHOLARSHIP_OPTIONS.map((opt) => {
            const checked = portal.selectedScholarships.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`p-4 rounded border flex items-start gap-3 cursor-pointer transition-colors ${
                  checked
                    ? 'border-light-primary bg-light-surface-container-low'
                    : 'border-light-outline-variant bg-light-surface-container-low hover:border-light-primary'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleScholarship(opt.id)}
                  className="mt-1 rounded border-light-outline text-light-primary focus:ring-light-primary"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-[16px] font-semibold text-light-on-surface">
                      {opt.name}
                    </span>
                    <span className="font-mono text-[12px] text-on-success-container tabular-nums shrink-0">
                      {opt.badge}
                    </span>
                  </div>
                  <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
                    {opt.description}
                  </p>
                </div>
              </label>
            );
          })}

          <div className="p-4 rounded border border-dashed border-light-outline-variant bg-light-surface-container-lowest flex flex-col justify-between gap-3">
            <div>
              <div className="font-title text-[16px] font-semibold text-light-on-surface">
                Institutional / LGU Discount
              </div>
              <p className="font-body text-[12px] text-light-on-surface-variant mt-0.5">
                {portal.voucherFilename
                  ? `Attached: ${portal.voucherFilename} (Pending Verification)`
                  : 'Upload your Notice of Award or Honor Scholar Certificate.'}
              </p>
            </div>
            <input
              ref={voucherInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="sr-only"
              onChange={handleVoucherChange}
            />
            <button
              type="button"
              onClick={() => voucherInputRef.current?.click()}
              className="btn-spsu-outline self-start px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-[12px] font-semibold text-light-primary inline-flex items-center gap-1.5 cursor-pointer"
            >
              {portal.voucherFilename ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-light-secondary" aria-hidden="true" />
                  <span>Voucher Attached</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Upload Grant Voucher</span>
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
