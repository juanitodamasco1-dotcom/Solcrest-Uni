import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import './globals.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PortalProvider } from '@/components/PortalProvider';
import { RouteLoadingOverlay } from '@/components/RouteLoadingOverlay';
import { ToastBanner } from '@/components/ToastBanner';

export const metadata: Metadata = {
  title: 'Solcrest Public State University (SPSU) — Public University Portal & Enrollment',
  description:
    'Official tuition-free public state university web portal and 7-step online enrollment system of Solcrest Public State University (SPSU).',
  openGraph: {
    title: 'Solcrest Public State University (SPSU) — Public University Portal & Enrollment',
    description:
      'Official tuition-free public state university web portal and 7-step online enrollment system of Solcrest Public State University (SPSU).',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Solcrest Public State University (SPSU) — Public University Portal & Enrollment',
    description:
      'Official tuition-free public state university web portal and 7-step online enrollment system of Solcrest Public State University (SPSU).',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className="bg-light-surface text-light-on-surface font-body antialiased min-h-screen"
      >
        <ErrorBoundary>
          <PortalProvider>
            <Suspense fallback={null}>
              <RouteLoadingOverlay />
            </Suspense>
            {children}
            <ToastBanner />
          </PortalProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
