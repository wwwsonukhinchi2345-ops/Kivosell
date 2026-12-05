export function hasMatchingPhoneAuthSession(
  provider: 'whatsapp' | 'truecaller',
  sessionPhone: string | null | undefined,
  expectedPhone: string
): boolean {
  return (
    provider === 'whatsapp' &&
    typeof sessionPhone === 'string' &&
    sessionPhone.length > 0 &&
    sessionPhone === expectedPhone
  );
}
