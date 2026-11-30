import type {
  BusinessAgeRange,
  BusinessType,
  OnboardingOption,
  ProductCategory,
  ProductCountRange,
  ResellerCountRange,
} from '../types/onboarding';

export const TOTAL_ONBOARDING_STEPS = 5 as const;

export const BUSINESS_TYPE_OPTIONS: OnboardingOption<BusinessType>[] = [
  { id: 'Manufacturer', label: 'Manufacturer' },
  { id: 'Wholesaler', label: 'Wholesaler' },
  { id: 'Distributor', label: 'Distributor' },
  { id: 'Retailer', label: 'Retailer' },
  { id: 'Reseller', label: 'Reseller' },
];

export const PRODUCT_COUNT_OPTIONS: OnboardingOption<ProductCountRange>[] = [
  { id: 'Less than 50', label: 'Less than 50' },
  { id: '50 - 150', label: '50 - 150' },
  { id: '150 - 500', label: '150 - 500' },
  { id: '500+', label: '500+' },
];

export const BUSINESS_AGE_OPTIONS: OnboardingOption<BusinessAgeRange>[] = [
  { id: 'Less than 1 year', label: 'Less than 1 year' },
  { id: '2 years', label: '2 years' },
  { id: '3 years', label: '3 years' },
  { id: '4 years', label: '4 years' },
  { id: '5+ years', label: '5+ years' },
];

export const PRODUCT_CATEGORY_OPTIONS: OnboardingOption<ProductCategory>[] = [
  { id: 'Clothing', label: 'Clothing' },
  { id: 'Real Jewellery', label: 'Real Jewellery' },
  { id: 'Artificial Jewellery', label: 'Artificial Jewellery' },
  { id: 'Handicrafts', label: 'Handicrafts' },
  { id: 'Beauty Products', label: 'Beauty Products' },
  { id: 'Gifting', label: 'Gifting' },
  { id: 'Electronics', label: 'Electronics' },
  { id: 'Grocery', label: 'Grocery' },
  { id: 'Restaurant', label: 'Restaurant' },
  { id: 'Other', label: 'Other' },
];

export const RESELLER_COUNT_OPTIONS: OnboardingOption<ResellerCountRange>[] = [
  {
    id: "I don't sell through resellers/affiliates",
    label: "I don't sell through resellers/affiliates",
  },
  { id: '0 - 10 resellers', label: '0 - 10 resellers' },
  { id: '11 - 100 resellers', label: '11 - 100 resellers' },
  { id: '101 - 1000 resellers', label: '101 - 1000 resellers' },
  { id: '1001 - 10k resellers', label: '1001 - 10k resellers' },
];
