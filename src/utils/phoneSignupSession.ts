export function isValidPhoneSignupSession(
  sessionPhone: string | null | undefined,
  expectedPhone: string
): boolean {
  return (
    typeof sessionPhone === 'string' &&
    sessionPhone.length > 0 &&
    sessionPhone === expectedPhone
  );
}
