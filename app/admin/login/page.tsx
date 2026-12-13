'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  X,
} from 'lucide-react';
import { InstitutionalLoader } from '@/components/InstitutionalLoader';
import { usePortal } from '@/components/PortalProvider';
import { SunnSeal } from '@/components/SunnSeal';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';

export default function AdminSignInPage() {
  const router = useRouter();
  const { hydrated, signInAdmin, showToast } = usePortal();

  const [email, setEmail] = useState('registrar.admin@solcrest.edu.ph');
  const [password, setPassword] = useState('SpsuAdmin2026');
  const [showPw, setShowPw] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('registrar.admin@solcrest.edu.ph');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  useLockBodyScroll(forgotOpen);

  useEffect(() => {
    if (!forgotOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setForgotOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [forgotOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim().includes('@') || password.trim().length < 4) {
      setErrorMsg('Please enter a valid institutional email and password.');
      return;
    }

    setBusy(true);
    try {
      const res = await fetch('/api/admin-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          keepSignedIn,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        email?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setErrorMsg(data.error || 'Invalid institutional email or staff password.');
        setBusy(false);
        return;
      }

      signInAdmin(data.email || email.trim());
      setSubmitted(true);
      window.setTimeout(() => {
        router.push('/admin/editor');
      }, 450);
    } catch {
      setErrorMsg('Network error while verifying staff credentials.');
      setBusy(false);
    }
  };

  const handleSso = () => {
    setErrorMsg(
      'External campus SSO is not enabled in this deployment. Please sign in with your staff email and password above.',
    );
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotOpen(false);
    showToast(`Password reset instructions sent to ${resetEmail}.`);
  };

  if (!hydrated) {
    return (
      <InstitutionalLoader
        title="SPSU Admin Portal"
        subtitle="Preparing authorized public university staff sign-in..."
      />
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-light-surface text-light-on-surface">
      {submitted && (
        <InstitutionalLoader
          variant="overlay"
          title="Entering SPSU Admin CMS"
          subtitle="Credentials verified. Loading public university portal content manager..."
        />
      )}
      <div className="w-full max-w-md flex flex-col gap-6">
        {/* Institutional Brand Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <SunnSeal className="w-14 h-14 shadow-sm rounded-full" />
          <div>
            <h1 className="font-headline text-[22px] font-bold text-light-primary">
              SPSU Admin Portal
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant">
              Solcrest Public State University • Public Office of the Registrar &amp; Admissions
            </p>
          </div>
        </div>

        {/* Centered Sign-In Card */}
        <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 sm:p-8 flex flex-col gap-5 shadow-sm">
          <header>
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              Sign in to your staff account
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant mt-1">
              Enter your institutional credentials to manage landing page content and student records.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div>
              <label
                htmlFor="admin-email"
                className="block font-label text-[12px] font-semibold text-light-on-surface mb-1.5"
              >
                Institutional Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                placeholder="registrar.admin@solcrest.edu.ph"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-password"
                  className="font-label text-[12px] font-semibold text-light-on-surface"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-label text-[11px] font-semibold text-light-primary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-low pl-3.5 pr-11 py-2.5 font-body text-[14px] text-light-on-surface focus:border-light-primary focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw((prev) => !prev)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="rounded border-light-outline text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-[12px] text-light-on-surface-variant">
                Keep me signed in on this workstation
              </span>
            </label>

            {errorMsg && (
              <div className="rounded border border-light-error bg-light-error-container text-light-on-error-container p-3 font-label text-[12px] font-semibold">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn-spsu-sheen w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-[14px] font-semibold mt-1 cursor-pointer"
            >
              <span>{busy ? 'Verifying Credentials...' : 'Sign In to Admin Portal'}</span>
              <ArrowRight className="w-4 h-4 btn-arrow-right" aria-hidden="true" />
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-light-outline-variant" />
            <span className="shrink mx-3 font-label text-[11px] font-semibold text-light-on-surface-variant">
              OR CONTINUE WITH
            </span>
            <div className="flex-grow border-t border-light-outline-variant" />
          </div>

          {/* University SSO */}
          <button
            type="button"
            onClick={handleSso}
            className="btn-spsu-outline w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low font-label text-[14px] font-semibold cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>SPSU Institutional Staff SSO</span>
          </button>

          {submitted && (
            <div className="rounded border border-on-success-container bg-success-container text-on-success-container p-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-[12px] font-semibold">
                Credentials verified. Redirecting to Admin CMS...
              </span>
            </div>
          )}
        </article>

        {/* Footer Security Notice */}
        <div className="flex flex-col items-center text-center gap-2">
          <p className="font-body text-[12px] text-light-on-surface-variant">
            Authorized Solcrest Public State University personnel only. All sessions are logged for security.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-label text-[12px] font-semibold text-light-primary hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to SPSU Public Portal</span>
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {forgotOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden overscroll-none"
            onClick={() => setForgotOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-sm max-h-[90vh] overflow-y-auto overscroll-contain rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 shadow-xl flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
                  Reset Staff Password
                </h2>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  aria-label="Close modal"
                  className="p-1 rounded hover:bg-light-surface-container-low transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleResetSubmit} className="flex flex-col gap-3">
                <label className="font-label text-[12px] font-semibold text-light-on-surface">
                  Institutional Email
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-[14px]"
                  required
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="px-4 py-2 rounded border border-light-outline-variant font-label text-[13px] font-semibold hover:bg-light-surface-container-low transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[13px] font-semibold transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Send Reset Link
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
