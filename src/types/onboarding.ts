export type BusinessType =
  | 'Manufacturer'
  | 'Wholesaler'
  | 'Distributor'
  | 'Retailer'
  | 'Reseller';

export type ProductCountRange =
  | 'Less than 50'
  | '50 - 150'
  | '150 - 500'
  | '500+';

export type BusinessAgeRange =
  | 'Less than 1 year'
  | '2 years'
  | '3 years'
  | '4 years'
  | '5+ years';

export type ProductCategory =
  | 'Clothing'
  | 'Real Jewellery'
  | 'Artificial Jewellery'
  | 'Handicrafts'
  | 'Beauty Products'
  | 'Gifting'
  | 'Electronics'
  | 'Grocery'
  | 'Restaurant'
  | 'Other';

export type ResellerCountRange =
  | "I don't sell through resellers/affiliates"
  | '0 - 10 resellers'
  | '11 - 100 resellers'
  | '101 - 1000 resellers'
  | '1001 - 10k resellers';

export type OnboardingStepNumber = 1 | 2 | 3 | 4 | 5;

export interface OnboardingOption<T extends string> {
  id: T;
  label: string;
}

/**
 * Shared onboarding state container holding all 5 steps' answers
 * in React state, preserved across forward/backward navigation
 * and ready for future persistence.
 */
export interface OnboardingFormData {
  businessType: BusinessType | null;
  productCount: ProductCountRange | null;
  businessAge: BusinessAgeRange | null;
  productCategory: ProductCategory | null;
  otherProductCategory: string;
  resellerCount: ResellerCountRange | null;
}
