import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { executeConvexClinicSwitch } from '@/lib/convex/clinic-switch';
import {
  type ClinicSelectionItem as ConvexClinicSelectionItem,
  clinics as clinicHooks
} from '@/lib/convex/data/clinics';
import { useMutation } from '@/lib/convex/hooks';
import { handleError } from '@/lib/errors';
import { ERROR_CODES } from '@naab/shared/errors';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useRouter } from '@tanstack/react-router';
import { SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY } from '@/constants/core/notifications-popover';
import { useEntityDialogState } from '@/hooks/common/entity-dialog-state';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const STALE_LIST_CODES = new Set<string>([
  ERROR_CODES.NOT_A_CLINIC_MEMBER,
  ERROR_CODES.CLINIC_NOT_FOUND
]);
const INVITATION_HIGHLIGHT_MS = 1800;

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

function readInvitationScrollTargetId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value = window.sessionStorage.getItem(
    SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY
  );

  return getTrimmedName(value);
}

function clearInvitationScrollTargetId() {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(
    SELECT_CLINIC_INVITATION_SCROLL_TARGET_STORAGE_KEY
  );
}

function escapeSelectorValue(value: string): string {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(value)
    : value.replace(/"/g, '\\"');
}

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
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const [invitationScrollTargetId, setInvitationScrollTargetId] = useState(
    readInvitationScrollTargetId
  );
  const [highlightedInvitationId, setHighlightedInvitationId] = useState<
    string | null
  >(null);
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const entityDialogState = useEntityDialogState<UnifiedListItem>();
  const [leavingIds, setLeavingIds] = useState<Set<string>>(
    () => new Set<string>()
  );
  const [leavingInvitations, setLeavingInvitations] = useState<
    Record<string, ConvexClinicSelectionItem>
  >({});

  const clinicsQuery = clinicHooks.useGetClinics();
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const switchClinic = clinicHooks.useSetActiveClinic();
  const acceptInvitation = useMutation(convexApi.invitations.accept);
  const rejectInvitation = useMutation(convexApi.invitations.reject);

  const clinicsData = clinicsQuery.data;
  const activeClinic = activeClinicQuery.data;
  const activeClinicId = activeClinic?.id ?? null;
  const isAuthDataLoading =
    clinicsData === undefined || activeClinic === undefined;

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

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current !== null) {
        clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!invitationScrollTargetId || isAuthDataLoading) {
      return;
    }

    const hasTargetInvitation = pendingItems.some(
      (item) => item.id === invitationScrollTargetId
    );
    if (!hasTargetInvitation) {
      clearInvitationScrollTargetId();
      setInvitationScrollTargetId(null);

      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      const target = scrollContainerRef.current?.querySelector<HTMLElement>(
        `[data-select-clinic-invitation-id="${escapeSelectorValue(invitationScrollTargetId)}"]`
      );

      target?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest'
      });
      if (highlightTimeoutRef.current !== null) {
        clearTimeout(highlightTimeoutRef.current);
      }
      setHighlightedInvitationId(invitationScrollTargetId);
      highlightTimeoutRef.current = setTimeout(() => {
        setHighlightedInvitationId((current) =>
          current === invitationScrollTargetId ? null : current
        );
        highlightTimeoutRef.current = null;
      }, INVITATION_HIGHLIGHT_MS);
      clearInvitationScrollTargetId();
      setInvitationScrollTargetId(null);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [invitationScrollTargetId, isAuthDataLoading, pendingItems]);

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

  const handleCreateClinic = useCallback(() => {
    void router.navigate({ to: '/create-clinic' });
  }, [router]);

  const activateClinicAndNavigate = useCallback(
    async (clinicId: string) => {
      if (clinicId === activeClinicId && activeClinic) {
        await router.navigate({ to: '/', replace: true });

        return;
      }

      let activeSelection = activeClinic;
      if (clinicId !== activeClinicId || !activeSelection) {
        activeSelection = (await switchClinic.mutateAsync({ clinicId }))
          .activeClinic;
      }
      await executeConvexClinicSwitch({
        router,
        activeClinic: activeSelection
      });
      await router.navigate({ to: '/', replace: true });
    },
    [activeClinic, activeClinicId, router, switchClinic]
  );

  const handleContinue = useCallback(async () => {
    const fallbackClinicId = clinics[0]?.id ?? null;
    const effectiveClinicId = selectedClinicId ?? fallbackClinicId;

    if (!effectiveClinicId) {
      return;
    }

    setIsNavigating(true);

    try {
      await activateClinicAndNavigate(effectiveClinicId);
    } catch (error) {
      setIsNavigating(false);
      const { code } = handleError(error);

      if (code && STALE_LIST_CODES.has(code)) {
        setSelectedClinicId(null);
      }
    }
  }, [activateClinicAndNavigate, clinics, selectedClinicId]);

  const handleAcceptInvitation = useCallback(
    async (clinicId: string) => {
      setAcceptingId(clinicId);
      try {
        await acceptInvitation({ clinicId });
        setSelectedClinicId(clinicId);
        setIsNavigating(true);
        await activateClinicAndNavigate(clinicId);
      } catch (error) {
        setIsNavigating(false);
        handleError(error);
      } finally {
        setAcceptingId(null);
      }
    },
    [acceptInvitation, activateClinicAndNavigate]
  );

  const confirmAcceptInvitation = useCallback(async () => {
    const item = entityDialogState.item;
    if (!item) {
      return;
    }
    await handleAcceptInvitation(item.id);
    entityDialogState.close();
  }, [entityDialogState, handleAcceptInvitation]);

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
        handleError(error);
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

  useHotkey(
    'Enter',
    (event: KeyboardEvent) => {
      if (event.isComposing || event.repeat || event.defaultPrevented) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      void handleContinue();
    },
    {
      enabled: canSubmitWithEnter && !entityDialogState.isOpen,
      ignoreInputs: true,
      preventDefault: false,
      stopPropagation: false
    }
  );

  return {
    scrollContainerRef,
    highlightedInvitationId,
    selectedClinicId,
    activeClinicId,
    handleSelect,
    handleCreateClinic,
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
    isLoadingInvitations: clinicsData === undefined,
    handleAcceptInvitation,
    handleRejectInvitation,
    acceptingId,
    rejectingId,
    unifiedList,
    leavingIds,
    handleRemoveFromLeaving,
    acceptInvitationDialog: {
      isOpen: entityDialogState.isOpen,
      item: entityDialogState.item,
      open: entityDialogState.open,
      close: entityDialogState.close,
      confirm: confirmAcceptInvitation,
      isAccepting: entityDialogState.item
        ? acceptingId === entityDialogState.item.id
        : false
    }
  };
}
