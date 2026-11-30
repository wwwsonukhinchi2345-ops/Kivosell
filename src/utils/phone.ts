import { COUNTRY_CODES, DEFAULT_DIAL_CODE } from '../constants/countryCodes';
import type {
  AuthSubmissionPayload,
  CountryCodeOption,
  SignupFormValues,
  SignupValidationErrors,
} from '../types/auth';

export function getCountryByDialCode(dialCode: string): CountryCodeOption {
  return (
    COUNTRY_CODES.find((country) => country.dialCode === dialCode) ??
    COUNTRY_CODES.find((country) => country.dialCode === DEFAULT_DIAL_CODE) ??
    COUNTRY_CODES[0]
  );
}

export function sanitizeDigits(rawValue: string): string {
  return rawValue.replace(/\D/g, '');
}

export function formatNationalNumberPreview(digits: string, dialCode: string): string {
  const clean = sanitizeDigits(digits);
  if (dialCode === '+91' && clean.length === 10) {
    return `${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return clean;
}

export function validatePhoneNumber(
  dialCode: string,
  phoneNumber: string
): string | undefined {
  const cleanDigits = sanitizeDigits(phoneNumber);
  const country = getCountryByDialCode(dialCode);

  if (!cleanDigits) {
    return 'Enter your mobile number';
  }

  if (cleanDigits.length < country.minDigits || cleanDigits.length > country.maxDigits) {
    return country.minDigits === country.maxDigits
      ? `Enter a valid ${country.minDigits}-digit mobile number for ${country.name}`
      : `Enter a valid ${country.minDigits}–${country.maxDigits} digit mobile number`;
  }

  return undefined;
}

export function validateSignupForm(values: SignupFormValues): SignupValidationErrors {
  const errors: SignupValidationErrors = {};
  const trimmedCompany = values.companyName.trim();

  if (!trimmedCompany) {
    errors.companyName = 'Enter your brand or company name';
  } else if (trimmedCompany.length < 2) {
    errors.companyName = 'Brand or company name must be at least 2 characters';
  }

  const phoneError = validatePhoneNumber(values.dialCode, values.phoneNumber);
  if (phoneError) {
    errors.phoneNumber = phoneError;
  }

  return errors;
}

export function buildPhoneAuthPayload(
  dialCode: string,
  phoneNumber: string,
  companyName = ''
): AuthSubmissionPayload {
  const nationalNumber = sanitizeDigits(phoneNumber);
  return {
    companyName: companyName.trim(),
    dialCode,
    nationalNumber,
    e164Phone: `${dialCode}${nationalNumber}`,
  };
}

export function buildAuthSubmissionPayload(values: SignupFormValues): AuthSubmissionPayload {
  return buildPhoneAuthPayload(
    values.dialCode,
    values.phoneNumber,
    values.companyName
  );
}
