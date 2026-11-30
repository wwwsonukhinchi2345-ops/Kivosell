import type { CountryCodeOption } from '../types/auth';

export const DEFAULT_DIAL_CODE = '+91';

export const COUNTRY_CODES: CountryCodeOption[] = [
  {
    code: 'IN',
    dialCode: '+91',
    name: 'India',
    minDigits: 10,
    maxDigits: 10,
  },
  {
    code: 'US',
    dialCode: '+1',
    name: 'United States',
    minDigits: 10,
    maxDigits: 10,
  },
  {
    code: 'AE',
    dialCode: '+971',
    name: 'United Arab Emirates',
    minDigits: 9,
    maxDigits: 9,
  },
  {
    code: 'GB',
    dialCode: '+44',
    name: 'United Kingdom',
    minDigits: 10,
    maxDigits: 10,
  },
  {
    code: 'SG',
    dialCode: '+65',
    name: 'Singapore',
    minDigits: 8,
    maxDigits: 8,
  },
  {
    code: 'AU',
    dialCode: '+61',
    name: 'Australia',
    minDigits: 9,
    maxDigits: 9,
  },
];
