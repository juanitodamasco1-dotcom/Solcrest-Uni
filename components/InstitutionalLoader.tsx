'use client';

import React from 'react';
import { SunnSeal } from '@/components/SunnSeal';

interface InstitutionalLoaderProps {
  title?: string;
  subtitle?: string;
  variant?: 'fullscreen' | 'overlay' | 'panel';
}

export function InstitutionalLoader({
  title = 'Solcrest Public State University',
  subtitle = 'Preparing public university portal...',
  variant = 'fullscreen',
}: InstitutionalLoaderProps) {
  if (variant === 'panel') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-10 sm:p-12 flex flex-col items-center justify-center text-center gap-4 shadow-xs min-h-[320px]"
      >
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="w-16 h-16 rounded-full border-2 border-light-outline-variant border-t-sunn-gold border-r-light-primary animate-spin motion-reduce:animate-none"
          />
          <SunnSeal className="w-11 h-11 absolute" />
        </div>

        <div className="max-w-sm">
          <div className="font-headline text-[16px] font-bold text-light-primary">
            {title}
          </div>
          <p className="font-body text-[13px] text-light-on-surface-variant mt-1">
            {subtitle}
          </p>
        </div>

        <div className="w-44 h-1 rounded-full bg-light-surface-container overflow-hidden">
          <div className="h-full w-2/5 rounded-full bg-light-primary animate-spsu-loading-bar" />
        </div>
      </div>
    );
  }

  const containerClass =
    variant === 'overlay'
      ? 'fixed inset-0 z-50 bg-light-surface/96 backdrop-blur-sm flex flex-col items-center justify-center p-6'
      : 'min-h-screen w-full bg-light-surface flex flex-col items-center justify-center p-6';

  return (
    <div role="status" aria-live="polite" className={containerClass}>
      <div className="w-full max-w-sm flex flex-col items-center text-center gap-5">
        {/* Sun-Crest Seal inside Royal Navy & Gold Orbit Ring */}
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="w-22 h-22 rounded-full border-2 border-light-outline-variant/70 border-t-sunn-gold border-r-light-primary animate-spin motion-reduce:animate-none"
          />
          <SunnSeal className="w-15 h-15 absolute shadow-sm rounded-full" />
        </div>

        <div className="space-y-1.5">
          <div className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-light-secondary">
            Public State University · Tuition-Free Charter
          </div>
          <h2 className="font-headline text-[20px] font-bold text-light-primary tracking-tight">
            {title}
          </h2>
          <p className="font-body text-[13px] text-light-on-surface-variant">
            {subtitle}
          </p>
        </div>

        {/* Sleek Indeterminate Progress Track */}
        <div className="w-56 h-1.5 rounded-full bg-light-surface-container overflow-hidden">
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-light-primary via-sunn-gold to-light-primary animate-spsu-loading-bar" />
        </div>

        <div className="text-[11px] text-light-on-surface-variant/80 italic">
          Lux, Scientia, Servitium
        </div>
      </div>
    </div>
  );
}
