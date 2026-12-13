'use client';

import React, { useState } from 'react';
import { Building2, User } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackType?: 'campus' | 'avatar';
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackType = 'campus',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-light-surface-container-low to-light-surface-variant text-light-primary ${className}`}
      >
        {fallbackType === 'avatar' ? (
          <User className="w-5 h-5" aria-hidden="true" />
        ) : (
          <>
            <Building2 className="w-10 h-10 mb-2 opacity-70" aria-hidden="true" />
            <span className="font-label text-label-md text-light-on-surface-variant px-4 text-center">
              Solcrest Public State University
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
