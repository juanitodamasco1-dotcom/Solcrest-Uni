'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { InstitutionalLoader } from '@/components/InstitutionalLoader';
import { usePortal } from '@/components/PortalProvider';
import { PortalShell } from '@/components/PortalShell';
import { Step1Clearance } from '@/components/steps/Step1Clearance';
import { Step2Advising } from '@/components/steps/Step2Advising';
import { Step3Assessment } from '@/components/steps/Step3Assessment';
import { Step4Payment } from '@/components/steps/Step4Payment';
import { Step5Cor } from '@/components/steps/Step5Cor';
import { Step6IdAndIt } from '@/components/steps/Step6IdAndIt';
import { Step7Checklist } from '@/components/steps/Step7Checklist';

const STEP_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const STEP_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 18,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -14,
  }),
};

function PortalWorkspaceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, portal, setStudentType, goToStep, showToast } = usePortal();
  const [lastStep, setLastStep] = useState(portal.currentStep);
  const [direction, setDirection] = useState<1 | -1>(1);

  if (portal.currentStep !== lastStep) {
    setDirection(portal.currentStep > lastStep ? 1 : -1);
    setLastStep(portal.currentStep);
  }

  useEffect(() => {
    const modeParam = searchParams.get('mode');
    if (modeParam === 'freshman' || modeParam === 'continuing') {
      setStudentType(modeParam);
    }
    const stepParam = searchParams.get('step');
    if (stepParam) {
      const parsed = Number(stepParam);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 7) {
        goToStep(parsed);
      }
    }
  }, [searchParams, setStudentType, goToStep]);

  const currentStepKey = `${portal.studentType}-${portal.currentStep}`;

  const handleNext = () => {
    if (portal.currentStep === 7) {
      showToast('Enrollment complete. Returning to Solcrest Public State University Portal.');
      router.push('/');
      return;
    }
    goToStep(portal.currentStep + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    if (portal.currentStep > 1) {
      goToStep(portal.currentStep - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!hydrated) {
    return (
      <InstitutionalLoader
        title="SPSU Online Enrollment Portal"
        subtitle="Loading your 7-step public university registration workspace..."
      />
    );
  }

  return (
    <PortalShell onNext={handleNext} onPrev={handlePrev}>
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={currentStepKey}
          custom={direction}
          variants={STEP_VARIANTS}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.2, ease: STEP_EASE }}
        >
          {portal.currentStep === 1 && <Step1Clearance />}
          {portal.currentStep === 2 && <Step2Advising />}
          {portal.currentStep === 3 && <Step3Assessment />}
          {portal.currentStep === 4 && <Step4Payment />}
          {portal.currentStep === 5 && <Step5Cor />}
          {portal.currentStep === 6 && <Step6IdAndIt />}
          {portal.currentStep === 7 && <Step7Checklist />}
        </motion.div>
      </AnimatePresence>
    </PortalShell>
  );
}

export default function PortalPage() {
  return (
    <Suspense
      fallback={
        <InstitutionalLoader
          title="SPSU Online Enrollment Portal"
          subtitle="Loading your 7-step public university registration workspace..."
        />
      }
    >
      <PortalWorkspaceInner />
    </Suspense>
  );
}
