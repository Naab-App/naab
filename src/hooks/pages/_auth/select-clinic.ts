import { useCallback, useEffect, useState } from 'react';

import { authKeys, getSessionFn } from '@/api/auth';
import { clinics, clinicsKeys, getActiveClinicFn } from '@/api/clinics';
import { permissionsKeys } from '@/api/permissions';
import { myPermissionsQueryOptions } from '@/api/permissions/query-options';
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

  const getClinics = clinics.useGetClinicsWithOwner();
  const getActiveClinic = clinics.useGetActiveClinic();
  const switchClinic = clinics.useSwitchClinic();
  const userInvitations = clinics.useListUserInvitations();
  const acceptInvitation = clinics.useAcceptClinicInvitation();
  const rejectInvitation = clinics.useRejectClinicInvitation();

  const activeClinicId = getActiveClinic.data?.id ?? null;

  // Auto-select the active clinic if available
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

  // Auto-select if there's only one clinic and nothing is selected yet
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

  // Check for pending invitation from session storage (redirected from accept-invitation page)
  useEffect(() => {
    const pendingId = sessionStorage.getItem('pendingInvitationId');
    if (pendingId) {
      sessionStorage.removeItem('pendingInvitationId');
      router.navigate({ to: `/accept-invitation/${pendingId}` });
    }
  }, [router]);

  const handleSelect = (clinicId: string) => {
    // const clinic = clinicsList.find((c) => c.id === clinicId);
    // if (clinic?.hasAccess === false) {
    //   return;
    // }
    setSelectedClinicId(clinicId);
  };

  const handleCreateClinic = () => {
    router.navigate({ to: '/create-clinic' });
  };

  const handleContinue = async () => {
    if (!selectedClinicId) {
      return;
    }
    if (selectedClinicId === activeClinicId) {
      setIsNavigating(true);
      try {
        const session = await queryClient.fetchQuery({
          queryKey: authKeys.getSession,
          queryFn: getSessionFn,
          staleTime: 0
        });
        const sessionData = session?.data?.session as
          | { activeOrganizationId?: string | null }
          | undefined;
        const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
        const sessionUser = session?.data?.user ?? null;
        if (!activeOrganizationId || !sessionUser) {
          throw new Error('Failed to activate clinic');
        }
        await queryClient.invalidateQueries({
          queryKey: permissionsKeys.all
        });
        await queryClient.prefetchQuery(
          myPermissionsQueryOptions({
            organizationId: activeOrganizationId,
            userId: sessionUser.id,
            enabled: true
          })
        );
      } catch (error) {
        setIsNavigating(false);
        handleApiError(error);
        return;
      }
      router.navigate({ to: '/dashboard', replace: true });
      return;
    }
    setIsNavigating(true);
    try {
      await switchClinic.mutateAsync({ organizationId: selectedClinicId });
      queryClient.removeQueries({ queryKey: clinicsKeys.active });
      queryClient.removeQueries({ queryKey: authKeys.getSession });
      const [session, activeClinic] = await Promise.all([
        queryClient.fetchQuery({
          queryKey: authKeys.getSession,
          queryFn: getSessionFn,
          staleTime: 0
        }),
        queryClient.fetchQuery({
          queryKey: clinicsKeys.active,
          queryFn: getActiveClinicFn,
          staleTime: 0
        })
      ]);
      const sessionData = session?.data?.session as
        | { activeOrganizationId?: string | null }
        | undefined;
      const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
      const sessionUser = session?.data?.user ?? null;
      if (!activeOrganizationId || !activeClinic || !sessionUser) {
        throw new Error('Failed to activate clinic');
      }
      await queryClient.invalidateQueries({ queryKey: permissionsKeys.all });
      await queryClient.prefetchQuery(
        myPermissionsQueryOptions({
          organizationId: activeOrganizationId,
          userId: sessionUser.id,
          enabled: true
        })
      );
      router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      setIsNavigating(false);
      handleApiError(error);
    }
  };

  const handleAcceptInvitation = useCallback(
    async (invitationId: string) => {
      setAcceptingId(invitationId);
      try {
        await acceptInvitation.mutateAsync({ invitationId });
        toast.success(t('toasts.invitationAccepted'));
        const [clinicsResult, invitationsResult] = await Promise.all([
          getClinics.refetch(),
          userInvitations.refetch()
        ]);
        const updatedClinics = clinicsResult.data ?? [];
        const updatedActiveClinics = updatedClinics.filter(
          (c) => c.hasAccess === true
        );
        const remainingInvitations =
          invitationsResult.data?.filter((inv) => inv.status === 'pending') ??
          [];
        if (
          updatedActiveClinics.length === 1 &&
          remainingInvitations.length === 0
        ) {
          const onlyActiveClinic = updatedActiveClinics[0];
          setIsNavigating(true);
          await switchClinic.mutateAsync({
            organizationId: onlyActiveClinic.id
          });
          queryClient.removeQueries({ queryKey: clinicsKeys.active });
          queryClient.removeQueries({ queryKey: authKeys.getSession });
          const [session, activeClinic] = await Promise.all([
            queryClient.fetchQuery({
              queryKey: authKeys.getSession,
              queryFn: getSessionFn,
              staleTime: 0
            }),
            queryClient.fetchQuery({
              queryKey: clinicsKeys.active,
              queryFn: getActiveClinicFn,
              staleTime: 0
            })
          ]);
          const sessionData = session?.data?.session as
            | { activeOrganizationId?: string | null }
            | undefined;
          const activeOrganizationId =
            sessionData?.activeOrganizationId ?? null;
          const sessionUser = session?.data?.user ?? null;
          if (!activeOrganizationId || !activeClinic || !sessionUser) {
            setIsNavigating(false);
            throw new Error('Failed to activate clinic');
          }
          await queryClient.invalidateQueries({
            queryKey: permissionsKeys.all
          });
          await queryClient.prefetchQuery(
            myPermissionsQueryOptions({
              organizationId: activeOrganizationId,
              userId: sessionUser.id,
              enabled: true
            })
          );
          router.navigate({ to: '/dashboard', replace: true });
        }
      } catch (error) {
        setIsNavigating(false);
        handleApiError(error);
      } finally {
        setAcceptingId(null);
      }
    },
    [
      acceptInvitation,
      t,
      getClinics,
      userInvitations,
      switchClinic,
      queryClient,
      router
    ]
  );

  const handleRejectInvitation = useCallback(
    async (invitationId: string) => {
      setRejectingId(invitationId);
      try {
        await rejectInvitation.mutateAsync({ invitationId });
        toast.success(t('toast.success.invitationRejected'));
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
      ownerName: clinic.ownerName,
      hasAccess: clinic.hasAccess
    })) ?? [];

  // const activeClinics = clinicsList.filter((clinic) => clinic.hasAccess);
  const activeClinics = clinicsList;

  const pendingInvitations =
    userInvitations.data?.filter((inv) => inv.status === 'pending') ?? [];

  const isSwitching = switchClinic.isPending || isNavigating;
  // const selectedClinic = clinicsList.find((c) => c.id === selectedClinicId);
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
    rejectingId
  };
}
