import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { ApiError } from './api-error';
import type { ErrorDisplayMode, HandleErrorOptions } from './types';

interface UseApiErrorReturn {
  handleError: (
    error: unknown,
    options?: HandleErrorOptions
  ) => string | Record<string, string> | undefined;
  getErrorMessage: (error: unknown, options?: HandleErrorOptions) => string;
  createApiError: (error: unknown) => ApiError;
}

export function useApiError(): UseApiErrorReturn {
  const { t } = useTranslation();

  const createApiError = useCallback((error: unknown): ApiError => {
    return ApiError.from(error);
  }, []);

  const getErrorMessage = useCallback(
    (error: unknown, options?: HandleErrorOptions): string => {
      const apiError = ApiError.from(error);
      return apiError.getMessage(t) || options?.fallbackMessage || t('errors.default');
    },
    [t]
  );

  const handleError = useCallback(
    (
      error: unknown,
      options?: HandleErrorOptions
    ): string | Record<string, string> | undefined => {
      const apiError = ApiError.from(error);
      const message = apiError.getMessage(t) || options?.fallbackMessage || t('errors.default');
      const mode: ErrorDisplayMode = options?.mode ?? 'toast';

      switch (mode) {
        case 'toast':
          toast.error(message);
          return undefined;
        case 'form':
          if (apiError.hasFieldErrors()) {
            return apiError.getFieldErrors(options?.fieldMap);
          }
          toast.error(message);
          return undefined;
        case 'inline':
          return message;
        case 'silent':
          if (import.meta.env.DEV) {
            console.error('[ApiError]', {
              code: apiError.getCode(),
              status: apiError.getStatus(),
              message,
              details: apiError.getDetails()
            });
          }
          return undefined;
        default:
          toast.error(message);
          return undefined;
      }
    },
    [t]
  );

  return {
    handleError,
    getErrorMessage,
    createApiError
  };
}

export function handleApiErrorWithToast(error: unknown, fallbackMessage?: string): void {
  const apiError = ApiError.from(error);
  const message = apiError.message || fallbackMessage || 'An error occurred';
  toast.error(message);
}
