import { i18n } from '@/integrations/i18n';
import { toast } from 'sonner';

interface ApiError {
  code?: string;
  message?: string;
}

const ERROR_CODE_TO_TRANSLATION_KEY: Record<string, string> = {
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'errors.userAlreadyExists',
  INVALID_CREDENTIALS: 'errors.invalidCredentials',
  USER_NOT_FOUND: 'errors.userNotFound',
  INVALID_EMAIL: 'errors.invalidEmail',
  WEAK_PASSWORD: 'errors.weakPassword',
  EMAIL_NOT_VERIFIED: 'errors.emailNotVerified',
  ACCOUNT_SUSPENDED: 'errors.accountSuspended',
  ACCOUNT_DISABLED: 'errors.accountDisabled',
  TOO_MANY_ATTEMPTS: 'errors.tooManyAttempts',
  SESSION_EXPIRED: 'errors.sessionExpired',
  INVALID_TOKEN: 'errors.invalidToken',
  NETWORK_ERROR: 'errors.networkError',
  SERVER_ERROR: 'errors.serverError',
  UNAUTHORIZED: 'errors.unauthorized',
  FORBIDDEN: 'errors.forbidden',
  NOT_FOUND: 'errors.notFound',
  VALIDATION_ERROR: 'errors.validationError',
  SUBSCRIPTION_LIMIT_REACHED: 'errors.subscriptionLimitReached',
  NO_SUBSCRIPTION: 'errors.noSubscription',
  TRIAL_EXPIRED: 'errors.trialExpired',
  SUBSCRIPTION_INACTIVE: 'errors.subscriptionInactive'
};

export function handleApiError(error: unknown, fallbackMessage?: string): void {
  let errorCode: string | undefined;
  let errorMessage: string | undefined;

  if (error && typeof error === 'object') {
    const apiError = error as ApiError & {
      response?: { data?: unknown };
      error?: { code?: string; message?: string };
      message?: string;
    };

    if (apiError.response?.data && typeof apiError.response.data === 'object') {
      const data = apiError.response.data as ApiError;
      errorCode = data.code;
      errorMessage = data.message;
    }

    if (!errorCode && apiError.error) {
      errorCode = apiError.error.code;
      errorMessage = apiError.error.message;
    }

    if (!errorCode && apiError.code) {
      errorCode = apiError.code;
    }

    if (!errorMessage && apiError.message) {
      errorMessage = apiError.message;
    }

    if (!errorCode && errorMessage) {
      try {
        const parsedError = JSON.parse(errorMessage);
        if (parsedError.code) {
          errorCode = parsedError.code;
        }
        if (parsedError.message) {
          errorMessage = parsedError.message;
        }
      } catch {
        // Not a JSON string, keep the original message
      }
    }
  }

  let translatedMessage: string;

  if (errorCode && ERROR_CODE_TO_TRANSLATION_KEY[errorCode]) {
    const translationKey = ERROR_CODE_TO_TRANSLATION_KEY[
      errorCode
    ] as 'errors.default';
    translatedMessage = i18n.t(translationKey);
  } else if (errorMessage) {
    translatedMessage = errorMessage;
  } else {
    translatedMessage = fallbackMessage || i18n.t('errors.default');
  }

  toast.error(translatedMessage);
}
