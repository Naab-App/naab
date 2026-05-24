import { useCallback, useRef, useState } from 'react';
import {
  removeAdminImpersonationReturnSession,
  saveAdminImpersonationReturnSession
} from '@/lib/convex/admin-impersonation-session';
import {
  clearConvexAuthSession,
  clearPersistedQueryCache,
  waitForConvexAuthSessionUser
} from '@/lib/convex/auth-session';
import { refreshConvexClientAuthFromStoredTokens } from '@/lib/convex/client';
import { adminUsers as adminUsersHooks } from '@/lib/convex/data/admin-users';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { getErrorMessage } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { AdminUser } from '@/@types/pages/_admin/admin-user';

function resolveImpersonationClinicId(user: AdminUser): string | null {
  return user.defaultClinicId ?? user.currentClinicId;
}

export type AdminUserImpersonationHook = ReturnType<
  typeof useAdminUserImpersonation
>;

export function useAdminUserImpersonation() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [impersonatingUserId, setImpersonatingUserId] = useState<string | null>(
    null
  );
  const isProcessingRef = useRef(false);
  const authActions = authHooks.useAuthActions();
  const createImpersonationTicket =
    adminUsersHooks.useCreateAdminUserImpersonationTicket();

  const startImpersonation = useCallback(
    async (user: AdminUser) => {
      if (isProcessingRef.current) {
        return;
      }

      const clinicId = resolveImpersonationClinicId(user);
      if (!clinicId) {
        toast.info(t('adminUsers.impersonateDialog.noClinics'));

        return;
      }

      isProcessingRef.current = true;
      setImpersonatingUserId(user.id);
      const toastId = toast.defaultLayer.loading(
        t('adminUsers.impersonateDialog.confirm'),
        { duration: Number.POSITIVE_INFINITY }
      );

      try {
        if (!saveAdminImpersonationReturnSession()) {
          throw new Error(
            t('adminUsers.impersonateDialog.sessionPreserveError')
          );
        }

        const ticket = await createImpersonationTicket.mutateAsync({
          targetUserId: user.id,
          clinicId
        });
        const result = await authActions.signIn('admin-impersonation', {
          ticket: ticket.ticket
        });
        if (!result.signingIn) {
          throw new Error(t('adminUsers.impersonateDialog.startError'));
        }

        clearConvexAuthSession();
        refreshConvexClientAuthFromStoredTokens();
        await clearPersistedQueryCache();

        const impersonatedSession = await waitForConvexAuthSessionUser(user.id);
        if (impersonatedSession.user?.id !== user.id) {
          throw new Error(t('adminUsers.impersonateDialog.startError'));
        }
        toast.defaultLayer.success(t('adminUsers.impersonateDialog.saved'), {
          id: toastId,
          duration: 4000
        });
        await navigate({ to: '/dashboard', replace: true });
      } catch (error) {
        removeAdminImpersonationReturnSession();
        toast.defaultLayer.error(getErrorMessage(error), {
          id: toastId,
          duration: 5000
        });
      } finally {
        isProcessingRef.current = false;
        setImpersonatingUserId(null);
      }
    },
    [authActions, createImpersonationTicket, navigate, t]
  );

  return {
    impersonatingUserId,
    startImpersonation
  };
}
