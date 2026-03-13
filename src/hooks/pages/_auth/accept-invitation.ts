import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import type { GetClinicInvitationResponse } from '@/api/clinics/types';
import { ERROR_CODES } from '@/lib/errors/constants';
import { performFullLogout } from '@/lib/logout';
import { useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSession } from '@/hooks/common/use-session';
import { getApiError, handleApiError } from '@/utils/common/handle-api-error';

export type AcceptInvitationHook = ReturnType<typeof useAcceptInvitation>;

type InvitationStatus =
  | 'loading'
  | 'valid'
  | 'expired'
  | 'not-found'
  | 'recipient-mismatch'
  | 'error';

const RECIPIENT_MISMATCH_CODE =
  ERROR_CODES.YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION;

export function useAcceptInvitation() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useParams({ from: '/_auth/accept-invitation/$invitationId' });
  const session = useSession();

  const [invitation, setInvitation] =
    useState<GetClinicInvitationResponse | null>(null);
  const [status, setStatus] = useState<InvitationStatus>('loading');
  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const acceptMutation = api.clinics.hooks.useAcceptClinicInvitation();
  const rejectMutation = api.clinics.hooks.useRejectClinicInvitation();

  const invitationId = params.invitationId;
  const isAuthenticated = !!session.data?.user;
  const isLoading = status === 'loading';
  const isExpired = status === 'expired';
  const isNotFound = status === 'not-found';
  const isRecipientMismatch = status === 'recipient-mismatch';
  const isError = status === 'error';
  const isValid = status === 'valid';
  const currentUserEmail = session.data?.user?.email ?? '';
  const activeOrganizationId =
    (
      session.data?.session as
        | { activeOrganizationId?: string | null }
        | undefined
    )?.activeOrganizationId ?? null;

  const fetchInvitation = useCallback(
    async (skipLoadingState = false) => {
      if (!invitationId) {
        setInvitation(null);
        setStatus('not-found');

        return;
      }

      if (!skipLoadingState) {
        setInvitation(null);
        setStatus('loading');
      }

      try {
        const data = await api.clinics.functions.getClinicInvitation({
          id: invitationId
        });

        if (!data) {
          setStatus('not-found');

          return;
        }

        const expiresAt = new Date(data.expiresAt);
        const now = new Date();

        if (expiresAt < now) {
          setInvitation(data);
          setStatus('expired');

          return;
        }

        if (data.status !== 'pending') {
          setInvitation(data);
          setStatus('expired');

          return;
        }

        setInvitation(data);
        setStatus('valid');
      } catch (error) {
        const apiError = getApiError(error);

        if (apiError.isCode(RECIPIENT_MISMATCH_CODE)) {
          setInvitation(null);
          setStatus('recipient-mismatch');

          return;
        }

        if (
          apiError.isCode('INVITATION_NOT_FOUND') ||
          apiError.isNotFoundError()
        ) {
          setInvitation(null);
          setStatus('not-found');

          return;
        }

        if (apiError.isCode('INVITATION_EXPIRED') || apiError.isStatus(410)) {
          setInvitation(null);
          setStatus('expired');

          return;
        }

        setStatus('error');
        handleApiError(error);
      }
    },
    [invitationId]
  );

  useEffect(() => {
    let cancelled = false;

    const doFetch = async () => {
      if (cancelled) return;

      await fetchInvitation(true);
    };

    void doFetch();

    return () => {
      cancelled = true;
    };
  }, [fetchInvitation]);

  const handleAccept = useCallback(async () => {
    if (!invitationId || !isAuthenticated) {
      return;
    }

    setIsAccepting(true);
    try {
      await acceptMutation.mutateAsync({ invitationId });
      toast.success(t('toasts.invitationAccepted'));
      await queryClient.invalidateQueries({
        queryKey: api.auth.keys.getSession
      });

      router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      const apiError = getApiError(error);

      if (apiError.isCode(RECIPIENT_MISMATCH_CODE)) {
        setInvitation(null);
        setStatus('recipient-mismatch');

        return;
      }

      if (
        apiError.isCode('INVITATION_NOT_FOUND') ||
        apiError.isNotFoundError()
      ) {
        setInvitation(null);
        setStatus('not-found');

        return;
      }

      if (apiError.isCode('INVITATION_EXPIRED') || apiError.isStatus(410)) {
        setStatus('expired');

        return;
      }

      handleApiError(error);
    } finally {
      setIsAccepting(false);
    }
  }, [invitationId, isAuthenticated, acceptMutation, t, queryClient, router]);

  const handleReject = useCallback(async () => {
    if (!invitationId || !isAuthenticated) {
      return;
    }

    setIsRejecting(true);
    try {
      await rejectMutation.mutateAsync({ invitationId });
      toast.success(t('toast.success.invitationRejected'));
      router.navigate({ to: '/select-clinic', replace: true });
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsRejecting(false);
    }
  }, [invitationId, isAuthenticated, rejectMutation, t, router]);

  const handleSignIn = useCallback(() => {
    if (invitationId) {
      router.navigate({ to: '/sign-in', search: { invitationId } });

      return;
    }
    router.navigate({ to: '/sign-in' });
  }, [router, invitationId]);

  const handleSignUp = useCallback(() => {
    if (invitationId) {
      router.navigate({ to: '/sign-up', search: { invitationId } });

      return;
    }
    router.navigate({ to: '/sign-up' });
  }, [router, invitationId]);

  const handleContinueWithCurrentAccount = useCallback(() => {
    router.navigate({
      to: activeOrganizationId ? '/dashboard' : '/select-clinic',
      replace: true
    });
  }, [activeOrganizationId, router]);

  const handleSignOutToSwitchAccount = useCallback(async () => {
    if (!invitationId) {
      return;
    }

    sessionStorage.setItem('pendingInvitationId', invitationId);
    setIsSigningOut(true);
    await performFullLogout();
  }, [invitationId]);

  return {
    invitation,
    invitationId,
    status,
    isLoading,
    isExpired,
    isNotFound,
    isRecipientMismatch,
    isError,
    isValid,
    isAuthenticated,
    currentUserEmail,
    activeOrganizationId,
    isAccepting,
    isRejecting,
    isSigningOut,
    handleAccept,
    handleReject,
    handleSignIn,
    handleSignUp,
    handleContinueWithCurrentAccount,
    handleSignOutToSwitchAccount,
    refetch: fetchInvitation
  };
}
