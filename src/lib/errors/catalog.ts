export const DEFAULT_ERROR_MESSAGE = 'errors.default';

const ERROR_CODE_I18N_OVERRIDES: Record<string, string> = {
  ALREADY_MEMBER: 'errors.codes.USER_IS_ALREADY_A_MEMBER',
  INVALID_VERIFICATION_CODE: 'errors.convex.INVALID_VERIFICATION_CODE',
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION:
    'errors.codes.USER_IS_ALREADY_A_MEMBER',
  USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION:
    'errors.codes.USER_IS_ALREADY_INVITED'
};

export const ERROR_CODE_TO_DEFAULT_FIELD: Record<string, string> = {
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: 'emailOrCode',
  ALREADY_MEMBER: 'emailOrCode',
  DUPLICATE_PHONE: 'phone',
  DUPLICATE_EMAIL: 'email',
  DUPLICATE_NAME: 'name',
  DUPLICATE_CODE: 'code',
  DUPLICATE_LICENSE: 'licenseNumber',
  USER_ALREADY_EXISTS: 'email',
  ACCOUNT_DISABLED: 'email',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'email',
  EMAIL_ALREADY_EXISTS: 'email',
  INVALID_EMAIL: 'email',
  WEAK_PASSWORD: 'password',
  INVALID_CREDENTIALS: 'email',
  BRANCH_NAME_DUPLICATE: 'name',
  BRANCH_CODE_DUPLICATE: 'code',
  ROLE_ALREADY_EXISTS: 'name',
  OTP_INVALID: 'otp',
  OTP_EXPIRED: 'otp',
  CONFIRM_EMAIL_MISMATCH: 'confirmEmail',
  CANNOT_INVITE_SELF: 'emailOrCode',
  USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: 'emailOrCode',
  INVALID_PASSWORD: 'password',
  INVALID_EMAIL_OR_PASSWORD: 'email',
  PASSWORD_TOO_SHORT: 'password',
  PASSWORD_TOO_LONG: 'password',
  USER_EMAIL_NOT_FOUND: 'email',
  INVITATION_CODE_NOT_FOUND: 'emailOrCode'
};

export function getErrorCodeI18nKey(
  code: string | undefined
): string | undefined {
  if (!code) {
    return undefined;
  }

  return ERROR_CODE_I18N_OVERRIDES[code] ?? `errors.codes.${code}`;
}
