import { useEffect, useState } from 'react';

import { clinics, clinicsKeys } from '@/api/clinics';
import { permissionsKeys } from '@/api/permissions';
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
  const [rejectingInvitationId, setRejectingInvitationId] = useState<
    string | null
  >(null);
  const getClinics = clinics.useGetClinicsWithOwner();
  const getActiveClinic = clinics.useGetActiveClinic();
  const switchClinic = clinics.useSwitchClinic();
  const userInvitationsQuery = clinics.useListUserInvitations();
  const acceptInvitationMutation = clinics.useAcceptClinicInvitation();
  const rejectInvitationMutation = clinics.useRejectClinicInvitation();
  const activeClinicId = getActiveClinic.data?.id ?? null;

  // Auto-select if there's only one clinic when modal opens
  useEffect(() => {
    if (isOpen && getClinics.data?.length === 1 && !getClinics.isLoading) {
      setSelectedClinicId(getClinics.data[0].id);
    }
  }, [isOpen, getClinics.data, getClinics.isLoading]);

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
            await queryClient.invalidateQueries({
              queryKey: permissionsKeys.all
            });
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
      ownerName: clinic.ownerName
    })) ?? [];
  const pendingInvitations =
    userInvitationsQuery.data
      ?.filter((inv) => inv.status === 'pending')
      .map((inv) => {
        const inviterEmail =
          (inv as { inviterEmail?: string; email?: string }).inviterEmail ??
          inv.email;
        return {
          id: inv.id,
          organizationName: inv.organizationName,
          organizationId: inv.organizationId,
          inviterEmail,
          role: inv.role,
          status: inv.status
        };
      }) ?? [];

  const handleAcceptInvitation = async (invitationId: string) => {
    const invitation = pendingInvitations.find(
      (inv) => inv.id === invitationId
    );
    if (!invitation) return;
    setAcceptingInvitationId(invitationId);
    try {
      await acceptInvitationMutation.mutateAsync({ invitationId });
      toast.success(t('switchClinic.invitations.invitationAccepted'));
      await queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
      closeModal();
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/organization/accept-invitation'
      });
    } finally {
      setAcceptingInvitationId(null);
    }
  };
  const handleRejectInvitation = async (invitationId: string) => {
    const invitation = pendingInvitations.find(
      (inv) => inv.id === invitationId
    );
    if (!invitation) return;
    setRejectingInvitationId(invitationId);
    try {
      await rejectInvitationMutation.mutateAsync({ invitationId });
      toast.success(t('switchClinic.invitations.invitationRejected'));
      await queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/organization/reject-invitation'
      });
    } finally {
      setRejectingInvitationId(null);
    }
  };
  const canSwitch = selectedClinicId !== null && !switchClinic.isPending;
  // Unified loading state for the entire modal
  const isInitialLoading =
    getClinics.isLoading || userInvitationsQuery.isLoading;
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
    handleRejectInvitation,
    clinics: clinicsList,
    activeClinic: getActiveClinic.data,
    pendingInvitations,
    acceptingInvitationId,
    rejectingInvitationId,
    isInitialLoading,
    isSwitching: switchClinic.isPending,
    canSwitch
  };
}
