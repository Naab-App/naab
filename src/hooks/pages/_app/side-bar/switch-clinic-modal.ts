import { useCallback, useEffect, useRef, useState } from 'react';

import { branches } from '@/api/branches';
import { clinics, clinicsKeys } from '@/api/clinics';
import { permissionsKeys } from '@/api/permissions';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useDialogsStore } from '@/stores/dialogs';
import { clearQueryCacheExceptAuth } from '@/utils/common';
import { handleApiError } from '@/utils/common/handle-api-error';

export interface ModalUnifiedListItem {
  type: 'invitation' | 'clinic';
  id: string;
  organizationId: string;
  name: string;
  ownerName: string | null;
  inviterEmail?: string;
  role?: string;
}

export type SwitchClinicModalHook = ReturnType<typeof useSwitchClinicModal>;

export function useSwitchClinicModal() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isOpen = useDialogsStore((state) => state.isOpen('switchClinic'));
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const storeOpen = () => openFn('switchClinic');
  const storeClose = () => closeFn('switchClinic');
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [acceptingInvitationId, setAcceptingInvitationId] = useState<
    string | null
  >(null);
  const [rejectingInvitationId, setRejectingInvitationId] = useState<
    string | null
  >(null);
  const [leavingIds, setLeavingIds] = useState<Set<string>>(new Set());
  const stableOrderRef = useRef<string[]>([]);
  const getClinics = clinics.useGetClinicsWithOwner();
  const getActiveClinic = clinics.useGetActiveClinic();
  const getBranches = branches.useGetBranches();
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

  const handleRemoveFromLeaving = useCallback((id: string) => {
    setLeavingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const handleAcceptInvitation = async (invitationId: string) => {
    const invitation = pendingInvitations.find(
      (inv) => inv.id === invitationId
    );
    if (!invitation) return;
    setAcceptingInvitationId(invitationId);
    setLeavingIds((prev) => new Set(prev).add(invitationId));
    try {
      await acceptInvitationMutation.mutateAsync({ invitationId });
      toast.success(t('switchClinic.invitations.invitationAccepted'));
      await queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
      closeModal();
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/organization/accept-invitation'
      });
      setLeavingIds((prev) => {
        const next = new Set(prev);
        next.delete(invitationId);
        return next;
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
    setLeavingIds((prev) => new Set(prev).add(invitationId));
    try {
      await rejectInvitationMutation.mutateAsync({ invitationId });
      toast.success(t('switchClinic.invitations.invitationRejected'));
      await queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
    } catch (error) {
      handleApiError(error, {
        endpoint: '/api/auth/organization/reject-invitation'
      });
      setLeavingIds((prev) => {
        const next = new Set(prev);
        next.delete(invitationId);
        return next;
      });
    } finally {
      setRejectingInvitationId(null);
    }
  };

  const unifiedList: ModalUnifiedListItem[] = [
    ...pendingInvitations.map((inv) => ({
      type: 'invitation' as const,
      id: inv.id,
      organizationId: inv.organizationId,
      name: inv.organizationName,
      ownerName: null,
      inviterEmail: inv.inviterEmail,
      role: inv.role
    })),
    ...clinicsList.map((clinic) => ({
      type: 'clinic' as const,
      id: clinic.id!,
      organizationId: clinic.id!,
      name: clinic.name,
      ownerName: clinic.ownerName
    }))
  ];

  const currentOrgIds = unifiedList.map((item) => item.organizationId);
  const existingOrderFiltered = stableOrderRef.current.filter((id) =>
    currentOrgIds.includes(id)
  );
  const newOrgIds = currentOrgIds.filter(
    (id) => !stableOrderRef.current.includes(id)
  );

  const acceptedOrgIds = newOrgIds.filter((id) =>
    clinicsList.some((c) => c.id === id)
  );
  const otherNewIds = newOrgIds.filter((id) => !acceptedOrgIds.includes(id));

  let updatedOrder = [...existingOrderFiltered];
  for (const orgId of acceptedOrgIds) {
    const wasInvitation = pendingInvitations.find(
      (inv) => inv.organizationId === orgId
    );
    if (wasInvitation) {
      const invIndex = updatedOrder.indexOf(wasInvitation.organizationId);
      if (invIndex !== -1) {
        updatedOrder.splice(invIndex + 1, 0, orgId);
      } else {
        updatedOrder.unshift(orgId);
      }
    } else {
      updatedOrder.unshift(orgId);
    }
  }
  updatedOrder = [...updatedOrder, ...otherNewIds];
  stableOrderRef.current = updatedOrder;

  const sortedUnifiedList = [...unifiedList].sort((a, b) => {
    const indexA = stableOrderRef.current.indexOf(a.organizationId);
    const indexB = stableOrderRef.current.indexOf(b.organizationId);
    return indexA - indexB;
  });

  const canSwitch = selectedClinicId !== null && !switchClinic.isPending;
  const isInitialLoading =
    getClinics.isLoading || userInvitationsQuery.isLoading;
  const branchCount = getBranches.data?.data?.length ?? 0;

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
    canSwitch,
    unifiedList: sortedUnifiedList,
    leavingIds,
    handleRemoveFromLeaving,
    branchCount
  };
}
