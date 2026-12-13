'use client';

import React, { useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface QuickGuideNoticeProps {
  title?: string;
  summary?: string;
  steps?: string[];
  collapsible?: boolean;
  defaultOpen?: boolean;
  compact?: boolean;
}

export function QuickGuideNotice({
  title = 'First-Time Quick Guide',
  summary,
  steps,
  collapsible = false,
  defaultOpen = true,
  compact = false,
}: QuickGuideNoticeProps) {
  const [open, setOpen] = useState(defaultOpen);
  const isExpanded = !collapsible || open;

  return (
    <div
      role="note"
      className={`rounded-lg border border-light-primary/20 bg-light-surface-container-low/90 ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Info className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
          <span className="font-label text-xs font-bold text-light-primary truncate">
            {title}
          </span>
        </div>
        {collapsible && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-light-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{open ? 'Hide' : 'Show tips'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ease-out ${
                open ? 'rotate-180' : 'rotate-0'
              }`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="guide-content"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-2 space-y-1.5 pl-6"
          >
            {summary && (
              <p className="font-body text-xs text-light-on-surface-variant leading-relaxed">
                {summary}
              </p>
            )}
            {steps && steps.length > 0 && (
              <ol className="list-decimal list-outside pl-4 space-y-1 font-body text-xs text-light-on-surface-variant leading-relaxed">
                {steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
