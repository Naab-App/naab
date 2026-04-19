import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VisitResponse } from '@/api/visits/types';
import { addMinutes } from 'date-fns';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useVisitCardPickersCoordinator } from '@/hooks/pages/_app/patient-detail/visit-card-pickers-coordinator';

const DEFAULT_DURATION_MINUTES = 30;

function resolveDurationMinutes(
  scheduledAt: string | null | undefined,
  endTime: string | null | undefined
): number {
  if (!scheduledAt || !endTime) {
    return DEFAULT_DURATION_MINUTES;
  }

  const start = new Date(scheduledAt).getTime();
  const end = new Date(endTime).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return DEFAULT_DURATION_MINUTES;
  }

  const diff = Math.round((end - start) / 60000);

  return diff > 0 ? diff : DEFAULT_DURATION_MINUTES;
}

export { resolveDurationMinutes };

interface UseSidebarVisitCardOptions {
  visit: VisitResponse;
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  stockItems: VisitStockItem[];
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  onPayInvoice?: () => Promise<void>;
  useVisits?: boolean;
}

export type SidebarVisitCardHook = ReturnType<typeof useSidebarVisitCard>;

export function useSidebarVisitCard(options: UseSidebarVisitCardOptions) {
  const { visit, dentists, branches, stockItems, onUpdateVisit, onPayInvoice } =
    options;

  const visitCardPickersCoordinator = useVisitCardPickersCoordinator();

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [localDentistPopoverOpen, setLocalDentistPopoverOpen] = useState(false);
  const [localBranchPopoverOpen, setLocalBranchPopoverOpen] = useState(false);

  const isDentistPopoverOpen = visitCardPickersCoordinator
    ? visitCardPickersCoordinator.active?.visitId === visit.id &&
      visitCardPickersCoordinator.active?.kind === 'dentist'
    : localDentistPopoverOpen;

  const isBranchPopoverOpen = visitCardPickersCoordinator
    ? visitCardPickersCoordinator.active?.visitId === visit.id &&
      visitCardPickersCoordinator.active?.kind === 'branch'
    : localBranchPopoverOpen;

  const setIsDentistPopoverOpen = useCallback(
    (open: boolean) => {
      if (visitCardPickersCoordinator) {
        visitCardPickersCoordinator.setActive((prev) => {
          if (open) {
            return { visitId: visit.id, kind: 'dentist' };
          }
          if (prev?.visitId === visit.id && prev?.kind === 'dentist') {
            return null;
          }

          return prev;
        });

        return;
      }

      setLocalDentistPopoverOpen(open);
      if (open) {
        setLocalBranchPopoverOpen(false);
      }
    },
    [visitCardPickersCoordinator, visit.id]
  );

  const setIsBranchPopoverOpen = useCallback(
    (open: boolean) => {
      if (visitCardPickersCoordinator) {
        visitCardPickersCoordinator.setActive((prev) => {
          if (open) {
            return { visitId: visit.id, kind: 'branch' };
          }
          if (prev?.visitId === visit.id && prev?.kind === 'branch') {
            return null;
          }

          return prev;
        });

        return;
      }

      setLocalBranchPopoverOpen(open);
      if (open) {
        setLocalDentistPopoverOpen(false);
      }
    },
    [visitCardPickersCoordinator, visit.id]
  );
  const isPayingInvoiceRef = useRef(false);
  const datePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const dateValue = useMemo(() => {
    if (!visit.scheduledAt) return null;
    const parsed = new Date(visit.scheduledAt);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [visit.scheduledAt]);

  const initialDuration = useMemo(
    () => resolveDurationMinutes(visit.scheduledAt, visit.endTime),
    [visit.scheduledAt, visit.endTime]
  );

  const [duration, setDuration] = useState(initialDuration);
  const pendingScheduledAtRef = useRef<Date | null>(dateValue);

  useEffect(() => {
    setDuration(initialDuration);
  }, [initialDuration]);

  useEffect(() => {
    pendingScheduledAtRef.current = dateValue;
  }, [dateValue]);

  const currentDentist = useMemo(
    () => dentists.find((dentist) => dentist.id === visit.dentistId),
    [dentists, visit.dentistId]
  );

  const currentBranch = useMemo(
    () => branches.find((branch) => branch.id === visit.branchId),
    [branches, visit.branchId]
  );

  const treatmentCount = visit.toothTreatments.length;
  const stockItemCount = stockItems.length;
  const isTemp = visit.id.startsWith('temp-');
  const isInvoicePaid = visit.invoiceStatus === 'paid';
  const isInvoiceCancelled = visit.invoiceStatus === 'cancelled';
  const hasZeroPrice = visit.totalPrice === 0;
  const canPayInvoice =
    Boolean(visit.invoiceId) &&
    !isInvoicePaid &&
    !isInvoiceCancelled &&
    !isTemp &&
    !hasZeroPrice &&
    Boolean(onPayInvoice);

  const handleDateChange = useCallback(
    (date: Date | null) => {
      if (!date) {
        pendingScheduledAtRef.current = null;
        onUpdateVisit(visit.id, {
          scheduledAt: null,
          endTime: null
        });

        return;
      }

      pendingScheduledAtRef.current = date;

      const endDate = addMinutes(date, duration);
      onUpdateVisit(visit.id, {
        scheduledAt: date.toISOString(),
        endTime: endDate.toISOString()
      });
    },
    [duration, onUpdateVisit, visit.id]
  );

  const handleDurationChange = useCallback(
    (minutes: number) => {
      const nextDuration = Number.isFinite(minutes)
        ? Math.max(1, Math.round(minutes))
        : DEFAULT_DURATION_MINUTES;
      setDuration(nextDuration);

      const baseScheduledAt = pendingScheduledAtRef.current ?? dateValue;
      if (baseScheduledAt) {
        const endDate = addMinutes(baseScheduledAt, nextDuration);
        onUpdateVisit(visit.id, {
          scheduledAt: baseScheduledAt.toISOString(),
          endTime: endDate.toISOString()
        });
      }
    },
    [dateValue, onUpdateVisit, visit.id]
  );

  const handleDentistSelect = useCallback(
    (dentistId: string) => {
      onUpdateVisit(visit.id, { dentistId });
      setIsDentistPopoverOpen(false);
    },
    [onUpdateVisit, visit.id]
  );

  const handleBranchSelect = useCallback(
    (branchId: string) => {
      if (branchId === visit.branchId) {
        setIsBranchPopoverOpen(false);

        return;
      }
      onUpdateVisit(visit.id, { branchId });
      setIsBranchPopoverOpen(false);
    },
    [onUpdateVisit, visit.branchId, visit.id]
  );

  const handlePayInvoice = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      if (!canPayInvoice || !onPayInvoice || isPayingInvoiceRef.current) {
        return;
      }

      isPayingInvoiceRef.current = true;
      try {
        await onPayInvoice();
      } finally {
        isPayingInvoiceRef.current = false;
      }
    },
    [canPayInvoice, onPayInvoice]
  );

  return {
    isDatePickerOpen,
    setIsDatePickerOpen,
    isDentistPopoverOpen,
    setIsDentistPopoverOpen,
    isBranchPopoverOpen,
    setIsBranchPopoverOpen,
    datePickerTriggerRef,
    dateValue,
    duration,
    currentDentist,
    currentBranch,
    treatmentCount,
    stockItemCount,
    isTemp,
    isInvoicePaid,
    isInvoiceCancelled,
    canPayInvoice,
    handleDateChange,
    handleDurationChange,
    handleDentistSelect,
    handleBranchSelect,
    handlePayInvoice
  };
}
