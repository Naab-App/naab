import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  api as convexApi,
  type ConvexClinicSelectionItem
} from '@/lib/convex/api';
import { executeConvexClinicSwitch } from '@/lib/convex/clinic-switch';
import { handleConvexError } from '@/lib/convex/errors';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { ERROR_CODES } from '@shared/errors';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@/lib/react-query-compat';
import { useMutation, useQuery } from 'convex/react';

const STALE_LIST_CODES = new Set<string>([
  ERROR_CODES.NOT_A_CLINIC_MEMBER,
  ERROR_CODES.CLINIC_NOT_FOUND
]);

export interface UnifiedListItem {
  type: 'invitation' | 'clinic';
  id: string;
  organizationId: string;
  name: string;
  ownerName: string | null;
  logo: string | null;
  role?: string | null;
  hasAccess?: boolean;
}

export type SelectClinicHook = ReturnType<typeof useSelectClinic>;

function toUnifiedItem(
  item: ConvexClinicSelectionItem
): UnifiedListItem & { type: 'clinic' | 'invitation' } {
  return {
    type: item.status === 'pending' ? 'invitation' : 'clinic',
    id: item.id,
    organizationId: item.id,
    name: item.name,
    ownerName: null,
    logo: item.logo,
    role: item.role,
    hasAccess: item.status === 'active' && item.hasAccess
  };
}

export function useSelectClinic() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [leavingIds, setLeavingIds] = useState<Set<string>>(
    () => new Set<string>()
  );
  const [leavingInvitations, setLeavingInvitations] = useState<
    Record<string, ConvexClinicSelectionItem>
  >({});

  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const clinicsData = useQuery(
    convexApi.clinics.listForSelection,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const switchClinic = useMutation(convexApi.clinics.setActive);
  const acceptInvitation = useMutation(convexApi.invitations.accept);
  const rejectInvitation = useMutation(convexApi.invitations.reject);

  const activeClinicId = activeClinic?.id ?? null;

  const { activeItems, pendingItems } = useMemo(() => {
    const data = clinicsData ?? [];
    const active: ConvexClinicSelectionItem[] = [];
    const pending: ConvexClinicSelectionItem[] = [];

    for (const item of data) {
      if (leavingIds.has(item.id)) {
        pending.push(item);
        continue;
      }

      if (item.status === 'pending') {
        pending.push(item);
      } else {
        active.push(item);
      }
    }

    for (const leavingItem of Object.values(leavingInvitations)) {
      if (!pending.some((item) => item.id === leavingItem.id)) {
        pending.push(leavingItem);
      }
    }

    return { activeItems: active, pendingItems: pending };
  }, [clinicsData, leavingIds, leavingInvitations]);

  const clinics = useMemo(
    () =>
      activeItems.map((clinic) => ({
        id: clinic.id,
        organizationId: clinic.id,
        name: clinic.name,
        ownerName: null,
        logo: clinic.logo,
        role: clinic.role,
        hasAccess: clinic.hasAccess
      })),
    [activeItems]
  );

  const unifiedList = useMemo<UnifiedListItem[]>(
    () => [
      ...pendingItems.map(toUnifiedItem),
      ...activeItems.map(toUnifiedItem)
    ],
    [activeItems, pendingItems]
  );

  useEffect(() => {
    if (selectedClinicId !== null) {
      return;
    }

    if (activeClinicId) {
      setSelectedClinicId(activeClinicId);

      return;
    }

    if (clinics.length === 1) {
      setSelectedClinicId(clinics[0]?.id ?? null);
    }
  }, [activeClinicId, clinics, selectedClinicId]);

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

  const handleContinue = useCallback(async () => {
    const fallbackClinicId = clinics[0]?.id ?? null;
    const effectiveClinicId = selectedClinicId ?? fallbackClinicId;

    if (!effectiveClinicId) {
      return;
    }

    setIsNavigating(true);

    try {
      if (effectiveClinicId !== activeClinicId) {
        await switchClinic({ clinicId: effectiveClinicId });
      }
        await executeConvexClinicSwitch({ queryClient, router });
      await router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      setIsNavigating(false);
      const { code } = handleConvexError(error);

      if (code && STALE_LIST_CODES.has(code)) {
        setSelectedClinicId(null);
      }
    }
  }, [
    activeClinicId,
    clinics,
    queryClient,
    router,
    selectedClinicId,
    switchClinic
  ]);

  const handleAcceptInvitation = useCallback(
    async (clinicId: string) => {
      setAcceptingId(clinicId);
      try {
        await acceptInvitation({ clinicId });
      } catch (error) {
        handleConvexError(error);
      } finally {
        setAcceptingId(null);
      }
    },
    [acceptInvitation]
  );

  const handleRejectInvitation = useCallback(
    async (clinicId: string) => {
      const invitationToLeave =
        (clinicsData ?? []).find((item) => item.id === clinicId) ?? null;

      setRejectingId(clinicId);
      setLeavingIds((prev) => {
        const next = new Set(prev);
        next.add(clinicId);

        return next;
      });

      if (invitationToLeave) {
        setLeavingInvitations((prev) => ({
          ...prev,
          [clinicId]: invitationToLeave
        }));
      }

      try {
        await rejectInvitation({ clinicId });
      } catch (error) {
        setLeavingIds((prev) => {
          const next = new Set(prev);
          next.delete(clinicId);

          return next;
        });
        setLeavingInvitations((prev) => {
          const next = { ...prev };
          delete next[clinicId];

          return next;
        });
        handleConvexError(error);
      } finally {
        setRejectingId(null);
      }
    },
    [clinicsData, rejectInvitation]
  );

  const handleRemoveFromLeaving = useCallback((clinicId: string) => {
    setLeavingIds((prev) => {
      if (!prev.has(clinicId)) {
        return prev;
      }

      const next = new Set(prev);
      next.delete(clinicId);

      return next;
    });

    setLeavingInvitations((prev) => {
      if (!(clinicId in prev)) {
        return prev;
      }

      const next = { ...prev };
      delete next[clinicId];

      return next;
    });
  }, []);

  const isSwitching = isNavigating;
  const canContinue = selectedClinicId !== null && !isSwitching;
  const canSubmitWithEnter =
    canContinue || (clinics.length > 0 && !isSwitching);
  const isAuthDataLoading =
    convexAuthedQuerySkip ||
    clinicsData === undefined ||
    activeClinic === undefined;

  return {
    selectedClinicId,
    activeClinicId,
    handleSelect,
    handleContinue,
    clinics,
    activeClinics: clinics,
    hasAccessibleClinics: clinics.length > 0,
    subscriptionBlockerReason: null,
    isLoading: isAuthDataLoading,
    isSwitching,
    canContinue,
    canSubmitWithEnter,
    pendingInvitations: pendingItems,
    isLoadingInvitations: convexAuthedQuerySkip || clinicsData === undefined,
    handleAcceptInvitation,
    handleRejectInvitation,
    acceptingId,
    rejectingId,
    unifiedList,
    leavingIds,
    handleRemoveFromLeaving
  };
}
