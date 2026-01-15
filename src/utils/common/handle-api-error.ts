import { getDefaultErrorKey, getEndpointErrorKey } from '@/config/api-errors';
import { i18n } from '@/integrations/i18n';
import { toast } from 'sonner';

interface ApiError {
  code?: string;
  message?: string;
}

interface HttpError extends Error {
  response?: {
    status: number;
    statusText: string;
    data: unknown;
  };
  status?: number;
  code?: string;
  endpoint?: string;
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
  SUBSCRIPTION_INACTIVE: 'errors.subscriptionInactive',
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION:
    'apiErrors.organization.invite.alreadyMember'
};

export interface HandleApiErrorOptions {
  endpoint?: string;
  fallbackMessage?: string;
  silent?: boolean;
}

function extractErrorInfo(error: unknown): {
  code?: string;
  message?: string;
  status?: number;
  endpoint?: string;
} {
  let errorCode: string | undefined;
  let errorMessage: string | undefined;
  let status: number | undefined;
  let endpoint: string | undefined;

  if (error && typeof error === 'object') {
    const httpError = error as HttpError & {
      response?: { data?: unknown; status?: number };
      error?: { code?: string; message?: string };
      message?: string;
    };

    status = httpError.status ?? httpError.response?.status;
    endpoint = httpError.endpoint;

    if (
      httpError.response?.data &&
      typeof httpError.response.data === 'object'
    ) {
      const data = httpError.response.data as ApiError;
      errorCode = data.code;
      errorMessage = data.message;
    }

    if (!errorCode && httpError.error) {
      errorCode = httpError.error.code;
      errorMessage = httpError.error.message;
    }

    if (!errorCode && httpError.code) {
      errorCode = httpError.code;
    }

    if (!errorMessage && httpError.message) {
      errorMessage = httpError.message;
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

  return { code: errorCode, message: errorMessage, status, endpoint };
}

function getTranslatedMessage(
  errorInfo: {
    code?: string;
    message?: string;
    status?: number;
    endpoint?: string;
  },
  options?: HandleApiErrorOptions
): string {
  const { code, message, status, endpoint: errorEndpoint } = errorInfo;
  const endpoint = options?.endpoint ?? errorEndpoint;

  if (endpoint && status) {
    const endpointErrorKey = getEndpointErrorKey(endpoint, status);
    if (endpointErrorKey) {
      const translated = i18n.t(endpointErrorKey);
      if (translated !== endpointErrorKey) {
        return translated;
      }
    }
  }

  if (code && ERROR_CODE_TO_TRANSLATION_KEY[code]) {
    const translationKey = ERROR_CODE_TO_TRANSLATION_KEY[code];
    return i18n.t(translationKey);
  }

  if (status) {
    const defaultKey = getDefaultErrorKey(status);
    if (defaultKey) {
      const translated = i18n.t(defaultKey);
      if (translated !== defaultKey) {
        return translated;
      }
    }
  }

  if (message) {
    return message;
  }

  return options?.fallbackMessage ?? i18n.t('errors.default');
}

export function handleApiError(
  error: unknown,
  optionsOrFallback?: HandleApiErrorOptions | string
): void {
  const options: HandleApiErrorOptions | undefined =
    typeof optionsOrFallback === 'string'
      ? { fallbackMessage: optionsOrFallback }
      : optionsOrFallback;

  const errorInfo = extractErrorInfo(error);
  const translatedMessage = getTranslatedMessage(errorInfo, options);

  if (!options?.silent) {
    toast.error(translatedMessage);
  }
}

export function getApiErrorMessage(
  error: unknown,
  options?: HandleApiErrorOptions
): string {
  const errorInfo = extractErrorInfo(error);
  return getTranslatedMessage(errorInfo, options);
}
