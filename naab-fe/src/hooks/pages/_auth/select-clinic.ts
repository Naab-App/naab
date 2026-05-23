import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { executeConvexClinicSwitch } from '@/lib/convex/clinic-switch';
import {
  type ClinicSelectionItem,
  clinics as clinicHooks
} from '@/lib/convex/data/clinics';
import { useMutation } from '@/lib/convex/hooks';
import { handleError } from '@/lib/errors';
import { ERROR_CODES } from '@naab/shared/errors';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useRouter } from '@tanstack/react-router';
import { useEntityDialogState } from '@/hooks/common/entity-dialog-state';
import type { SelectClinicUnifiedListItem } from '@/utils/pages/_auth/select-clinic-list';
import {
  buildSelectClinicUnifiedList,
  partitionClinicSelectionItems
} from '@/utils/pages/_auth/select-clinic-list';
import {
  SELECT_CLINIC_INVITATION_HIGHLIGHT_MS,
  clearSelectClinicInvitationScrollTargetId,
  escapeSelectClinicSelectorValue,
  readSelectClinicInvitationScrollTargetId
} from '@/utils/pages/_auth/select-clinic-invitation-target';

const STALE_LIST_CODES = new Set<string>([
  ERROR_CODES.NOT_A_CLINIC_MEMBER,
  ERROR_CODES.CLINIC_NOT_FOUND
]);

export type UnifiedListItem = SelectClinicUnifiedListItem;
export type SelectClinicHook = ReturnType<typeof useSelectClinic>;

export function useSelectClinic() {
  const router = useRouter();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const [invitationScrollTargetId, setInvitationScrollTargetId] = useState(
    readSelectClinicInvitationScrollTargetId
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
    Record<string, ClinicSelectionItem>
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

  const { activeItems, pendingItems } = useMemo(
    () =>
      partitionClinicSelectionItems({
        clinicsData,
        leavingIds,
        leavingInvitations
      }),
    [clinicsData, leavingIds, leavingInvitations]
  );

  const selectableClinicIds = useMemo(
    () => activeItems.map((clinic) => clinic.id),
    [activeItems]
  );

  const unifiedList = useMemo(
    () => buildSelectClinicUnifiedList({ activeItems, pendingItems }),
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

    if (selectableClinicIds.length === 1) {
      setSelectedClinicId(selectableClinicIds[0] ?? null);
    }
  }, [activeClinicId, selectableClinicIds, selectedClinicId]);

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
      clearSelectClinicInvitationScrollTargetId();
      setInvitationScrollTargetId(null);

      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      const target = scrollContainerRef.current?.querySelector<HTMLElement>(
        `[data-select-clinic-invitation-id="${escapeSelectClinicSelectorValue(invitationScrollTargetId)}"]`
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
      }, SELECT_CLINIC_INVITATION_HIGHLIGHT_MS);
      clearSelectClinicInvitationScrollTargetId();
      setInvitationScrollTargetId(null);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [invitationScrollTargetId, isAuthDataLoading, pendingItems]);

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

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
    const effectiveClinicId =
      selectedClinicId ?? selectableClinicIds[0] ?? null;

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
  }, [activateClinicAndNavigate, selectableClinicIds, selectedClinicId]);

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
    canContinue || (selectableClinicIds.length > 0 && !isSwitching);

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
    handleSelect,
    handleContinue,
    unifiedList,
    isSwitching,
    canContinue,
    handleAcceptInvitation,
    handleRejectInvitation,
    acceptingId,
    rejectingId,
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
