import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useVisitCardPickersCoordinator } from '@/hooks/pages/_app/patient-detail/visit-card-pickers-coordinator';
import {
  formatDayMonth,
  formatDurationHumanReadable,
  formatTime
} from '@/utils/common/date-format';

const DEFAULT_DURATION_MINUTES = 30;
const FALLBACK_DURATION_LOCALE = 'en';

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

function resolveDurationLocale(locale: string): 'ar' | 'en' {
  if (locale.startsWith('ar')) {
    return 'ar';
  }

  return FALLBACK_DURATION_LOCALE;
}

function isCoordinatedPickerOpen(
  coordinator: ReturnType<typeof useVisitCardPickersCoordinator>,
  visitId: string,
  kind: 'dentist' | 'branch',
  fallbackOpen: boolean
) {
  if (!coordinator) {
    return fallbackOpen;
  }

  return (
    coordinator.active?.visitId === visitId && coordinator.active?.kind === kind
  );
}

function updateCoordinatedPickerOpenState(
  coordinator: NonNullable<ReturnType<typeof useVisitCardPickersCoordinator>>,
  visitId: string,
  kind: 'dentist' | 'branch',
  open: boolean
) {
  coordinator.setActive((previous) => {
    if (open) {
      return { visitId, kind };
    }

    if (previous?.visitId === visitId && previous?.kind === kind) {
      return null;
    }

    return previous;
  });
}

interface FormatVisitScheduleLabelOptions {
  visit: Pick<VisitResponse, 'scheduledAt' | 'endTime'>;
  locale: string;
  notScheduledLabel: string;
  includeDuration?: boolean;
}

export function formatVisitScheduleLabel(
  options: FormatVisitScheduleLabelOptions
) {
  const { visit, locale, notScheduledLabel, includeDuration = true } = options;
  if (!visit.scheduledAt) {
    return notScheduledLabel;
  }

  const datePart = `${formatDayMonth(locale, visit.scheduledAt)}, ${formatTime(locale, visit.scheduledAt)}`;
  if (!includeDuration || !visit.endTime) {
    return datePart;
  }

  const durationText = formatDurationHumanReadable(
    resolveDurationMinutes(visit.scheduledAt, visit.endTime),
    resolveDurationLocale(locale)
  );

  return durationText ? `${datePart} (${durationText})` : datePart;
}

interface SidebarVisitCardPropsHook {
  visit: VisitResponse;
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  stockItems: VisitStockItem[];
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  onPayInvoice?: (invoice: InvoiceListItem) => Promise<void> | void;
  paymentInvoice?: InvoiceListItem | null;
  useVisits?: boolean;
}

export function useSidebarVisitCard(props: SidebarVisitCardPropsHook) {
  const {
    visit,
    dentists,
    branches,
    stockItems,
    onUpdateVisit,
    onPayInvoice,
    paymentInvoice
  } = props;
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const canMutateAssignments =
    visitsTreatmentPlansPermissions.canMutateVisitForDentist(visit.dentistId);
  const visitCardPickersCoordinator = useVisitCardPickersCoordinator();

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [localDentistPopoverOpen, setLocalDentistPopoverOpen] = useState(false);
  const [localBranchPopoverOpen, setLocalBranchPopoverOpen] = useState(false);

  const isDentistPopoverOpen = isCoordinatedPickerOpen(
    visitCardPickersCoordinator,
    visit.id,
    'dentist',
    localDentistPopoverOpen
  );

  const isBranchPopoverOpen = isCoordinatedPickerOpen(
    visitCardPickersCoordinator,
    visit.id,
    'branch',
    localBranchPopoverOpen
  );

  const setIsDentistPopoverOpen = useCallback(
    (open: boolean) => {
      if (visitCardPickersCoordinator) {
        updateCoordinatedPickerOpenState(
          visitCardPickersCoordinator,
          visit.id,
          'dentist',
          open
        );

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
        updateCoordinatedPickerOpenState(
          visitCardPickersCoordinator,
          visit.id,
          'branch',
          open
        );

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
  const stockItemCount = stockItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const isTemp = visit.id.startsWith('temp-');
  const isInvoicePaid = visit.invoiceStatus === 'paid';
  const hasZeroPrice = visit.totalPrice === 0;
  const canPayInvoice =
    !!paymentInvoice &&
    !isInvoicePaid &&
    !isOptimisticInvoiceId(paymentInvoice.id) &&
    !isTemp &&
    !hasZeroPrice &&
    !!onPayInvoice;

  const handleDateChange = useCallback(
    (date: Date | null) => {
      if (!canMutateAssignments) return;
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
    [canMutateAssignments, duration, onUpdateVisit, visit.id]
  );

  const handleDurationChange = useCallback(
    (minutes: number) => {
      if (!canMutateAssignments) return;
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
    [canMutateAssignments, dateValue, onUpdateVisit, visit.id]
  );

  const handleDentistSelect = useCallback(
    (dentistId: string) => {
      if (
        !canMutateAssignments ||
        !visitsTreatmentPlansPermissions.canChangeAssignedDentist
      )
        return;
      if (!visitsTreatmentPlansPermissions.canMutateVisitForDentist(dentistId))
        return;
      onUpdateVisit(visit.id, { dentistId });
      setIsDentistPopoverOpen(false);
    },
    [
      visitsTreatmentPlansPermissions,
      canMutateAssignments,
      onUpdateVisit,
      visit.id
    ]
  );

  const handleBranchSelect = useCallback(
    (branchId: string) => {
      if (!canMutateAssignments) return;
      if (branchId === visit.branchId) {
        setIsBranchPopoverOpen(false);

        return;
      }
      onUpdateVisit(visit.id, { branchId });
      setIsBranchPopoverOpen(false);
    },
    [canMutateAssignments, onUpdateVisit, visit.branchId, visit.id]
  );

  const handlePayInvoice = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      if (
        !canPayInvoice ||
        !onPayInvoice ||
        !paymentInvoice ||
        isPayingInvoiceRef.current
      ) {
        return;
      }

      isPayingInvoiceRef.current = true;
      try {
        await onPayInvoice(paymentInvoice);
      } finally {
        isPayingInvoiceRef.current = false;
      }
    },
    [canPayInvoice, onPayInvoice, paymentInvoice]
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
    canPayInvoice,
    handleDateChange,
    handleDurationChange,
    handleDentistSelect,
    handleBranchSelect,
    handlePayInvoice,
    showDentistPicker: visitsTreatmentPlansPermissions.canViewAllScope,
    branchPickerInteractionDisabled: !canMutateAssignments,
    dentistPickerInteractionDisabled:
      !canMutateAssignments ||
      !visitsTreatmentPlansPermissions.canChangeAssignedDentist
  };
}

export type SidebarVisitCardHook = ReturnType<typeof useSidebarVisitCard>;
