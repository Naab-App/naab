import { useCallback, useEffect, useState } from 'react';

import { authKeys } from '@/api/auth';
import { clinics, clinicsKeys } from '@/api/clinics';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { handleApiError } from '@/utils/common/handle-api-error';

export type SelectClinicHook = ReturnType<typeof useSelectClinic>;

export function useSelectClinic() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  const getClinics = clinics.useGetClinics();
  const switchClinic = clinics.useSwitchClinic();
  const userInvitations = clinics.useListUserInvitations();
  const acceptInvitation = clinics.useAcceptClinicInvitation();
  const rejectInvitation = clinics.useRejectClinicInvitation();

  // Check for pending invitation from session storage (redirected from accept-invitation page)
  useEffect(() => {
    const pendingId = sessionStorage.getItem('pendingInvitationId');
    if (pendingId) {
      sessionStorage.removeItem('pendingInvitationId');
      router.navigate({ to: `/accept-invitation/${pendingId}` });
    }
  }, [router]);

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

  const handleContinue = async () => {
    if (!selectedClinicId) {
      return;
    }
    try {
      await switchClinic.mutateAsync({ organizationId: selectedClinicId });
      queryClient.removeQueries({ queryKey: clinicsKeys.active });
      queryClient.removeQueries({ queryKey: authKeys.getSession });
      // Keep loading state until navigation completes for better UX
      setIsNavigating(true);
      router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      handleApiError(error);
    }
  };

  const handleAcceptInvitation = useCallback(
    async (invitationId: string) => {
      setAcceptingId(invitationId);
      try {
        await acceptInvitation.mutateAsync({ invitationId });
        toast.success(t('toasts.invitationAccepted'));
        await getClinics.refetch();
        await userInvitations.refetch();
      } catch (error) {
        handleApiError(error);
      } finally {
        setAcceptingId(null);
      }
    },
    [acceptInvitation, t, getClinics, userInvitations]
  );

  const handleRejectInvitation = useCallback(
    async (invitationId: string) => {
      setRejectingId(invitationId);
      try {
        await rejectInvitation.mutateAsync({ invitationId });
        toast.success(t('toasts.invitationRejected'));
        await userInvitations.refetch();
      } catch (error) {
        handleApiError(error);
      } finally {
        setRejectingId(null);
      }
    },
    [rejectInvitation, t, userInvitations]
  );

  const clinicsList =
    getClinics.data?.map((clinic) => ({
      id: clinic.id,
      name: clinic.name,
      slug: clinic.slug
    })) ?? [];

  const pendingInvitations =
    userInvitations.data?.filter((inv) => inv.status === 'pending') ?? [];

  // Combined loading state: show loading during mutation OR during navigation
  const isSwitching = switchClinic.isPending || isNavigating;
  const canContinue = selectedClinicId !== null && !isSwitching;

  return {
    selectedClinicId,
    handleSelect,
    handleContinue,
    clinics: clinicsList,
    isLoading: getClinics.isLoading,
    isSwitching,
    canContinue,
    pendingInvitations,
    isLoadingInvitations: userInvitations.isLoading,
    handleAcceptInvitation,
    handleRejectInvitation,
    acceptingId,
    rejectingId
  };
}
