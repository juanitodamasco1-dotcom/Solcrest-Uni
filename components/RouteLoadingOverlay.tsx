'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';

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
          className="no-print fixed top-0 inset-x-0 z-50 h-[3px] pointer-events-none overflow-hidden bg-sunn-navy-deep/15"
        >
          <motion.div
            initial={{ scaleX: 0.08 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-full bg-gradient-to-r from-light-primary via-sunn-gold to-light-primary"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
