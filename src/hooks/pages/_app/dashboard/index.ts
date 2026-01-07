import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { toast } from 'sonner';

export type DashboardHook = ReturnType<typeof useDashboard>;

export function useDashboard() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      queryClient.clear();
      router.navigate({ to: '/sign-in', replace: true });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : t('errors.signOutFailed');
      toast.error(errorMessage);
    } finally {
      setIsSigningOut(false);
    }
  };

  return {
    handleSignOut,
    isSigningOut
  };
}

export * from './today-appointments-section';
