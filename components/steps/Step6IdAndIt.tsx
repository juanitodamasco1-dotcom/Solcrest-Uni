'use client';

import React, { useRef } from 'react';
import {
  BadgeCheck,
  Camera,
  CheckCircle2,
  Copy,
  Laptop,
  Mail,
  Wifi,
} from 'lucide-react';
import { STUDENT_AVATAR_IMAGE } from '@/lib/portal-data';
import { usePortal } from '../PortalProvider';
import { SmartImage } from '../SmartImage';
import { SunnSeal } from '../SunnSeal';

export function Step6IdAndIt() {
  const { portal, studentProfile, setIdPhotoUrl, activateService, showToast } = usePortal();
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const isFreshman = portal.studentType === 'freshman';
  const studentName = studentProfile?.fullName || 'Camille R. Mendoza';
  const studentId =
    studentProfile?.studentIdNumber || (isFreshman ? '2026-04182' : '2024-01947');
  const studentEmail =
    studentProfile?.email ||
    (studentProfile
      ? `${studentProfile.studentIdNumber.toLowerCase()}@solcrest.edu.ph`
      : 'c.mendoza@solcrest.edu.ph');
  const programLabel = studentProfile
    ? `${studentProfile.program} • ${studentProfile.collegeCode}`
    : 'BS Information Systems • CICTE';
  const idPhoto = portal.idPhotoUrl || studentProfile?.photoURL || STUDENT_AVATAR_IMAGE;

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIdPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const copyCredential = async (label: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      showToast(`${label} copied to clipboard.`);
    } catch {
      showToast(`${label}: ${val}`);
    }
  };

  const services = [
    {
      key: 'email' as const,
      icon: Mail,
      title: 'Institutional Email',
      subtitle: studentEmail,
      monoSub: true,
      cta: 'Activate Email',
      secretLabel: 'Temp Pass',
      secretVal: 'SPSU#2026IS',
    },
    {
      key: 'lms' as const,
      icon: Laptop,
      title: 'SPSU e-Learning (LMS)',
      subtitle: 'Auto-syncs your enlisted subjects & syllabi.',
      monoSub: false,
      cta: 'Activate LMS',
      secretLabel: 'Portal SSO',
      secretVal: 'lms.solcrest.edu.ph',
    },
    {
      key: 'wifi' as const,
      icon: Wifi,
      title: 'Campus Wi-Fi',
      subtitle: 'SSID: SPSU-Campus-WiFi',
      monoSub: true,
      cta: 'Generate Credentials',
      secretLabel: 'Wi-Fi Key',
      secretVal: 'SPSU-WIFI-88412',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Digital Student ID Card */}
      <article className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-light-on-surface">
              Digital Student ID Card
            </h2>
            <p className="font-body text-[12px] text-light-on-surface-variant">
              {isFreshman
                ? 'Upload or update your official portrait for your physical and digital campus ID.'
                : 'Digital semester validation sticker applied for 1st Semester, AY 2026–2027.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-[12px] font-semibold">
            <BadgeCheck className="w-4 h-4" aria-hidden="true" />
            <span>Validated: 1st Sem AY 2026–2027</span>
          </span>
        </header>

        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="w-full max-w-sm rounded-xl bg-sunn-navy-deep text-light-on-primary p-5 flex flex-col gap-4 shadow-md border-t-4 border-sunn-gold">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <SunnSeal className="w-6 h-6 shrink-0" />
                <span className="font-headline text-[12px] font-bold tracking-wide truncate">
                  SOLCREST PUBLIC STATE UNIV.
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-sunn-gold text-sunn-navy-deep font-mono text-[11px] font-bold shrink-0">
                AY 26-27
              </span>
            </div>
            <div className="flex items-center gap-4">
              <SmartImage
                src={idPhoto}
                alt={`${studentName} ID portrait`}
                className="w-20 h-20 rounded object-cover border-2 border-sunn-gold shrink-0"
                fallbackType="avatar"
              />
              <div className="min-w-0">
                <div className="font-headline text-[16px] font-semibold truncate">
                  {studentName}
                </div>
                <div className="font-mono text-[12px] text-sunn-gold tabular-nums">
                  ID: {studentId}
                </div>
                <div className="font-body text-[12px] text-light-on-primary-container truncate">
                  {programLabel}
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-3">
            <div className="font-title text-[16px] font-semibold text-light-on-surface">
              {isFreshman
                ? 'Freshman ID Photo & Card Issuance'
                : 'Digital Semester Validation Sticker'}
            </div>
            <p className="font-body text-[14px] text-light-on-surface-variant">
              Your digital ID is active for campus gate entry and library access. Physical PVC card pickup begins Aug 18 at the Student Affairs Office.
            </p>
            {isFreshman && (
              <>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handlePhotoSelect}
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="btn-spsu-outline self-start inline-flex items-center gap-2 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-[12px] font-semibold text-light-primary cursor-pointer"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>Upload / Capture ID Photo</span>
                </button>
              </>
            )}
          </div>
        </div>
      </article>

      {/* One-Click IT Activation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {services.map((svc) => {
          const Icon = svc.icon;
          const active = portal.activatedServices[svc.key];
          return (
            <article
              key={svc.key}
              className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Icon className="w-6 h-6 text-light-primary" aria-hidden="true" />
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-[11px] font-semibold ${
                      active
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-warning-container text-on-warning-container'
                    }`}
                  >
                    {active ? 'Active' : 'Ready'}
                  </span>
                </div>
                <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
                  {svc.title}
                </h3>
                <p
                  className={`mt-1 text-light-on-surface-variant ${
                    svc.monoSub
                      ? 'font-mono text-[12px] break-all'
                      : 'font-body text-[12px]'
                  }`}
                >
                  {svc.subtitle}
                </p>

                {active && (
                  <div className="mt-3 p-2.5 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-label text-[10px] font-semibold text-light-on-surface-variant">
                        {svc.secretLabel}
                      </div>
                      <div className="font-mono text-[12px] text-light-primary truncate">
                        {svc.secretVal}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCredential(svc.secretLabel, svc.secretVal)}
                      aria-label={`Copy ${svc.secretLabel}`}
                      className="p-1.5 rounded hover:bg-light-surface-container text-light-primary shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={active}
                onClick={() => activateService(svc.key)}
                className={`w-full py-2 px-3 rounded font-label text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-success-container text-on-success-container cursor-default'
                    : 'btn-spsu-sheen bg-light-primary text-light-on-primary hover:bg-light-primary-container cursor-pointer'
                }`}
              >
                {active ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Credentials Active</span>
                  </>
                ) : (
                  <span>{svc.cta}</span>
                )}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
