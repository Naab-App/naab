import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BigCalendarProps,
  CalendarEvent,
  CalendarView,
  RangeDays
} from '@/@types/common/big-calendar';
import { invoiceFunctions } from '@/lib/convex/client-functions';
import { useSession } from '@/lib/convex/data/auth';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticInvoiceId } from '@/lib/convex/data/invoices/optimistics';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { getErrorMessage, handleError } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { useDeleteDialogState } from '@/hooks/common/delete-dialog-state';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { buildTabVisitHistoryCalendarData } from '@/hooks/pages/_app/patient-detail/tab-visit-history-calendar-data';
import { TAB_VISIT_HISTORY_DEFAULT_DURATION_MINUTES } from '@/hooks/pages/_app/patient-detail/tab-visit-history.constants';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  executeBulkVisitDeletes,
  showBulkVisitDeleteToasts
} from '@/utils/common/bulk-visit-delete';
import { hasPendingVisitCreateMatchingEvent } from '@/utils/common/pending-visit-create-calendar';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

export function useTabVisitHistory(
  patientId: string,
  fallbackPatientName?: string
) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const paymentDialog = usePaymentDialog();
  const setPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.setSelection
  );
  const storedPreferences = useUserPreferencesStore((state) => state.calendar);
  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const dentistsSummaryQuery = dentistsHooks.useGetDentistsSummary({
    page: 1,
    limit: 100
  });
  const branchesQuery = branchesHooks.useGetBranches({
    limit: 100,
    isActive: true
  });
  const patientDentistsQuery = patientsHooks.useGetPatientDentists(patientId);
  const visitsQuery = visitsHooks.useGetVisits({ patientId });

  const dentistOptions = useMemo(
    () => dentistsSummaryQuery.data?.data ?? [],
    [dentistsSummaryQuery.data?.data]
  );
  const activeDentistOptions = useMemo(
    () => dentistOptions.filter((dentist) => dentist.isArchived !== true),
    [dentistOptions]
  );
  const selectableDentistIds = useMemo(
    () => new Set<string>(activeDentistOptions.map((dentist) => dentist.id)),
    [activeDentistOptions]
  );
  const canSelectDentist = useCallback(
    (dentistId: string | null | undefined) =>
      !!dentistId && selectableDentistIds.has(dentistId),
    [selectableDentistIds]
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );

  const defaultDentistId = useMemo(() => {
    if (!currentUserId) return activeDentistOptions[0]?.id ?? null;

    return (
      activeDentistOptions.find((dentist) => dentist.userId === currentUserId)
        ?.id ??
      activeDentistOptions[0]?.id ??
      null
    );
  }, [currentUserId, activeDentistOptions]);

  const defaultBranchId = useDefaultBranchId(branchOptions) ?? null;

  const createVisitMutation = visitsHooks.useCreateVisit({
    onSuccess: () => {
      toast.success(
        t(
          'patientDetail.visitHistory.visitCreated',
          'Visit created successfully'
        )
      );
    },
    onError: (error) => {
      setPendingVisitCreateSelection(null);
      handleError(error);
    }
  });

  const updateVisitMutation = visitsHooks.useUpdateVisit({
    onError: (error) => {
      handleError(error);
    }
  });

  const deleteVisitMutation = visitsHooks.useDeleteVisit();

  const [view, setView] = useState<CalendarView>(storedPreferences.view);
  const [rangeDays, setRangeDays] = useState<RangeDays>(
    storedPreferences.rangeDays
  );
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const calendarLabels = useMemo(
    () => ({
      unknownPatient: t(
        'patientDetail.visitHistory.unknownPatient',
        'Patient'
      ),
      unknownDentist: t(
        'patientDetail.visitHistory.unknownDentist',
        'Dentist'
      )
    }),
    [t]
  );

  const { doctors, users, events } = useMemo(
    () =>
      buildTabVisitHistoryCalendarData({
        fallbackPatientName,
        patientDentists: patientDentistsQuery.data ?? [],
        dentistOptions,
        visits: visitsQuery.data?.data ?? [],
        ownScopeDentistId: permissions.dentistId,
        visitsTreatmentPlansPermissions,
        labels: calendarLabels
      }),
    [
      visitsTreatmentPlansPermissions,
      fallbackPatientName,
      patientDentistsQuery.data,
      permissions.dentistId,
      visitsQuery.data,
      dentistOptions,
      calendarLabels
    ]
  );

  const canCreateInDoctorColumn = useCallback(
    (doctorId: string) =>
      canSelectDentist(doctorId) &&
      visitsTreatmentPlansPermissions.canCreateEditForDentist(doctorId),
    [canSelectDentist, visitsTreatmentPlansPermissions]
  );

  useEffect(() => {
    const clearMatchedSelection = () => {
      const pendingVisitCreateSelection =
        usePendingVisitCreateStore.getState().selection;
      if (!pendingVisitCreateSelection) {
        return;
      }

      if (
        hasPendingVisitCreateMatchingEvent(events, pendingVisitCreateSelection)
      ) {
        setPendingVisitCreateSelection(null);
      }
    };

    clearMatchedSelection();

    return usePendingVisitCreateStore.subscribe(clearMatchedSelection);
  }, [setPendingVisitCreateSelection, events]);

  const handleEventScheduleChange = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;

      updateVisitMutation.mutate({
        visitId: event.visitId,
        body: {
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
      });
    },
    [updateVisitMutation]
  );

  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;
      if (
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          event.dentistId
        )
      )
        return;
      if (
        newDoctorId !== event.dentistId &&
        !visitsTreatmentPlansPermissions.canChangeAssignedDentist
      ) {
        return;
      }

      const toDoctor = doctors.find((doctor) => doctor.id === newDoctorId);
      if (!toDoctor || toDoctor.isArchived === true) return;
      if (!canSelectDentist(newDoctorId)) return;
      if (
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(newDoctorId)
      )
        return;

      updateVisitMutation.mutate({
        visitId: event.visitId,
        body: {
          dentistId: newDoctorId,
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
      });
    },
    [
      canSelectDentist,
      visitsTreatmentPlansPermissions,
      doctors,
      updateVisitMutation
    ]
  );

  const createVisit = useCallback(
    (
      startDate: Date,
      endDate: Date,
      doctorId?: string,
      options?: { trackPendingSelection?: boolean }
    ) => {
      const branchId = defaultBranchId;
      const resolvedDentistId = doctorId ?? defaultDentistId;
      if (!branchId || !resolvedDentistId) return;
      if (!canSelectDentist(resolvedDentistId)) return;
      if (
        !visitsTreatmentPlansPermissions.canCreateEditForDentist(
          resolvedDentistId
        )
      )
        return;

      if (options?.trackPendingSelection) {
        setPendingVisitCreateSelection({
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          dentistId: resolvedDentistId
        });
      }

      const selectedDentist = activeDentistOptions.find(
        (dentist) => dentist.id === resolvedDentistId
      );

      createVisitMutation.mutate({
        patientId,
        dentistId: resolvedDentistId,
        branchId,
        scheduledAt: startDate.toISOString(),
        endTime: endDate.toISOString(),
        optimisticContext: {
          patientName: fallbackPatientName?.trim() ?? '',
          dentistName: selectedDentist?.user?.name ?? ''
        }
      });
    },
    [
      visitsTreatmentPlansPermissions,
      canSelectDentist,
      activeDentistOptions,
      createVisitMutation,
      defaultBranchId,
      defaultDentistId,
      fallbackPatientName,
      patientId,
      setPendingVisitCreateSelection
    ]
  );

  const handleShowDetails = useCallback(
    (event: CalendarEvent) => {
      if (!event.visitId) return;

      preparePatientVisitHighlight(event.visitId);
      navigate({
        to: '/patients/$patientId',
        params: { patientId },
        search: { tab: 'teeth-diagram', visitId: event.visitId }
      });
    },
    [navigate, patientId]
  );

  const handlePatientArrivalChange = useCallback(
    (event: CalendarEvent, patientArrived: boolean) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;
      if (
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          event.dentistId
        )
      )
        return;

      updateVisitMutation.mutate(
        {
          visitId: String(event.visitId),
          patientId: event.patientId,
          body: {
            patientArrived
          }
        },
        {
          onSuccess: () => {
            toast.success(
              patientArrived
                ? t('reservations.patientArrivalToast.arrived')
                : t('reservations.patientArrivalToast.notArrived')
            );
          }
        }
      );
    },
    [visitsTreatmentPlansPermissions, t, updateVisitMutation]
  );

  const executeDeleteVisits = useCallback(
    async (eventsToDelete: CalendarEvent[]) => {
      const targets = eventsToDelete.flatMap((event) => {
        if (!event.visitId || !event.patientId) {
          return [];
        }
        if (
          !visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
            event.dentistId
          )
        ) {
          return [];
        }

        return [
          {
            visitId: String(event.visitId),
            patientId: event.patientId
          }
        ];
      });

      const result = await executeBulkVisitDeletes(targets, (target) =>
        deleteVisitMutation.mutateAsync(target)
      );
      showBulkVisitDeleteToasts(t, result);
    },
    [deleteVisitMutation.mutateAsync, t, visitsTreatmentPlansPermissions]
  );

  const deleteDialog = useDeleteDialogState(executeDeleteVisits);

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter((event) => {
        if (event.isReadOnly) return false;

        return (
          !!event.visitId &&
          !!event.patientId &&
          visitsTreatmentPlansPermissions.canDeleteVisitForDentist(
            event.dentistId
          )
        );
      });

      deleteDialog.open(deletableEvents);
    },
    [visitsTreatmentPlansPermissions, deleteDialog.open]
  );

  const handlePayInvoicePress = useCallback(
    async (event: CalendarEvent) => {
      if (!event.invoiceId) return;
      if (isOptimisticInvoiceId(event.invoiceId)) return;
      if (event.invoiceStatus === 'paid') {
        return;
      }

      try {
        const invoice = await invoiceFunctions.getInvoice(event.invoiceId);
        paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
    [paymentDialog]
  );

  const handleViewPatientPress = useCallback(() => {
    navigate({
      to: '/patients/$patientId',
      params: { patientId },
      search: { tab: 'patient-information' }
    });
  }, [navigate, patientId]);

  const { isMobile } = useBreakpoint();

  const bigCalendarProps = useMemo(
    (): Omit<BigCalendarProps, 'isFullScreen' | 'onFullScreenToggle'> => ({
      events,
      users,
      doctors,
      view,
      rangeDays,
      selectedDate,
      onViewChange: setView,
      onRangeDaysChange: setRangeDays,
      onSelectedDateChange: setSelectedDate,
      onEventDrop: handleEventScheduleChange,
      onEventResize: handleEventScheduleChange,
      onEventDoctorChange: handleEventDoctorChange,
      canCreateInDoctorColumn,
      onTimeSlotPress: (date) => {
        const start = new Date(date);
        createVisit(
          start,
          addMinutes(start, TAB_VISIT_HISTORY_DEFAULT_DURATION_MINUTES)
        );
      },
      onTimeSlotRangeSelect: (startDate, endDate) => {
        createVisit(startDate, endDate, undefined, {
          trackPendingSelection: true
        });
      },
      onTimeSlotWithDoctorPress: (date, _hour, _minute, doctorId) => {
        const start = new Date(date);
        createVisit(
          start,
          addMinutes(start, TAB_VISIT_HISTORY_DEFAULT_DURATION_MINUTES),
          doctorId
        );
      },
      onTimeSlotRangeWithDoctorSelect: (startDate, endDate, doctorId) => {
        createVisit(startDate, endDate, doctorId, {
          trackPendingSelection: true
        });
      },
      renderers: {
        doctorViewEmptyState: {
          title: t('patientDetail.visitHistory.noVisits'),
          description: t('patientDetail.visitHistory.noVisitsDescription')
        }
      },
      onEventPress: handleShowDetails,
      onPatientArrivalChange: handlePatientArrivalChange,
      onEventsDelete: handleEventsDelete,
      onShowDetails: handleShowDetails,
      onViewPatientPress: handleViewPatientPress,
      onPayInvoicePress: handlePayInvoicePress,
      showFullScreenButton: true,
      showCountSection: !isMobile,
      patientsCount: 1
    }),
    [
      events,
      users,
      doctors,
      view,
      rangeDays,
      selectedDate,
      handleEventScheduleChange,
      handleEventDoctorChange,
      canCreateInDoctorColumn,
      createVisit,
      t,
      handleShowDetails,
      handlePatientArrivalChange,
      handleEventsDelete,
      handleViewPatientPress,
      handlePayInvoicePress,
      isMobile
    ]
  );

  return {
    bigCalendarProps,
    deleteVisitDialog: {
      isOpen: deleteDialog.isOpen,
      isConfirming: deleteDialog.isConfirming,
      events: deleteDialog.items,
      closeDialog: deleteDialog.close,
      confirmDelete: deleteDialog.confirm
    },
    isLoading: visitsQuery.isLoading
  };
}

export type TabVisitHistoryHook = ReturnType<typeof useTabVisitHistory>;
