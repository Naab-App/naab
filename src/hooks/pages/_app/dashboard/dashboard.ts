import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { setLoggingOutGlobal } from '@/api/openapi-instance';
import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { toast } from 'sonner';

import { useAuthStore } from '@/stores/auth';

export type DashboardHook = ReturnType<typeof useDashboard>;

export function useDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setLoggingOutGlobal(true);
    setLoggingOut(true);
    try {
      await authClient.signOut();
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : t('errors.signOutFailed');
      toast.error(errorMessage);
    }
    queryClient.cancelQueries();
    queryClient.clear();
    router.navigate({ to: '/sign-in', replace: true });
    setIsSigningOut(false);
  };

  return {
    handleSignOut,
    isSigningOut
  };
}
