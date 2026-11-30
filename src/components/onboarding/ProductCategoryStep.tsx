import { Tag } from 'lucide-react';
import { PRODUCT_CATEGORY_OPTIONS } from '../../constants/onboarding';
import type { ProductCategory } from '../../types/onboarding';
import { RoundedInput } from '../ui/RoundedInput';
import { SelectionOptionCard } from './SelectionOptionCard';

interface ProductCategoryStepProps {
  selectedCategory: ProductCategory | null;
  otherCategory: string;
  onSelectCategory: (category: ProductCategory) => void;
  onChangeOtherCategory: (value: string) => void;
}

export function ProductCategoryStep({
  selectedCategory,
  otherCategory,
  onSelectCategory,
  onChangeOtherCategory,
}: ProductCategoryStepProps) {
  return (
    <section
      aria-labelledby="product-category-heading"
      className="w-full rounded-[22px] sm:rounded-3xl border border-[#1B2E52] bg-[#091224]/95 px-5 py-6 sm:px-7 sm:py-8 shadow-[0_24px_64px_-16px_rgba(2,6,23,0.9)]"
    >
      <div className="mb-4 sm:mb-5">
        <h1
          id="product-category-heading"
          className="font-display text-[24px] sm:text-[27px] font-bold tracking-tight text-white leading-snug text-balance"
        >
          What products do you sell?
        </h1>
        <p className="mt-1.5 text-[15px] sm:text-base font-normal text-[#94A3B8]">
          Please select one
        </p>
      </div>

      {/* Vertically scrollable options container inside card */}
      <div
        role="radiogroup"
        aria-labelledby="product-category-heading"
        className="max-h-[340px] sm:max-h-[380px] space-y-2.5 overflow-y-auto pr-1 [scrollbar-color:#1E355E_transparent] [scrollbar-width:thin]"
      >
        {PRODUCT_CATEGORY_OPTIONS.map((option) => (
          <SelectionOptionCard
            key={option.id}
            value={option.id}
            label={option.label}
            isSelected={selectedCategory === option.id}
            onSelect={onSelectCategory}
          />
        ))}
      </div>

      {selectedCategory === 'Other' && (
        <div className="mt-4 border-t border-[#1A2D50] pt-4">
          <RoundedInput
            id="other-product-category"
            label="Specify Product Category"
            placeholder="Enter your product category"
            value={otherCategory}
            onChange={(e) => onChangeOtherCategory(e.target.value)}
            leftIcon={<Tag className="h-[18px] w-[18px]" />}
            autoFocus
          />
        </div>
      )}
    </section>
  );
}
