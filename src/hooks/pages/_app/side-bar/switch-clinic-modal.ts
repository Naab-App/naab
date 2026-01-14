import { useState } from 'react';

import { accountDeletion } from '@/api/account-deletion';
import { clinics, clinicsKeys } from '@/api/clinics';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useNotificationsStore } from '@/stores/notifications';
import { useSwitchClinicModalStore } from '@/stores/switch-clinic-modal';
import { clearQueryCacheExceptAuth } from '@/utils/common';
import { handleApiError } from '@/utils/common/handle-api-error';

export type SwitchClinicModalHook = ReturnType<typeof useSwitchClinicModal>;

export function useSwitchClinicModal() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isOpen = useSwitchClinicModalStore((state) => state.isOpen);
  const storeOpen = useSwitchClinicModalStore((state) => state.open);
  const storeClose = useSwitchClinicModalStore((state) => state.close);
  const resetNotifications = useNotificationsStore((state) => state.reset);
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [acceptingInvitationId, setAcceptingInvitationId] = useState<
    string | null
  >(null);

  const getClinics = clinics.useGetClinics();
  const getActiveClinic = clinics.useGetActiveClinic();
  const switchClinic = clinics.useSwitchClinic();
  const userInvitationsQuery = clinics.useListUserInvitations();
  const acceptInvitationMutation = clinics.useAcceptClinicInvitation();
  const acceptOwnershipMutation = accountDeletion.useAcceptOwnershipTransfer();

  const activeClinicId = getActiveClinic.data?.id ?? null;

  const openModal = () => {
    setSelectedClinicId(activeClinicId);
    storeOpen();
  };

  const closeModal = () => {
    storeClose();
    setSelectedClinicId(null);
  };

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

  const handleSwitch = () => {
    if (!selectedClinicId) {
      return;
    }
    if (selectedClinicId === activeClinicId) {
      closeModal();
      return;
    }
    switchClinic.mutate(
      { organizationId: selectedClinicId },
      {
        onSuccess: () => {
          toast.dismiss();
          resetNotifications();
          closeModal();
          void (async () => {
            await clearQueryCacheExceptAuth(queryClient);
            router.clearCache();
            await router.invalidate({ sync: true, forcePending: true });
          })();
        },
        onError: (error) => {
          handleApiError(error, {
            endpoint: '/api/auth/organization/set-active'
          });
        }
      }
    );
  };

  const handleCreateClinic = () => {
    closeModal();
    router.navigate({ to: '/create-clinic' });
  };

  const clinicsList =
    getClinics.data?.map((clinic) => ({
      id: clinic.id,
      name: clinic.name,
      slug: clinic.slug
    })) ?? [];

  const pendingInvitations =
    userInvitationsQuery.data
      ?.filter((inv) => inv.status === 'pending')
      .map((inv) => ({
        id: inv.id,
        organizationName: inv.organizationName,
        organizationId: inv.organizationId,
        inviterEmail: inv.inviterEmail,
        role: inv.role,
        status: inv.status
      })) ?? [];

  const handleAcceptInvitation = async (invitationId: string) => {
    const invitation = pendingInvitations.find(
      (inv) => inv.id === invitationId
    );
    if (!invitation) return;

    setAcceptingInvitationId(invitationId);
    try {
      if (invitation.role === 'owner') {
        await acceptOwnershipMutation.mutateAsync({ invitationId });
        toast.success(t('switchClinic.invitations.ownershipAccepted'));
      } else {
        await acceptInvitationMutation.mutateAsync({ invitationId });
        toast.success(t('switchClinic.invitations.invitationAccepted'));
      }
      await queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
    } catch (error) {
      const endpoint =
        invitation.role === 'owner'
          ? '/api/v1/account-deletion/accept-ownership-transfer'
          : '/api/auth/organization/accept-invitation';
      handleApiError(error, { endpoint });
    } finally {
      setAcceptingInvitationId(null);
    }
  };

  const canSwitch = selectedClinicId !== null && !switchClinic.isPending;

  return {
    isOpen,
    openModal,
    closeModal,
    selectedClinicId,
    activeClinicId,
    handleSelect,
    handleSwitch,
    handleCreateClinic,
    handleAcceptInvitation,
    clinics: clinicsList,
    activeClinic: getActiveClinic.data,
    pendingInvitations,
    acceptingInvitationId,
    isLoading: getClinics.isLoading,
    isLoadingInvitations: userInvitationsQuery.isLoading,
    isSwitching: switchClinic.isPending,
    canSwitch
  };
}
