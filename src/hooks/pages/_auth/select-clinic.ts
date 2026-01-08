import { useCallback, useState } from 'react';

import { clinics } from '@/api/clinics';
import { clearQueryCacheExceptAuth } from '@/utils/common';
import { handleApiError } from '@/utils/common/handle-api-error';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type SelectClinicHook = ReturnType<typeof useSelectClinic>;

export function useSelectClinic() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  const getClinics = clinics.useGetClinics();
  const switchClinic = clinics.useSwitchClinic();
  const userInvitations = clinics.useListUserInvitations();
  const acceptInvitation = clinics.useAcceptClinicInvitation();
  const rejectInvitation = clinics.useRejectClinicInvitation();

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

  const handleContinue = () => {
    if (!selectedClinicId) {
      return;
    }

    switchClinic.mutate(
      { organizationId: selectedClinicId },
      {
        onSuccess: async () => {
          await clearQueryCacheExceptAuth(queryClient);
          router.clearCache();
          router.navigate({ to: '/dashboard', replace: true });
        },
        onError: (error) => {
          handleApiError(error);
        }
      }
    );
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

  const canContinue = selectedClinicId !== null && !switchClinic.isPending;

  return {
    selectedClinicId,
    handleSelect,
    handleContinue,
    clinics: clinicsList,
    isLoading: getClinics.isLoading,
    isSwitching: switchClinic.isPending,
    canContinue,
    pendingInvitations,
    isLoadingInvitations: userInvitations.isLoading,
    handleAcceptInvitation,
    handleRejectInvitation,
    acceptingId,
    rejectingId
  };
}

