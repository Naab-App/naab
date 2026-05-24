import { useCallback } from 'react';
import type { CalendarDoctor, CalendarEvent, CalendarView } from '@/@types/common/big-calendar';
import { invoiceFunctions } from '@/lib/convex/client-functions';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { UpdateVisitRequest } from '@/lib/convex/data/visits';
import { getErrorMessage } from '@/lib/errors';
import type { useNavigate } from '@tanstack/react-router';
import { addMinutes } from 'date-fns';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import {
  DEFAULT_VISIT_DURATION_MINUTES,
  RESERVATIONS_DEFAULT_VIEW
} from '@/hooks/pages/_app/reservations/reservations-calendar.constants';
import {
  formatCalendarDaySearchParam,
  parseCalendarViewSearchParam
} from '@/hooks/pages/_app/reservations/reservations-calendar.route';
import type { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import type { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  openCreateVisitDialog,
  validateOpenedCreateVisitDialog
} from '@/stores/dialogs/create-visit-dialog-open';
import type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';
import {
  executeBulkVisitDeletes,
  showBulkVisitDeleteToasts
} from '@/utils/common/bulk-visit-delete';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';
interface ReservationsCalendarEventHandlersParams {
  t: TFunction;
  navigate: ReturnType<typeof useNavigate>;
  doctors: CalendarDoctor[];
  defaultBranchId: string | undefined;
  patientsCount: number | undefined;
  patientsListData: Array<{ id: string; fullName: string }> | undefined;
  patientsListIsPending: boolean;
  visitsTreatmentPlansPermissions: ReturnType<
    typeof useVisitsTreatmentPlansPermissions
  >;
  canCreateVisitForDentist: (targetDentistId: string) => boolean;
  createVisitMutation: {
    mutate: (variables: {
      patientId: string;
      dentistId: string;
      branchId: string;
      title: string | null;
      notes: null;
      scheduledAt: string;
      endTime: string;
      optimisticContext: { patientName: string; dentistName: string };
    }) => void;
  };
  updateVisitMutation: {
    mutate: (variables: {
      visitId: string;
      patientId: string;
      body: UpdateVisitRequest;
    }) => void;
    mutateAsync: (variables: {
      visitId: string;
      patientId: string;
    }) => Promise<unknown>;
  };
  deleteVisitMutation: {
    mutateAsync: (variables: {
      visitId: string;
      patientId: string;
    }) => Promise<unknown>;
  };
  paymentDialog: ReturnType<typeof usePaymentDialog>;
  setPendingVisitCreateSelection: (
    selection: {
      startDate: string;
      endDate: string;
      dentistId: string;
    } | null
  ) => void;
  onSelectedDateRouteSync: (dateParam: string) => void;
}

export function useReservationsCalendarEventHandlers(
  params: ReservationsCalendarEventHandlersParams
) {
  const getEventRouteTarget = useCallback((event: CalendarEvent) => {
    if (!event.patientId || !event.visitId) {
      return null;
    }

    return {
      patientId: event.patientId,
      visitId: event.visitId
    };
  }, []);

  const getPatientRouteTarget = useCallback((event: CalendarEvent) => {
    if (!event.patientId) {
      return null;
    }

    return { patientId: event.patientId };
  }, []);

  const getMutableVisitId = useCallback(
    (
      event: CalendarEvent,
      targetDentistIds: Array<string | null | undefined> = []
    ) => {
      if (event.isReadOnly) {
        return null;
      }
      if (
        !params.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          event.dentistId
        )
      ) {
        return null;
      }
      const isReassigning = targetDentistIds.some(
        (targetDentistId) =>
          targetDentistId && targetDentistId !== event.dentistId
      );
      if (
        isReassigning &&
        !params.visitsTreatmentPlansPermissions.canChangeAssignedDentist
      ) {
        return null;
      }

      if (
        targetDentistIds.some(
          (targetDentistId) =>
            !!targetDentistId &&
            !params.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              targetDentistId
            )
        )
      ) {
        return null;
      }
      if (!event.visitId || !event.patientId) {
        return null;
      }

      return String(event.visitId);
    },
    [params.visitsTreatmentPlansPermissions]
  );

  const getDeletableVisitId = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) {
        return null;
      }
      if (
        !params.visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
          event.dentistId
        )
      ) {
        return null;
      }
      if (!event.visitId || !event.patientId) {
        return null;
      }

      return String(event.visitId);
    },
    [params.visitsTreatmentPlansPermissions]
  );

  const updateVisit = useCallback(
    (
      event: CalendarEvent,
      update: UpdateVisitRequest,
      options?: { targetDentistIds?: Array<string | null | undefined> }
    ) => {
      const visitId = getMutableVisitId(event, options?.targetDentistIds);
      if (!visitId || !event.patientId) {
        return;
      }

      params.updateVisitMutation.mutate({
        visitId,
        patientId: event.patientId,
        body: update
      });
    },
    [getMutableVisitId, params.updateVisitMutation]
  );

  const navigateToEventVisit = useCallback(
    (event: CalendarEvent) => {
      const target = getEventRouteTarget(event);
      if (!target) {
        return;
      }

      preparePatientVisitHighlight(target.visitId);
      params.navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId },
        search: { tab: 'teeth-diagram', visitId: target.visitId }
      });
    },
    [getEventRouteTarget, params.navigate]
  );

  const createVisitFromCalendarSlot = useCallback(
    (options: {
      startDate: Date;
      endDate: Date;
      doctorId: string;
      trackPendingSelection: boolean;
    }) => {
      const canCreateForSelectedDoctor = params.canCreateVisitForDentist(
        options.doctorId
      );
      if (!canCreateForSelectedDoctor) {
        toast.error(
          params.t(
            'patientDetail.createVisitDialog.noPermissionToast',
            "You don't have permission to create visits."
          )
        );

        return;
      }

      if (!params.defaultBranchId) {
        toast.error(
          params.t(
            'patientDetail.createVisitDialog.noBranchesToast',
            'No active branches available. Please add a branch first.'
          )
        );

        return;
      }

      if (options.trackPendingSelection) {
        params.setPendingVisitCreateSelection({
          startDate: options.startDate.toISOString(),
          endDate: options.endDate.toISOString(),
          dentistId: options.doctorId
        });
      }

      const dialogOptions = {
        date: options.startDate,
        hour: options.startDate.getHours(),
        minute: options.startDate.getMinutes(),
        endDate: options.endDate,
        dentistId: options.doctorId
      } as CreateVisitDialogOpenOptions;

      const solePatient =
        params.patientsCount === 1 && !params.patientsListIsPending
          ? params.patientsListData?.[0]
          : undefined;

      if (solePatient) {
        const selectedDoctor = params.doctors.find(
          (doctor) => doctor.id === options.doctorId
        );

        params.createVisitMutation.mutate({
          patientId: solePatient.id,
          dentistId: options.doctorId,
          branchId: params.defaultBranchId,
          title: getTrimmedName(solePatient.fullName) ?? null,
          notes: null,
          scheduledAt: options.startDate.toISOString(),
          endTime: options.endDate.toISOString(),
          optimisticContext: {
            patientName: getTrimmedName(solePatient.fullName) ?? '',
            dentistName: selectedDoctor?.name ?? ''
          }
        });

        return;
      }

      const opened = openCreateVisitDialog(dialogOptions, {
        canCreateVisit: canCreateForSelectedDoctor
      });
      if (!opened) {
        if (options.trackPendingSelection) {
          params.setPendingVisitCreateSelection(null);
        }

        return;
      }

      void validateOpenedCreateVisitDialog(params.t, dialogOptions).then(
        (isValid) => {
          if (!isValid && options.trackPendingSelection) {
            params.setPendingVisitCreateSelection(null);
          }
        }
      );
    },
    [
      params.canCreateVisitForDentist,
      params.createVisitMutation,
      params.defaultBranchId,
      params.doctors,
      params.patientsCount,
      params.patientsListData,
      params.patientsListIsPending,
      params.setPendingVisitCreateSelection,
      params.t
    ]
  );

  const handleSelectedDateChange = useCallback(
    (date: Date) => {
      const nextDateParam = formatCalendarDaySearchParam(date);
      params.onSelectedDateRouteSync(nextDateParam);

      if (
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('date') ===
          nextDateParam
      ) {
        return;
      }

      void params.navigate({
        to: '/reservations',
        replace: true,
        search: (previousSearch) => ({
          ...previousSearch,
          date: nextDateParam
        })
      });
    },
    [params.navigate, params.onSelectedDateRouteSync]
  );

  const handleCalendarViewChange = useCallback(
    (view: CalendarView) => {
      const reservationsView = parseCalendarViewSearchParam(view);
      if (!reservationsView) {
        return;
      }

      void params.navigate({
        to: '/reservations',
        replace: true,
        search: (previousSearch) => ({
          ...previousSearch,
          view:
            reservationsView === RESERVATIONS_DEFAULT_VIEW
              ? undefined
              : reservationsView
        })
      });
    },
    [params.navigate]
  );

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, _hour: number, _minute: number, doctorId: string) => {
      const requestedStart = new Date(date);
      const requestedEnd = addMinutes(
        requestedStart,
        DEFAULT_VISIT_DURATION_MINUTES
      );

      createVisitFromCalendarSlot({
        startDate: requestedStart,
        endDate: requestedEnd,
        doctorId,
        trackPendingSelection: false
      });
    },
    [createVisitFromCalendarSlot]
  );

  const handleTimeSlotRangeWithDoctorSelect = useCallback(
    (startDate: Date, endDate: Date, doctorId: string) => {
      createVisitFromCalendarSlot({
        startDate,
        endDate,
        doctorId,
        trackPendingSelection: true
      });
    },
    [createVisitFromCalendarSlot]
  );

  const handleEventPress = useCallback(
    (event: CalendarEvent) => {
      navigateToEventVisit(event);
    },
    [navigateToEventVisit]
  );

  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      updateVisit(event, {
        scheduledAt: newStartDate.toISOString(),
        endTime: newEndDate.toISOString()
      });
    },
    [updateVisit]
  );

  const handleEventResize = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      updateVisit(event, {
        scheduledAt: newStartDate.toISOString(),
        endTime: newEndDate.toISOString()
      });
    },
    [updateVisit]
  );

  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      const toDoctor = params.doctors.find((doctor) => doctor.id === newDoctorId);
      if (!toDoctor) {
        return;
      }

      updateVisit(
        event,
        {
          dentistId: newDoctorId,
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        { targetDentistIds: [newDoctorId] }
      );
    },
    [params.doctors, updateVisit]
  );

  const executeDeleteVisits = useCallback(
    async (eventsList: CalendarEvent[]) => {
      const targets = eventsList.flatMap((event) => {
        const visitId = getDeletableVisitId(event);
        if (!visitId || !event.patientId) {
          return [];
        }

        return [{ visitId, patientId: event.patientId }];
      });

      const result = await executeBulkVisitDeletes(targets, (target) =>
        params.deleteVisitMutation.mutateAsync(target)
      );
      showBulkVisitDeleteToasts(params.t, result);
    },
    [getDeletableVisitId, params.deleteVisitMutation, params.t]
  );

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter(
        (event) => getDeletableVisitId(event) !== null
      );

      params.deleteDialog.open(deletableEvents);
    },
    [getDeletableVisitId, params.deleteDialog]
  );

  const handlePatientArrivalChange = useCallback(
    (event: CalendarEvent, patientArrived: boolean) => {
      const visitId = getMutableVisitId(event);
      if (!visitId || !event.patientId) {
        return;
      }

      params.updateVisitMutation.mutate(
        {
          visitId,
          patientId: event.patientId,
          body: {
            patientArrived
          }
        },
        {
          onSuccess: () => {
            toast.success(
              patientArrived
                ? params.t('reservations.patientArrivalToast.arrived')
                : params.t('reservations.patientArrivalToast.notArrived')
            );
          }
        }
      );
    },
    [getMutableVisitId, params.t, params.updateVisitMutation]
  );

  const handleShowDetails = useCallback(
    (event: CalendarEvent) => {
      navigateToEventVisit(event);
    },
    [navigateToEventVisit]
  );

  const handleViewPatientPress = useCallback(
    (event: CalendarEvent) => {
      const target = getPatientRouteTarget(event);
      if (!target) {
        return;
      }

      params.navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId }
      });
    },
    [getPatientRouteTarget, params.navigate]
  );

  const handlePayInvoicePress = useCallback(
    async (event: CalendarEvent) => {
      if (!event.invoiceId) {
        return;
      }
      if (isOptimisticInvoiceId(event.invoiceId)) {
        return;
      }
      if (event.invoiceStatus === 'paid') {
        return;
      }

      try {
        const invoice = await invoiceFunctions.getInvoice(event.invoiceId);
        params.paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
    [params.paymentDialog]
  );

  return {
    handleSelectedDateChange,
    handleCalendarViewChange,
    handleTimeSlotWithDoctorPress,
    handleTimeSlotRangeWithDoctorSelect,
    handleEventPress,
    handleEventDrop,
    handleEventResize,
    handleEventDoctorChange,
    executeDeleteVisits,
    getDeletableVisitId,
    handlePatientArrivalChange,
    handleShowDetails,
    handleViewPatientPress,
    handlePayInvoicePress,
    createVisitFromCalendarSlot
  };
}

export type ReservationsCalendarViewState = ReservationsCalendarView;
