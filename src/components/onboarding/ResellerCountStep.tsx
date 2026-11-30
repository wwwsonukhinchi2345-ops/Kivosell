import { RESELLER_COUNT_OPTIONS } from '../../constants/onboarding';
import type { ResellerCountRange } from '../../types/onboarding';
import { SelectionOptionCard } from './SelectionOptionCard';

interface ResellerCountStepProps {
  selectedResellerCount: ResellerCountRange | null;
  onSelectResellerCount: (resellerCount: ResellerCountRange) => void;
}

export function ResellerCountStep({
  selectedResellerCount,
  onSelectResellerCount,
}: ResellerCountStepProps) {
  return (
    <section
      aria-labelledby="reseller-count-heading"
      className="w-full rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-6 sm:px-7 sm:py-8 shadow-[0_24px_64px_-16px_rgba(2,6,23,0.9)]"
    >
      <div className="mb-5 sm:mb-6">
        <h1
          id="reseller-count-heading"
          className="font-display text-[24px] sm:text-[27px] font-bold tracking-tight text-white leading-snug text-balance"
        >
          How many resellers/affiliates do you have?
        </h1>
        <p className="mt-1.5 text-[15px] sm:text-base font-normal text-[#94A3B8]">
          Please select one
        </p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="reseller-count-heading"
        className="space-y-3"
      >
        {RESELLER_COUNT_OPTIONS.map((option) => (
          <SelectionOptionCard
            key={option.id}
            value={option.id}
            label={option.label}
            isSelected={selectedResellerCount === option.id}
            onSelect={onSelectResellerCount}
          />
        ))}
      </div>
    </section>
  );
}
