'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera, CheckCircle2, Loader2, RotateCcw, UserCog, X } from 'lucide-react';
import { usePortal } from '@/components/PortalProvider';
import { SmartImage } from '@/components/SmartImage';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import {
  STUDENT_AVATAR_IMAGE,
  SUNN_CAMPUSES,
  SUNN_COLLEGES,
} from '@/lib/portal-data';
import {
  StudentAccountProfile,
  SunnCampusName,
  SunnCollegeCode,
  SunnYearLevel,
} from '@/lib/portal-types';

const YEAR_LEVELS: SunnYearLevel[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Graduate',
];

const AVATAR_PRESETS = [
  { label: 'Default Portrait', src: STUDENT_AVATAR_IMAGE },
  { label: 'Classic Portrait', src: '/images/spsu_student_portrait.jpg' },
];

interface StudentProfileModalProps {
  open: boolean;
  onClose: () => void;
}

interface StudentProfileFormProps {
  studentProfile: StudentAccountProfile;
  initialPhoto: string | null;
  onClose: () => void;
}

function StudentProfileForm({
  studentProfile,
  initialPhoto,
  onClose,
}: StudentProfileFormProps) {
  const { updateStudentProfile } = usePortal();

  const [firstName, setFirstName] = useState(studentProfile.firstName || '');
  const [middleName, setMiddleName] = useState(studentProfile.middleName || '');
  const [lastName, setLastName] = useState(studentProfile.lastName || '');
  const [suffix, setSuffix] = useState(studentProfile.suffix || '');
  const [phoneNumber, setPhoneNumber] = useState(studentProfile.phoneNumber || '');
  const [campus, setCampus] = useState<SunnCampusName>(
    studentProfile.campus || 'Solcrest Main Campus',
  );
  const [collegeCode, setCollegeCode] = useState<SunnCollegeCode>(
    studentProfile.collegeCode || 'CICTE',
  );
  const [program, setProgram] = useState(
    studentProfile.program || 'BS in Information Systems',
  );
  const [yearLevel, setYearLevel] = useState<SunnYearLevel>(
    studentProfile.yearLevel || '1st Year',
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(initialPhoto);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const selectedCollege =
    SUNN_COLLEGES.find((c) => c.code === collegeCode) ?? SUNN_COLLEGES[0];

  const handleCollegeChange = (nextCode: SunnCollegeCode) => {
    setCollegeCode(nextCode);
    const col = SUNN_COLLEGES.find((c) => c.code === nextCode);
    if (col && col.programs.length > 0 && !col.programs.includes(program)) {
      setProgram(col.programs[0]);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Profile image must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('First name and last name are required.');
      return;
    }
    setBusy(true);
    try {
      await updateStudentProfile({
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        suffix: suffix.trim(),
        phoneNumber: phoneNumber.trim(),
        campus,
        collegeCode,
        program,
        yearLevel,
        photoDataUrl,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save profile customization.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: 8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-light-outline-variant bg-white shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-light-outline-variant">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-light-primary/10 text-light-primary flex items-center justify-center">
            <UserCog className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="profile-modal-title"
              className="font-headline text-base font-bold text-light-primary"
            >
              Customize Student Profile
            </h2>
            <p className="text-xs text-light-on-surface-variant">
              Student ID:{' '}
              <span className="font-mono font-semibold">{studentProfile.studentIdNumber}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile customization"
          className="p-2 rounded-lg text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {/* Avatar Customization */}
        <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-low/60 p-4 flex flex-col sm:flex-row items-center gap-4">
          <SmartImage
            src={photoDataUrl || STUDENT_AVATAR_IMAGE}
            alt="Student profile preview"
            className="w-20 h-20 rounded-full object-cover border-2 border-sunn-gold shrink-0"
            fallbackType="avatar"
          />
          <div className="flex-1 space-y-2 text-center sm:text-left">
            <div className="text-xs font-bold text-light-primary">
              Profile &amp; Student ID Photo
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-primary text-white text-xs font-semibold hover:bg-light-primary-container cursor-pointer">
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.src}
                  type="button"
                  onClick={() => setPhotoDataUrl(preset.src)}
                  className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant bg-white text-xs font-semibold text-light-on-surface hover:border-light-primary cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-light-on-surface-variant hover:text-light-error cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Name Parts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1">
              First Name *
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm focus:border-light-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1">
              Middle Name
            </label>
            <input
              type="text"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm focus:border-light-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1">
              Last Name *
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm focus:border-light-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1">
              Suffix (e.g. Jr., III)
            </label>
            <input
              type="text"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-sm focus:border-light-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Contact & Academic */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1.5">
              Cellphone Number
            </label>
            <input
              type="tel"
              placeholder="0917 123 4567"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm leading-snug focus:border-light-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1.5">
              Assigned Campus
            </label>
            <select
              value={campus}
              onChange={(e) => setCampus(e.target.value as SunnCampusName)}
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm leading-snug focus:border-light-primary focus:outline-none"
            >
              {SUNN_CAMPUSES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-light-on-surface mb-1.5">
              College
            </label>
            <select
              value={collegeCode}
              onChange={(e) => handleCollegeChange(e.target.value as SunnCollegeCode)}
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm leading-snug focus:border-light-primary focus:outline-none"
            >
              {SUNN_COLLEGES.map((col) => (
                <option key={col.code} value={col.code}>
                  {col.code} — {col.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1.5">
              Year Level
            </label>
            <select
              value={yearLevel}
              onChange={(e) => setYearLevel(e.target.value as SunnYearLevel)}
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm leading-snug focus:border-light-primary focus:outline-none"
            >
              {YEAR_LEVELS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-light-on-surface mb-1.5">
              Degree Program
            </label>
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm leading-snug focus:border-light-primary focus:outline-none"
            >
              {selectedCollege.programs.map((prog) => (
                <option key={prog} value={prog}>
                  {prog}
                </option>
              ))}
            </select>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-light-error bg-light-error-container text-light-on-error-container px-3.5 py-2.5 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-light-outline-variant text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="btn-spsu-sheen inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-light-primary text-white hover:bg-light-primary-container disabled:opacity-60 text-xs font-semibold cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{busy ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export function StudentProfileModal({ open, onClose }: StudentProfileModalProps) {
  const { studentProfile, portal } = usePortal();
  useLockBodyScroll(open);

  return (
    <AnimatePresence>
      {open && studentProfile && (
        <motion.div
          key="student-profile-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onClose}
        >
          <StudentProfileForm
            key={`${studentProfile.uid}-${open ? 'open' : 'closed'}`}
            studentProfile={studentProfile}
            initialPhoto={portal.idPhotoUrl || studentProfile.photoURL || null}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
