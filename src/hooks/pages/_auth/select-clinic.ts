import { useCallback, useEffect, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { executeClinicSwitch } from '@/api/clinics/switch-runtime';
import { handleApiError } from '@/utils/common/handle-api-error';

export interface UnifiedListItem {
  type: 'invitation' | 'clinic';
  id: string;
  organizationId: string;
  name: string;
  ownerName: string | null;
  logo: string | null;
  role?: string;
  hasAccess?: boolean;
}

export type SelectClinicHook = ReturnType<typeof useSelectClinic>;

export function useSelectClinic() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [leavingIds, setLeavingIds] = useState<Set<string>>(new Set());
  const stableOrderRef = useRef<string[]>([]);

  const getClinics = api.clinics.hooks.useGetClinicsWithOwner();
  const getActiveClinic = api.clinics.hooks.useGetActiveClinic();
  const switchClinic = api.clinics.hooks.useSwitchClinic();
  const userInvitations = api.clinics.hooks.useListUserInvitations();
  const acceptInvitation = api.clinics.hooks.useAcceptClinicInvitation();
  const rejectInvitation = api.clinics.hooks.useRejectClinicInvitation();

  const activeClinicId = getActiveClinic.data?.id ?? null;

  useEffect(() => {
    if (selectedClinicId !== null) {
      return;
    }
    if (activeClinicId) {
      const activeClinicHasAccess = getClinics.data?.find(
        (c) => c.id === activeClinicId
      )?.hasAccess;
      if (activeClinicHasAccess) {
        setSelectedClinicId(activeClinicId);
        return;
      }
    }
    const activeClinicsData = getClinics.data?.filter((c) => c.hasAccess) ?? [];
    if (activeClinicsData.length === 1) {
      setSelectedClinicId(activeClinicsData[0].id);
    }
  }, [activeClinicId, selectedClinicId, getClinics.data]);

  useEffect(() => {
    const clinicsList = getClinics.data ?? [];
    if (
      clinicsList.length === 1 &&
      selectedClinicId === null &&
      !getClinics.isLoading
    ) {
      setSelectedClinicId(clinicsList[0].id);
    }
  }, [getClinics.data, getClinics.isLoading, selectedClinicId]);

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

  const handleCreateClinic = () => {
    router.navigate({ to: '/create-clinic' });
  };

  const handleContinue = async () => {
    // #region agent log
    fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H2',location:'src/hooks/pages/_auth/select-clinic.ts:92',message:'handleContinue invoked',data:{selectedClinicId,activeClinicId,isSwitchPending:switchClinic.isPending,isNavigating},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    if (!selectedClinicId) {
      return;
    }
    if (selectedClinicId === activeClinicId) {
      // #region agent log
      fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H4',location:'src/hooks/pages/_auth/select-clinic.ts:96',message:'navigating to dashboard with already active clinic',data:{selectedClinicId,activeClinicId},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      router.navigate({ to: '/dashboard', replace: true });
      return;
    }
    setIsNavigating(true);
    // #region agent log
    fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H2',location:'src/hooks/pages/_auth/select-clinic.ts:101',message:'starting clinic switch mutation',data:{selectedClinicId,activeClinicId},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    try {
      await switchClinic.mutateAsync({ organizationId: selectedClinicId });
      // #region agent log
      fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H2',location:'src/hooks/pages/_auth/select-clinic.ts:105',message:'clinic switch mutation resolved',data:{selectedClinicId},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      await executeClinicSwitch({ queryClient, router });
      // #region agent log
      fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H3',location:'src/hooks/pages/_auth/select-clinic.ts:109',message:'executeClinicSwitch resolved',data:{selectedClinicId},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      // #region agent log
      fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H1',location:'src/hooks/pages/_auth/select-clinic.ts:112',message:'navigating to dashboard after switch',data:{selectedClinicId},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      // #region agent log
      fetch('http://127.0.0.1:7255/ingest/b05f982e-8691-4cc8-aabc-1d84c05aabfc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({runId:'select-clinic-initial',hypothesisId:'H2',location:'src/hooks/pages/_auth/select-clinic.ts:116',message:'handleContinue failed',data:{selectedClinicId,errorMessage:error instanceof Error ? error.message : 'unknown'},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      setIsNavigating(false);
      handleApiError(error);
    }
  };

  const handleRemoveFromLeaving = useCallback((id: string) => {
    setLeavingIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const handleAcceptInvitation = useCallback(
    async (invitationId: string) => {
      setAcceptingId(invitationId);
      setLeavingIds((prev) => new Set(prev).add(invitationId));
      try {
        await acceptInvitation.mutateAsync({ invitationId });
        toast.success(t('toasts.invitationAccepted'));
        await Promise.all([getClinics.refetch(), userInvitations.refetch()]);
      } catch (error) {
        handleApiError(error);
        setLeavingIds((prev) => {
          const next = new Set(prev);
          next.delete(invitationId);
          return next;
        });
      } finally {
        setAcceptingId(null);
      }
    },
    [acceptInvitation, t, getClinics, userInvitations]
  );

  const handleRejectInvitation = useCallback(
    async (invitationId: string) => {
      setRejectingId(invitationId);
      setLeavingIds((prev) => new Set(prev).add(invitationId));
      try {
        await rejectInvitation.mutateAsync({ invitationId });
        toast.success(t('toast.success.invitationRejected'));
        await userInvitations.refetch();
      } catch (error) {
        handleApiError(error);
        setLeavingIds((prev) => {
          const next = new Set(prev);
          next.delete(invitationId);
          return next;
        });
      } finally {
        setRejectingId(null);
      }
    },
    [rejectInvitation, t, userInvitations]
  );

  const clinicsList =
    getClinics.data?.flatMap((clinic) => {
      if (!clinic.id) {
        return [];
      }

      return [
        {
          id: clinic.id,
          name: clinic.name,
          ownerName: clinic.ownerName,
          logo: clinic.logo,
          hasAccess: clinic.hasAccess
        }
      ];
    }) ?? [];

  const activeClinics = clinicsList;

  const pendingInvitations =
    userInvitations.data?.filter((inv) => inv.status === 'pending') ?? [];

  const unifiedList: UnifiedListItem[] = [
    ...pendingInvitations.map((inv) => ({
      type: 'invitation' as const,
      id: inv.id,
      organizationId: inv.organizationId,
      name: inv.organizationName,
      ownerName: null,
      logo: null,
      role: inv.role
    })),
    ...clinicsList.map((clinic) => ({
      type: 'clinic' as const,
      id: clinic.id,
      organizationId: clinic.id,
      name: clinic.name,
      ownerName: clinic.ownerName,
      logo: clinic.logo,
      hasAccess: clinic.hasAccess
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

  const isSwitching = switchClinic.isPending || isNavigating;
  const canContinue = selectedClinicId !== null && !isSwitching;

  return {
    selectedClinicId,
    activeClinicId,
    handleSelect,
    handleContinue,
    handleCreateClinic,
    clinics: clinicsList,
    activeClinics,
    isLoading: getClinics.isLoading,
    isSwitching,
    canContinue,
    pendingInvitations,
    isLoadingInvitations: userInvitations.isLoading,
    handleAcceptInvitation,
    handleRejectInvitation,
    acceptingId,
    rejectingId,
    unifiedList: sortedUnifiedList,
    leavingIds,
    handleRemoveFromLeaving
  };
}
