'use client';

import React from 'react';

interface SunnSealProps {
  className?: string;
}

export function SunnSeal({ className = 'w-10 h-10' }: SunnSealProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer Royal Navy Seal Ring */}
      <circle cx="32" cy="32" r="30" fill="#0B2545" stroke="#F4B400" strokeWidth="3" />
      <circle cx="32" cy="32" r="24" stroke="#F4B400" strokeWidth="1" strokeDasharray="2 2" />
      {/* Rising Solcrest Sun Rays */}
      <path
        d="M32 12L34.2 19H29.8L32 12ZM46 18L41.5 23.5L39 20.5L46 18ZM18 18L25 20.5L22.5 23.5L18 18ZM51 29H44V26L51 29ZM13 29L20 26V29H13Z"
        fill="#F4B400"
      />
      {/* Sun Disc */}
      <path d="M22 33C22 27.477 26.477 23 32 23C37.523 23 42 27.477 42 33H22Z" fill="#F4B400" />
      {/* Open Book of Light, Knowledge & Public Service */}
      <path
        d="M17 36.5C21.5 35.2 27 36 32 39C37 36 42.5 35.2 47 36.5V47C42.5 45.7 37 46.5 32 49.5C27 46.5 21.5 45.7 17 47V36.5Z"
        fill="#FFFFFF"
      />
      <path d="M32 39V49.5" stroke="#0B2545" strokeWidth="2" />
      {/* Horizon Line */}
      <line x1="18" y1="33" x2="46" y2="33" stroke="#FFFFFF" strokeWidth="1.5" />
    </svg>
  );
}
