import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { VisitResponse } from '@/lib/convex/data/visits';
import { addMinutes } from 'date-fns';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import {
  isVisitCardPickerOpen,
  useVisitCardPickersCoordinator
} from '@/hooks/pages/_app/patient-detail/visit-card-pickers-coordinator';
import {
  VISIT_DEFAULT_DURATION_MINUTES,
  resolveVisitDurationMinutes
} from '@/utils/pages/_app/patient-detail/visit-schedule-label';

export {
  formatVisitScheduleLabel,
  resolveVisitDurationMinutes
} from '@/utils/pages/_app/patient-detail/visit-schedule-label';

interface SidebarVisitCardPropsHook {
  visit: VisitResponse;
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  stockItems: VisitStockItem[];
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  onPayInvoice?: (invoice: InvoiceListItem) => Promise<void> | void;
  paymentInvoice?: InvoiceListItem | null;
}

export function useSidebarVisitCard(props: SidebarVisitCardPropsHook) {
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const canMutateAssignments =
    visitsTreatmentPlansPermissions.canMutateVisitForDentist(
      props.visit.dentistId
    );
  const visitCardPickersCoordinator = useVisitCardPickersCoordinator();

  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [localDentistPopoverOpen, setLocalDentistPopoverOpen] = useState(false);
  const [localBranchPopoverOpen, setLocalBranchPopoverOpen] = useState(false);

  const isDentistPopoverOpen = isVisitCardPickerOpen(
    visitCardPickersCoordinator,
    props.visit.id,
    'dentist',
    localDentistPopoverOpen
  );

  const isBranchPopoverOpen = isVisitCardPickerOpen(
    visitCardPickersCoordinator,
    props.visit.id,
    'branch',
    localBranchPopoverOpen
  );

  const setIsDentistPopoverOpen = useCallback(
    (open: boolean) => {
      if (visitCardPickersCoordinator) {
        visitCardPickersCoordinator.setPickerOpen(
          props.visit.id,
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
    [visitCardPickersCoordinator, props.visit.id]
  );

  const setIsBranchPopoverOpen = useCallback(
    (open: boolean) => {
      if (visitCardPickersCoordinator) {
        visitCardPickersCoordinator.setPickerOpen(
          props.visit.id,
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
    [visitCardPickersCoordinator, props.visit.id]
  );
  const isPayingInvoiceRef = useRef(false);
  const datePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const dateValue = useMemo(() => {
    if (!props.visit.scheduledAt) return null;
    const parsed = new Date(props.visit.scheduledAt);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [props.visit.scheduledAt]);

  const initialDuration = useMemo(
    () =>
      resolveVisitDurationMinutes(
        props.visit.scheduledAt,
        props.visit.endTime
      ),
    [props.visit.scheduledAt, props.visit.endTime]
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
    () =>
      props.dentists.find((dentist) => dentist.id === props.visit.dentistId),
    [props.dentists, props.visit.dentistId]
  );

  const currentBranch = useMemo(
    () =>
      props.branches.find((branch) => branch.id === props.visit.branchId),
    [props.branches, props.visit.branchId]
  );

  const treatmentCount = props.visit.toothTreatments.length;
  const stockItemCount = props.stockItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const isTemp = props.visit.id.startsWith('temp-');
  const isInvoicePaid = props.visit.invoiceStatus === 'paid';
  const hasZeroPrice = props.visit.totalPrice === 0;
  const canPayInvoice =
    !!props.paymentInvoice &&
    !isInvoicePaid &&
    !isOptimisticInvoiceId(props.paymentInvoice.id) &&
    !isTemp &&
    !hasZeroPrice &&
    !!props.onPayInvoice;

  const handleDateChange = useCallback(
    (date: Date | null) => {
      if (!canMutateAssignments) return;
      if (!date) {
        pendingScheduledAtRef.current = null;
        props.onUpdateVisit(props.visit.id, {
          scheduledAt: null,
          endTime: null
        });

        return;
      }

      pendingScheduledAtRef.current = date;

      const endDate = addMinutes(date, duration);
      props.onUpdateVisit(props.visit.id, {
        scheduledAt: date.toISOString(),
        endTime: endDate.toISOString()
      });
    },
    [canMutateAssignments, duration, props.onUpdateVisit, props.visit.id]
  );

  const handleDurationChange = useCallback(
    (minutes: number) => {
      if (!canMutateAssignments) return;
      const nextDuration = Number.isFinite(minutes)
        ? Math.max(1, Math.round(minutes))
        : VISIT_DEFAULT_DURATION_MINUTES;
      setDuration(nextDuration);

      const baseScheduledAt = pendingScheduledAtRef.current ?? dateValue;
      if (baseScheduledAt) {
        const endDate = addMinutes(baseScheduledAt, nextDuration);
        props.onUpdateVisit(props.visit.id, {
          scheduledAt: baseScheduledAt.toISOString(),
          endTime: endDate.toISOString()
        });
      }
    },
    [canMutateAssignments, dateValue, props.onUpdateVisit, props.visit.id]
  );

  const handleDentistSelect = useCallback(
    (dentistId: string) => {
      if (
        !canMutateAssignments ||
        !visitsTreatmentPlansPermissions.canChangeAssignedDentist
      ) {
        return;
      }
      if (!visitsTreatmentPlansPermissions.canMutateVisitForDentist(dentistId)) {
        return;
      }
      props.onUpdateVisit(props.visit.id, { dentistId });
      setIsDentistPopoverOpen(false);
    },
    [
      visitsTreatmentPlansPermissions,
      canMutateAssignments,
      props.onUpdateVisit,
      props.visit.id,
      setIsDentistPopoverOpen
    ]
  );

  const handleBranchSelect = useCallback(
    (branchId: string) => {
      if (!canMutateAssignments) return;
      if (branchId === props.visit.branchId) {
        setIsBranchPopoverOpen(false);

        return;
      }
      props.onUpdateVisit(props.visit.id, { branchId });
      setIsBranchPopoverOpen(false);
    },
    [
      canMutateAssignments,
      props.onUpdateVisit,
      props.visit.branchId,
      props.visit.id,
      setIsBranchPopoverOpen
    ]
  );

  const handlePayInvoice = useCallback(
    async (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      if (
        !canPayInvoice ||
        !props.onPayInvoice ||
        !props.paymentInvoice ||
        isPayingInvoiceRef.current
      ) {
        return;
      }

      isPayingInvoiceRef.current = true;
      try {
        await props.onPayInvoice(props.paymentInvoice);
      } finally {
        isPayingInvoiceRef.current = false;
      }
    },
    [canPayInvoice, props.onPayInvoice, props.paymentInvoice]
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
