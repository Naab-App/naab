import { useEffect } from 'react';
import { useRouter } from '@tanstack/react-router';
import { toast } from 'sonner';
import { getOAuthErrorMessage } from '@/utils/common/handle-api-error';

interface UseAuthOAuthErrorProps {
  error?: string;
  errorDescription?: string;
  resetTo: '/sign-in' | '/sign-up';
}

export function useAuthOAuthError(props: UseAuthOAuthErrorProps) {
  const router = useRouter();

  useEffect(() => {
    if (!props.error) {
      return;
    }

    const errorMessage = getOAuthErrorMessage(
      props.error,
      props.errorDescription
    );
    toast.error(errorMessage);

    void router.navigate({
      to: props.resetTo,
      search: {},
      replace: true
    });
  }, [props.error, props.errorDescription, props.resetTo, router]);
}
