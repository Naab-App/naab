const CONVEX_AUTH_INVALID_CODE_MESSAGE = 'Could not verify code';

export function isConvexAuthInvalidVerificationCode(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const message = (error as { message?: unknown }).message;

  return (
    typeof message === 'string' &&
    message.includes(CONVEX_AUTH_INVALID_CODE_MESSAGE)
  );
}
