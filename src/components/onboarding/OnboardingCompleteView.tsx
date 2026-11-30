import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import type { OnboardingFormData } from '../../types/onboarding';
import { KivoSellLogo } from '../brand/KivoSellLogo';
import { PrimaryButton } from '../ui/PrimaryButton';

interface OnboardingCompleteViewProps {
  onboardingData: OnboardingFormData;
  onEditAnswers: () => void;
  onContinue?: () => void;
}

export function OnboardingCompleteView({
  onboardingData,
  onEditAnswers,
  onContinue,
}: OnboardingCompleteViewProps) {
  const [continued, setContinued] = useState(false);

  const resolvedProductCategory =
    onboardingData.productCategory === 'Other'
      ? onboardingData.otherProductCategory.trim() || 'Other'
      : onboardingData.productCategory;

  const summaryRows = [
    { label: 'Business Type', value: onboardingData.businessType },
    { label: 'Catalog Size', value: onboardingData.productCount },
    { label: 'Experience', value: onboardingData.businessAge },
    { label: 'Product Category', value: resolvedProductCategory },
    { label: 'Resellers / Affiliates', value: onboardingData.resellerCount },
  ];

  const handleContinue = () => {
    if (onContinue) {
      onContinue();
      return;
    }
    setContinued(true);
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* KivoSell ambient blue-cyan glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/18 via-[#00C6E8]/10 to-transparent blur-3xl" />
        <div className="absolute -bottom-48 left-1/2 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-[#00C6E8]/8 blur-3xl" />
      </div>

      <main className="pb-safe pt-safe relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-[460px] rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-7 sm:px-7 sm:py-8 shadow-[0_24px_64px_-16px_rgba(2,6,23,0.9)]">
          <div className="mb-6 flex flex-col items-center text-center">
            <KivoSellLogo size="md" showWordmark={false} />

            <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-r from-[#1261FF]/20 to-[#00C6E8]/20 border border-[#00C6E8]/35 text-[#00C6E8]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>

            <h1 className="mt-4 font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white text-balance">
              Business Profile Setup Completed!
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] text-[#94A3B8]">
              Your KivoSell digital catalogue profile is ready.
            </p>
          </div>

          {/* Collected Onboarding Answers Summary */}
          <div className="mb-6 divide-y divide-[#172848] rounded-2xl border border-[#1B2E52] bg-[#0D1729] px-4 py-1">
            {summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <span className="text-[#94A3B8] shrink-0">{row.label}</span>
                <span className="font-medium text-white text-right truncate">
                  {row.value ?? '—'}
                </span>
              </div>
            ))}
          </div>

          {continued ? (
            <div
              role="status"
              className="mb-4 rounded-2xl border border-[#00C6E8]/35 bg-[#0D1729] px-4 py-3 text-center text-sm font-medium text-[#00C6E8]"
            >
              Profile saved in session state. Ready for your KivoSell workspace.
            </div>
          ) : null}

          <div className="space-y-3">
            <PrimaryButton onClick={handleContinue}>
              <span>Continue</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </PrimaryButton>

            <button
              type="button"
              onClick={onEditAnswers}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Edit Answers</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
