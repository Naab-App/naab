import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface GoogleLoginErrorHandlerOptions {
  setIsGoogleLoading: (isGoogleLoading: boolean) => void;
}

export function useGoogleLoginErrorHandler(
  options: GoogleLoginErrorHandlerOptions
) {
  const { t } = useTranslation();
  const setIsGoogleLoading = options.setIsGoogleLoading;

  return useCallback(() => {
    setIsGoogleLoading(false);
    toast.error(t('errors.oauth.default'));
  }, [setIsGoogleLoading, t]);
}
