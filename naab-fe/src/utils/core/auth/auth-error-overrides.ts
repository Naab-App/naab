import { ERROR_CODES } from '@naab/shared/errors';

export const INVALID_VERIFICATION_CODE_MODE_OVERRIDES = {
  [ERROR_CODES.INVALID_VERIFICATION_CODE]: 'toast' as const
};
