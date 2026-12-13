'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePortal } from './PortalProvider';

export function ToastBanner() {
  const { toast, dismissToast } = usePortal();

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-auto rounded-lg border p-3.5 shadow-lg flex items-start gap-3 ${
              toast.tone === 'error'
                ? 'bg-light-error-container border-light-error text-light-on-error-container'
                : toast.tone === 'warning'
                  ? 'bg-warning-container border-warning text-on-warning-container'
                  : 'bg-success-container border-on-success-container text-on-success-container'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : toast.tone === 'warning' ? (
              <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <p className="font-label text-[13px] font-semibold leading-snug flex-1">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="p-1 rounded-md hover:bg-black/8 active:scale-95 transition-transform shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
