import { PRODUCT_COUNT_OPTIONS } from '../../constants/onboarding';
import type { ProductCountRange } from '../../types/onboarding';
import { SelectionOptionCard } from './SelectionOptionCard';

interface ProductCountStepProps {
  selectedProductCount: ProductCountRange | null;
  onSelectProductCount: (productCount: ProductCountRange) => void;
}

export function ProductCountStep({
  selectedProductCount,
  onSelectProductCount,
}: ProductCountStepProps) {
  return (
    <section
      aria-labelledby="product-count-heading"
      className="w-full rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-6 sm:px-7 sm:py-8 shadow-[0_24px_64px_-16px_rgba(2,6,23,0.9)]"
    >
      <div className="mb-5 sm:mb-6">
        <h1
          id="product-count-heading"
          className="font-display text-[24px] sm:text-[27px] font-bold tracking-tight text-white leading-snug text-balance"
        >
          How many designs/products do you sell?
        </h1>
        <p className="mt-1.5 text-[15px] sm:text-base font-normal text-[#94A3B8]">
          Please select one
        </p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="product-count-heading"
        className="space-y-3"
      >
        {PRODUCT_COUNT_OPTIONS.map((option) => (
          <SelectionOptionCard
            key={option.id}
            value={option.id}
            label={option.label}
            isSelected={selectedProductCount === option.id}
            onSelect={onSelectProductCount}
          />
        ))}
      </div>
    </section>
  );
}
