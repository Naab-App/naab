import { useCallback } from 'react';
import type { CalendarDoctor, CalendarEvent } from '@/@types/common/big-calendar';
import { getInvoice } from '@/lib/convex/client-functions';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import type { UpdateVisitRequest } from '@/lib/convex/data/visits';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { getErrorMessage } from '@/lib/errors';
import type { useNavigate } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import { useDeleteDialogState } from '@/hooks/common/delete-dialog-state';
import type { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { openCreateVisitWithValidation } from '@/stores/dialogs/selectors';
import type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';
import { useDialogsStore } from '@/stores/dialogs/store';
import {
  executeBulkVisitDeletes,
  showBulkVisitDeleteToasts
} from '@/utils/common/bulk-visit-delete';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

interface UseReservationsCalendarEventHandlersOptions {
  doctors: CalendarDoctor[];
  navigate: ReturnType<typeof useNavigate>;
  t: TFunction;
  visitsTreatmentPlansPermissions: ReturnType<
    typeof useVisitsTreatmentPlansPermissions
  >;
  canCreateVisitForDentist: (targetDentistId: string) => boolean;
  setPendingVisitCreateSelection: (selection: {
    startDate: string;
    endDate: string;
    dentistId: string;
  }) => void;
  clearPendingVisitCreateSelection: () => void;
  updateVisitMutation: ReturnType<typeof visitsHooks.useUpdateVisit>;
  deleteVisitMutation: ReturnType<typeof visitsHooks.useDeleteVisit>;
}

export function useReservationsCalendarEventHandlers(
  options: UseReservationsCalendarEventHandlersOptions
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
        !options.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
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
        !options.visitsTreatmentPlansPermissions.canChangeAssignedDentist
      ) {
        return null;
      }

      if (
        targetDentistIds.some(
          (targetDentistId) =>
            !!targetDentistId &&
            !options.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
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
    [options.visitsTreatmentPlansPermissions]
  );

  const getDeletableVisitId = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) {
        return null;
      }
      if (
        !options.visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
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
    [options.visitsTreatmentPlansPermissions]
  );

  const updateVisit = useCallback(
    (
      event: CalendarEvent,
      update: UpdateVisitRequest,
      handlerOptions?: { targetDentistIds?: Array<string | null | undefined> }
    ) => {
      const visitId = getMutableVisitId(event, handlerOptions?.targetDentistIds);
      if (!visitId || !event.patientId) {
        return;
      }

      options.updateVisitMutation.mutate({
        visitId,
        patientId: event.patientId,
        body: update
      });
    },
    [getMutableVisitId, options.updateVisitMutation]
  );

  const navigateToEventVisit = useCallback(
    (event: CalendarEvent) => {
      const target = getEventRouteTarget(event);
      if (!target) {
        return;
      }

      preparePatientVisitHighlight(target.visitId);
      options.navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId },
        search: { tab: 'teeth-diagram', visitId: target.visitId }
      });
    },
    [getEventRouteTarget, options.navigate]
  );

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, _hour: number, _minute: number, doctorId: string) => {
      const canCreateForSelectedDoctor =
        options.canCreateVisitForDentist(doctorId);
      if (!canCreateForSelectedDoctor) {
        return;
      }
      const requestedStart = new Date(date);
      void openCreateVisitWithValidation(
        options.t,
        {
          date: requestedStart,
          hour: requestedStart.getHours(),
          minute: requestedStart.getMinutes(),
          dentistId: doctorId
        } as CreateVisitDialogOpenOptions,
        { canCreateVisit: canCreateForSelectedDoctor }
      );
    },
    [options.canCreateVisitForDentist, options.t]
  );

  const handleTimeSlotRangeWithDoctorSelect = useCallback(
    async (startDate: Date, endDate: Date, doctorId: string) => {
      const canCreateForSelectedDoctor =
        options.canCreateVisitForDentist(doctorId);
      if (!canCreateForSelectedDoctor) {
        return;
      }
      options.setPendingVisitCreateSelection({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        dentistId: doctorId
      });

      const didOpenCreateVisit = await openCreateVisitWithValidation(
        options.t,
        {
          date: startDate,
          hour: startDate.getHours(),
          minute: startDate.getMinutes(),
          endDate,
          dentistId: doctorId
        } as CreateVisitDialogOpenOptions,
        { canCreateVisit: canCreateForSelectedDoctor }
      );

      if (!didOpenCreateVisit) {
        options.clearPendingVisitCreateSelection();
      }
    },
    [
      options.canCreateVisitForDentist,
      options.clearPendingVisitCreateSelection,
      options.setPendingVisitCreateSelection,
      options.t
    ]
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
      const toDoctor = options.doctors.find((d) => d.id === newDoctorId);
      if (!toDoctor) return;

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
    [options.doctors, updateVisit]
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
        options.deleteVisitMutation.mutateAsync(target)
      );
      showBulkVisitDeleteToasts(options.t, result);
    },
    [getDeletableVisitId, options.deleteVisitMutation.mutateAsync, options.t]
  );

  const deleteDialog = useDeleteDialogState(executeDeleteVisits);

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter(
        (event) => getDeletableVisitId(event) !== null
      );

      deleteDialog.open(deletableEvents);
    },
    [deleteDialog.open, getDeletableVisitId]
  );

  const handlePatientArrivalChange = useCallback(
    (event: CalendarEvent, patientArrived: boolean) => {
      const visitId = getMutableVisitId(event);
      if (!visitId || !event.patientId) return;

      options.updateVisitMutation.mutate(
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
                ? options.t('reservations.patientArrivalToast.arrived')
                : options.t('reservations.patientArrivalToast.notArrived')
            );
          }
        }
      );
    },
    [getMutableVisitId, options.t, options.updateVisitMutation]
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
      if (!target) return;

      options.navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId }
      });
    },
    [getPatientRouteTarget, options.navigate]
  );

  const handlePayInvoicePress = useCallback(async (event: CalendarEvent) => {
    if (!event.invoiceId) return;
    if (isOptimisticInvoiceId(event.invoiceId)) return;
    if (event.invoiceStatus === 'paid') {
      return;
    }

    try {
      const invoice = await getInvoice(event.invoiceId);
      const shouldOpenOnSuccessStep = invoice.status === 'paid';
      useDialogsStore.getState().open('payment', {
        invoice: invoice as never,
        defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
        source: 'sales',
        visitDetails: null
      });
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, []);

  return {
    handleTimeSlotWithDoctorPress,
    handleTimeSlotRangeWithDoctorSelect,
    handleEventPress,
    handlePatientArrivalChange,
    handleShowDetails,
    handleViewPatientPress,
    handlePayInvoicePress,
    handleEventDrop,
    handleEventResize,
    handleEventDoctorChange,
    handleEventsDelete,
    deleteDialog
  };
}
