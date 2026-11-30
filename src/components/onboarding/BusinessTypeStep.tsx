import { BUSINESS_TYPE_OPTIONS } from '../../constants/onboarding';
import type { BusinessType } from '../../types/onboarding';
import { SelectionOptionCard } from './SelectionOptionCard';

interface BusinessTypeStepProps {
  selectedBusinessType: BusinessType | null;
  onSelectBusinessType: (businessType: BusinessType) => void;
}

export function BusinessTypeStep({
  selectedBusinessType,
  onSelectBusinessType,
}: BusinessTypeStepProps) {
  return (
    <section
      aria-labelledby="business-type-heading"
      className="w-full rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-6 sm:px-7 sm:py-8 shadow-[0_24px_64px_-16px_rgba(2,6,23,0.9)]"
    >
      <div className="mb-5 sm:mb-6">
        <h1
          id="business-type-heading"
          className="font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-white leading-tight text-balance"
        >
          Type of business
        </h1>
        <p className="mt-1.5 text-[15px] sm:text-base font-normal text-[#94A3B8]">
          Please select one
        </p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="business-type-heading"
        className="space-y-3"
      >
        {BUSINESS_TYPE_OPTIONS.map((option) => (
          <SelectionOptionCard
            key={option.id}
            value={option.id}
            label={option.label}
            isSelected={selectedBusinessType === option.id}
            onSelect={onSelectBusinessType}
          />
        ))}
      </div>
    </section>
  );
}
