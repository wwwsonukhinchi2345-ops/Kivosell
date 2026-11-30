import { BusinessAgeStep } from '../components/onboarding/BusinessAgeStep';
import { BusinessTypeStep } from '../components/onboarding/BusinessTypeStep';
import { OnboardingHeader } from '../components/onboarding/OnboardingHeader';
import { ProductCategoryStep } from '../components/onboarding/ProductCategoryStep';
import { ProductCountStep } from '../components/onboarding/ProductCountStep';
import { ResellerCountStep } from '../components/onboarding/ResellerCountStep';
import { TOTAL_ONBOARDING_STEPS } from '../constants/onboarding';
import type {
  BusinessAgeRange,
  BusinessType,
  OnboardingFormData,
  OnboardingStepNumber,
  ProductCategory,
  ProductCountRange,
  ResellerCountRange,
} from '../types/onboarding';

interface OnboardingPageProps {
  currentStep: OnboardingStepNumber;
  onboardingData: OnboardingFormData;
  onStepChange: (step: OnboardingStepNumber) => void;
  onUpdateOnboardingData: (nextData: OnboardingFormData) => void;
  onComplete: () => void;
  onBackToSignup: () => void;
}

export function OnboardingPage({
  currentStep,
  onboardingData,
  onStepChange,
  onUpdateOnboardingData,
  onComplete,
  onBackToSignup,
}: OnboardingPageProps) {
  const handleSelectBusinessType = (businessType: BusinessType) => {
    onUpdateOnboardingData({
      ...onboardingData,
      businessType,
    });
  };

  const handleSelectProductCount = (productCount: ProductCountRange) => {
    onUpdateOnboardingData({
      ...onboardingData,
      productCount,
    });
  };

  const handleSelectBusinessAge = (businessAge: BusinessAgeRange) => {
    onUpdateOnboardingData({
      ...onboardingData,
      businessAge,
    });
  };

  const handleSelectProductCategory = (productCategory: ProductCategory) => {
    onUpdateOnboardingData({
      ...onboardingData,
      productCategory,
      otherProductCategory:
        productCategory === 'Other' ? onboardingData.otherProductCategory : '',
    });
  };

  const handleChangeOtherCategory = (otherProductCategory: string) => {
    onUpdateOnboardingData({
      ...onboardingData,
      otherProductCategory,
    });
  };

  const handleSelectResellerCount = (resellerCount: ResellerCountRange) => {
    onUpdateOnboardingData({
      ...onboardingData,
      resellerCount,
    });
  };

  const isStepValid = (): boolean => {
    switch (currentStep) {
      case 1:
        return onboardingData.businessType !== null;
      case 2:
        return onboardingData.productCount !== null;
      case 3:
        return onboardingData.businessAge !== null;
      case 4:
        if (onboardingData.productCategory === null) return false;
        if (onboardingData.productCategory === 'Other') {
          return onboardingData.otherProductCategory.trim().length > 0;
        }
        return true;
      case 5:
        return onboardingData.resellerCount !== null;
      default:
        return false;
    }
  };

  const canProceed = isStepValid();

  const handleNext = () => {
    if (!canProceed) return;

    if (currentStep === 1) {
      onStepChange(2);
    } else if (currentStep === 2) {
      onStepChange(3);
    } else if (currentStep === 3) {
      onStepChange(4);
    } else if (currentStep === 4) {
      onStepChange(5);
    } else if (currentStep === 5) {
      onComplete();
    }
  };

  const handleBack = () => {
    if (currentStep === 5) {
      onStepChange(4);
    } else if (currentStep === 4) {
      onStepChange(3);
    } else if (currentStep === 3) {
      onStepChange(2);
    } else if (currentStep === 2) {
      onStepChange(1);
    } else if (currentStep === 1) {
      onBackToSignup();
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* KivoSell dark navy & blue-cyan ambient depth */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/16 via-[#00C6E8]/8 to-transparent blur-3xl" />
        <div className="absolute -bottom-48 left-1/2 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-[#00C6E8]/8 blur-3xl" />
      </div>

      {/* Top Navigation: Back Arrow | N of 5 | NEXT / FINISH -> */}
      <div className="relative z-10 pt-2 sm:pt-4">
        <OnboardingHeader
          currentStep={currentStep}
          totalSteps={TOTAL_ONBOARDING_STEPS}
          canProceed={canProceed}
          onBack={handleBack}
          onNext={handleNext}
        />
      </div>

      {/* Centered Onboarding Card */}
      <main className="pb-safe relative z-10 flex flex-1 flex-col items-center justify-start px-4 pt-2 pb-6 sm:px-6 sm:pt-4 sm:pb-8">
        <div className="w-full max-w-[460px]">
          {currentStep === 1 && (
            <BusinessTypeStep
              selectedBusinessType={onboardingData.businessType}
              onSelectBusinessType={handleSelectBusinessType}
            />
          )}

          {currentStep === 2 && (
            <ProductCountStep
              selectedProductCount={onboardingData.productCount}
              onSelectProductCount={handleSelectProductCount}
            />
          )}

          {currentStep === 3 && (
            <BusinessAgeStep
              selectedBusinessAge={onboardingData.businessAge}
              onSelectBusinessAge={handleSelectBusinessAge}
            />
          )}

          {currentStep === 4 && (
            <ProductCategoryStep
              selectedCategory={onboardingData.productCategory}
              otherCategory={onboardingData.otherProductCategory}
              onSelectCategory={handleSelectProductCategory}
              onChangeOtherCategory={handleChangeOtherCategory}
            />
          )}

          {currentStep === 5 && (
            <ResellerCountStep
              selectedResellerCount={onboardingData.resellerCount}
              onSelectResellerCount={handleSelectResellerCount}
            />
          )}

          {/* Quiet KivoSell brand anchor */}
          <p className="mt-5 text-center text-xs font-medium tracking-[0.02em] text-[#94A3B8]">
            Kivo<span className="text-[#00C6E8]">Sell</span>
            <span className="mx-2 text-slate-600" aria-hidden="true">
              ·
            </span>
            Smart Digital Catalogue
          </p>
        </div>
      </main>
    </div>
  );
}
