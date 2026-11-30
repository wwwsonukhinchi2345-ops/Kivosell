import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { OnboardingStepNumber } from '../../types/onboarding';

interface OnboardingHeaderProps {
  currentStep: OnboardingStepNumber;
  totalSteps: number;
  canProceed: boolean;
  onBack: () => void;
  onNext: () => void;
}

export function OnboardingHeader({
  currentStep,
  totalSteps,
  canProceed,
  onBack,
  onNext,
}: OnboardingHeaderProps) {
  const isFinalStep = currentStep === totalSteps;
  const actionLabel = isFinalStep ? 'FINISH' : 'NEXT';

  return (
    <header className="pt-safe w-full">
      <div className="mx-auto flex h-16 w-full max-w-[460px] items-center justify-between px-4 sm:px-0">
        {/* Left: Back Arrow */}
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="inline-flex h-11 w-11 -ml-2 items-center justify-center rounded-xl text-white transition-colors duration-150 hover:bg-white/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
        >
          <ArrowLeft className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
        </button>

        {/* Center: Step Progress Indicator */}
        <span
          aria-live="polite"
          className="font-sans text-base sm:text-[17px] font-medium tabular-nums tracking-[0.01em] text-white select-none"
        >
          {currentStep} of {totalSteps}
        </span>

        {/* Right: NEXT / FINISH button with Right Arrow */}
        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className={`inline-flex h-11 -mr-2 items-center gap-2 rounded-xl px-3 font-display text-sm sm:text-[15px] font-bold tracking-[0.06em] uppercase transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] ${
            canProceed
              ? 'text-[#00C6E8] hover:bg-white/10 hover:text-white active:scale-[0.97]'
              : 'cursor-not-allowed text-[#94A3B8] opacity-40'
          }`}
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
