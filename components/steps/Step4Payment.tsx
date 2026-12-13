'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  CreditCard,
  QrCode,
  Receipt,
  Upload,
  X,
} from 'lucide-react';
import {
  NameParts,
  composeFullName,
  formatPhp,
  splitDisplayName,
} from '@/lib/portal-data';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import { NamePartsFields } from '../NamePartsFields';
import { usePortal } from '../PortalProvider';

export function Step4Payment() {
  const {
    portal,
    studentProfile,
    netBalance,
    amountDueNow,
    setPaymentPlan,
    verifyPayment,
  } = usePortal();

  const [gatewayModal, setGatewayModal] = useState<string | null>(null);
  useLockBodyScroll(Boolean(gatewayModal));

  useEffect(() => {
    if (!gatewayModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGatewayModal(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gatewayModal]);
  const [payerName, setPayerName] = useState<NameParts>({
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
  });
  const [accountRef, setAccountRef] = useState('0917-555-0148');
  const receiptInputRef = useRef<HTMLInputElement | null>(null);

  const openGatewayModal = (method: string) => {
    if (studentProfile) {
      setPayerName({
        firstName: studentProfile.firstName || splitDisplayName(studentProfile.fullName).firstName,
        middleName: studentProfile.middleName || '',
        lastName: studentProfile.lastName || splitDisplayName(studentProfile.fullName).lastName,
        suffix: studentProfile.suffix || '',
      });
    }
    setGatewayModal(method);
  };

  const installmentDue = Math.round(netBalance * 0.4);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      verifyPayment('LandBank Deposit Slip', '#SPSU-2026-99412', file.name);
      e.target.value = '';
    }
  };

  const handleGatewayConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gatewayModal) return;
    if (!payerName.firstName.trim() || !payerName.lastName.trim()) return;
    const refCode = `#SPSU-2026-${Math.floor(90000 + Math.random() * 9999)}`;
    const payerDisplay = composeFullName(payerName);
    verifyPayment(
      `${gatewayModal} (${payerDisplay})`,
      refCode,
      `${gatewayModal.replace(/[^a-zA-Z0-9]/g, '_')}_Receipt.pdf`,
    );
    setGatewayModal(null);
  };

  return (
    <div className="flex flex-col gap-6">
      {netBalance === 0 ? (
        <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                Free Higher Education Validation (RA 10931)
              </h2>
              <p className="font-body text-[13px] text-light-on-surface-variant mt-0.5">
                Your tuition and mandatory public school fees are 100% subsidized under Republic Act No. 10931. No payment is required.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-[12px] font-semibold ${
                portal.orVerified
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              {portal.orVerified ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>RA 10931 Validated ({portal.orReference || '#SPSU-2026-RA10931'})</span>
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ready for ₱0.00 Validation</span>
                </>
              )}
            </span>
          </header>

          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="font-label text-[12px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                Total Amount Due
              </div>
              <div className="font-headline text-[28px] font-semibold text-on-success-container tabular-nums">
                {formatPhp(0)}
              </div>
              <p className="font-body text-[12px] text-light-on-surface-variant mt-1">
                Covered by UniFAST Free Higher Education (RA 10931). Click below to confirm your zero-balance enrollment validation and unlock your Official COR.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                verifyPayment(
                  'RA 10931 Free Higher Education Waiver',
                  '#SPSU-2026-RA10931',
                  'RA10931_Zero_Balance_Validation.pdf',
                )
              }
              className="btn-spsu-sheen px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>
                {portal.orVerified ? 'Re-confirm ₱0.00 Validation' : 'Confirm ₱0.00 RA 10931 Validation'}
              </span>
            </button>
          </div>
        </article>
      ) : (
        <>
          <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
            <header>
              <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                1. Choose Payment Option
              </h2>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                Select full settlement or the 40% downpayment installment plan for non-covered fees.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentPlan('full')}
                className={`text-left rounded-xl p-5 flex flex-col gap-2 transition-colors cursor-pointer ${
                  portal.paymentPlan === 'full'
                    ? 'border-2 border-light-primary bg-light-surface-container-lowest'
                    : 'border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`font-title text-[16px] font-semibold ${
                      portal.paymentPlan === 'full' ? 'text-light-primary' : 'text-light-on-surface'
                    }`}
                  >
                    Full Payment Plan
                  </span>
                  {portal.paymentPlan === 'full' ? (
                    <CircleDot className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="w-5 h-5 text-light-outline shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div className="font-headline text-[22px] font-semibold text-light-on-surface tabular-nums">
                  {formatPhp(netBalance)}
                </div>
                <p className="font-body text-[12px] text-light-on-surface-variant">
                  100% upfront settlement with zero installment surcharge.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentPlan('installment')}
                className={`text-left rounded-xl p-5 flex flex-col gap-2 transition-colors cursor-pointer ${
                  portal.paymentPlan === 'installment'
                    ? 'border-2 border-light-primary bg-light-surface-container-lowest'
                    : 'border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`font-title text-[16px] font-semibold ${
                      portal.paymentPlan === 'installment'
                        ? 'text-light-primary'
                        : 'text-light-on-surface'
                    }`}
                  >
                    Installment Plan (40% Downpayment)
                  </span>
                  {portal.paymentPlan === 'installment' ? (
                    <CircleDot className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="w-5 h-5 text-light-outline shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div className="font-headline text-[22px] font-semibold text-light-on-surface tabular-nums">
                  {formatPhp(installmentDue)} due now
                </div>
                <p className="font-body text-[12px] text-light-on-surface-variant">
                  Balance split across Prelims, Midterms, and Finals.
                </p>
              </button>
            </div>

            <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-3">
              <div className="font-label text-[14px] font-semibold text-light-on-surface">
                2. Pay via Online Gateway (Instant OR Validation)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => openGatewayModal('GCash / Maya QR')}
                  className="btn-spsu-outline p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary flex items-center justify-center gap-2 font-label text-[14px] font-semibold text-light-primary cursor-pointer whitespace-nowrap"
                >
                  <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>GCash / Maya QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => openGatewayModal('LandBank Link.BizPortal')}
                  className="btn-spsu-outline p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary flex items-center justify-center gap-2 font-label text-[14px] font-semibold text-light-primary cursor-pointer whitespace-nowrap"
                >
                  <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>LandBank Link.BizPortal</span>
                </button>
                <button
                  type="button"
                  onClick={() => openGatewayModal('Credit / Debit Card')}
                  className="btn-spsu-outline p-3 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary flex items-center justify-center gap-2 font-label text-[14px] font-semibold text-light-primary cursor-pointer whitespace-nowrap"
                >
                  <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Credit / Debit Card</span>
                </button>
              </div>
            </div>
          </article>

          <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              3. Proof of Payment &amp; OR Verification
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              Upload your bank deposit slip or e-wallet receipt for cashier validation.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-[12px] font-semibold ${
              portal.orVerified
                ? 'bg-success-container text-on-success-container'
                : 'bg-warning-container text-on-warning-container'
            }`}
          >
            {portal.orVerified ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>OR Verified ({portal.orReference || '#SPSU-2026-99412'})</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pending OR Verification</span>
              </>
            )}
          </span>
        </header>

        <div className="rounded border border-dashed border-light-outline-variant bg-light-surface-container-low p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Receipt className="w-7 h-7 text-light-primary shrink-0" aria-hidden="true" />
            <div>
              <div className="font-title text-[16px] font-semibold text-light-on-surface">
                {portal.orFilename || 'No receipt uploaded yet'}
              </div>
              <div className="font-body text-[12px] text-light-on-surface-variant">
                {portal.orVerified
                  ? `Settled via ${portal.paymentMethod || 'Online Payment'} • Amount: ${formatPhp(amountDueNow)}`
                  : 'Accepted: PNG, JPG, PDF (max 5 MB)'}
              </div>
            </div>
          </div>
          <input
            ref={receiptInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="sr-only"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={() => receiptInputRef.current?.click()}
            className="btn-spsu-sheen px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{portal.orVerified ? 'Replace Receipt' : 'Upload Proof of Payment'}</span>
          </button>
        </div>
      </article>
        </>
      )}

      {/* Online Gateway Checkout Modal */}
      <AnimatePresence>
        {gatewayModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
            onClick={() => setGatewayModal(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 shadow-xl flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  {gatewayModal} Checkout
                </h2>
                <button
                  type="button"
                  onClick={() => setGatewayModal(null)}
                  aria-label="Close payment modal"
                  className="p-1 rounded hover:bg-light-surface-container-low text-light-on-surface-variant transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 rounded bg-light-surface-container-low flex items-center justify-between">
                <span className="font-label text-[13px] font-semibold text-light-on-surface-variant">
                  Amount to Pay Now
                </span>
                <span className="font-headline text-[20px] font-semibold text-light-primary tabular-nums">
                  {formatPhp(amountDueNow)}
                </span>
              </div>
              <form onSubmit={handleGatewayConfirm} className="flex flex-col gap-4">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low/60 p-3">
                  <div className="font-label text-[11px] font-bold uppercase tracking-wider text-light-primary mb-2">
                    Account Holder / Payer Name (Separate Parts)
                  </div>
                  <NamePartsFields
                    idPrefix="payer"
                    value={payerName}
                    onChange={setPayerName}
                    compact
                  />
                </div>
                <div>
                  <label className="block font-label text-[12px] font-semibold text-light-on-surface mb-1">
                    {gatewayModal === 'GCash / Maya QR'
                      ? 'Registered Mobile Number'
                      : gatewayModal === 'LandBank Link.BizPortal'
                        ? 'LandBank Link.Biz Reference / Merchant Ref'
                        : 'Card Last 4 Digits / Billing Ref'}
                  </label>
                  <input
                    type="text"
                    value={accountRef}
                    onChange={(e) => setAccountRef(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-mono text-[14px]"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setGatewayModal(null)}
                    className="px-4 py-2 rounded border border-light-outline-variant font-label text-[13px] font-semibold hover:bg-light-surface-container-low transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-spsu-sheen px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[13px] font-semibold cursor-pointer"
                  >
                    Authorize &amp; Issue OR
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
