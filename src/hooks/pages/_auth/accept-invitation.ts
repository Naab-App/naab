import { useCallback, useEffect, useState } from 'react';

import { authKeys } from '@/api/auth';
import { clinics, getClinicInvitationFn } from '@/api/clinics';
import type { GetClinicInvitationResponse } from '@/api/clinics/types';
import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { handleApiError } from '@/utils/common/handle-api-error';

export type AcceptInvitationHook = ReturnType<typeof useAcceptInvitation>;

type InvitationStatus = 'loading' | 'valid' | 'expired' | 'not-found' | 'error';

export function useAcceptInvitation() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useParams({ from: '/_auth/accept-invitation/$invitationId' });
  const session = authClient.useSession();

  const [invitation, setInvitation] =
    useState<GetClinicInvitationResponse | null>(null);
  const [status, setStatus] = useState<InvitationStatus>('loading');
  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  const acceptMutation = clinics.useAcceptClinicInvitation();
  const rejectMutation = clinics.useRejectClinicInvitation();

  const invitationId = params.invitationId;
  const isAuthenticated = !!session.data?.user;
  const isLoading = status === 'loading';
  const isExpired = status === 'expired';
  const isNotFound = status === 'not-found';
  const isError = status === 'error';
  const isValid = status === 'valid';

  const fetchInvitation = useCallback(async (skipLoadingState = false) => {
    if (!invitationId) {
      setStatus('not-found');
      return;
    }

    if (!skipLoadingState) {
      setStatus('loading');
    }
    
    try {
      const data = await getClinicInvitationFn({ id: invitationId });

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
      setStatus('error');
      handleApiError(error, {
        endpoint: '/api/auth/organization/get-invitation'
      });
    }
  }, [invitationId]);

  // Effect to fetch invitation on mount and when invitationId changes
  // Uses a schedule pattern to avoid synchronous setState in effect
  useEffect(() => {
    let cancelled = false;
    
    const doFetch = async () => {
      if (cancelled) return;
      // Skip loading state on initial mount since status starts as 'loading'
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
      await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
      // Keep loading state until navigation completes for better UX
      router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/organization/accept-invitation'
      });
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
      handleApiError(error, {
        endpoint: '/api/auth/organization/reject-invitation'
      });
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

  return {
    invitation,
    invitationId,
    status,
    isLoading,
    isExpired,
    isNotFound,
    isError,
    isValid,
    isAuthenticated,
    isAccepting,
    isRejecting,
    handleAccept,
    handleReject,
    handleSignIn,
    handleSignUp,
    refetch: fetchInvitation
  };
}
