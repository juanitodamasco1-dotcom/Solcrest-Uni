'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { SunnSeal } from '@/components/SunnSeal';

export function RouteLoadingOverlay() {
  const pathname = usePathname() || '/';
  const [navigating, setNavigating] = useState(false);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    const startTimer = window.setTimeout(() => {
      setNavigating(true);
    }, 0);
    const doneTimer = window.setTimeout(() => {
      setNavigating(false);
    }, 320);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(doneTimer);
    };
  }, [pathname]);

  return (
    <AnimatePresence>
      {navigating && (
        <motion.div
          key={`route-bar-${pathname}`}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="no-print fixed inset-0 z-50 pointer-events-none"
        >
          <div className="fixed top-0 inset-x-0 h-[3px] overflow-hidden bg-sunn-navy-deep/15">
            <motion.div
              initial={{ scaleX: 0.08 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full bg-gradient-to-r from-light-primary via-sunn-gold to-light-primary"
            />
          </div>

          <div className="fixed bottom-5 right-5 flex items-center gap-2.5 rounded-full bg-white/95 backdrop-blur-md border border-light-outline-variant/80 px-3 py-2 shadow-lg">
            <div className="relative flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-light-outline-variant/60 border-t-sunn-gold border-r-light-primary animate-spin motion-reduce:animate-none" />
              <SunnSeal className="w-6 h-6 absolute rounded-full" />
            </div>
            <span className="text-xs font-semibold text-light-primary pr-1">Loading…</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
