import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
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
import {
  isOptimisticVisit,
  hooks as visitsHooks
} from '@/lib/convex/data/visits';
import { getErrorMessage, handleError } from '@/lib/errors';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDefaultBranchId } from '@/hooks/common/default-branch';
import { useDeleteDialogState } from '@/hooks/common/delete-dialog-state';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  isVisitLate,
  mapVisitCalendarColor
} from '@/utils/common/visit-status';
import {
  executeBulkVisitDeletes,
  showBulkVisitDeleteToasts
} from '@/utils/common/bulk-visit-delete';
import { preparePatientVisitHighlight } from '@/utils/core/notifications/patient-visit-highlight';

const DOCTOR_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#be185d',
  '#16a34a',
  '#ea580c',
  '#2563eb'
];

const DEFAULT_VISIT_DURATION_MINUTES = 15;

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

export function useTabVisitHistory(
  patientId: string,
  fallbackPatientName?: string
) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const paymentDialog = usePaymentDialog();
  const clearPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.clearSelection
  );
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
      clearPendingVisitCreateSelection();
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

  const { doctors, users, events } = useMemo(() => {
    const resolvedFallbackPatientName =
      fallbackPatientName?.trim() ||
      t('patientDetail.visitHistory.unknownPatient', 'Patient');
    const fallbackDentist = t(
      'patientDetail.visitHistory.unknownDentist',
      'Dentist'
    );
    const doctorsData = patientDentistsQuery.data ?? [];
    const allDentists = dentistOptions;

    const doctorsMap = new Map<string, CalendarDoctor>();
    const usersMap = new Map<string, CalendarUser>();

    doctorsData.forEach((doctor, index) => {
      const name = doctor.user?.name?.trim() || fallbackDentist;
      const avatar = doctor.user?.image ?? null;

      doctorsMap.set(doctor.id, {
        id: doctor.id,
        name,
        avatar,
        specialty: doctor.specialization ?? '',
        color: doctor.color ?? generateDoctorColor(index),
        isArchived: doctor.isArchived === true
      });
      usersMap.set(doctor.id, {
        id: doctor.id,
        name,
        picturePath: avatar
      });
    });

    const rawVisits = visitsQuery.data?.data ?? [];
    const scopeOwnOnly =
      visitsTreatmentPlansPermissions.canViewOwnScope &&
      !visitsTreatmentPlansPermissions.canViewAllScope &&
      permissions.dentistId;
    const visits = scopeOwnOnly
      ? rawVisits.filter((v) => v.dentistId === permissions.dentistId)
      : rawVisits;

    visits.forEach((visit) => {
      if (doctorsMap.has(visit.dentistId)) return;
      const summaryDentist = allDentists.find(
        (dentist) => dentist.id === visit.dentistId
      );
      const name =
        summaryDentist?.user?.name?.trim() ||
        visit.dentistName ||
        fallbackDentist;
      const avatar = summaryDentist?.user?.image ?? null;

      doctorsMap.set(visit.dentistId, {
        id: visit.dentistId,
        name,
        avatar,
        specialty: summaryDentist?.specialization ?? '',
        color: summaryDentist?.color ?? generateDoctorColor(doctorsMap.size),
        isArchived:
          summaryDentist?.isArchived === true ||
          visit.isDentistArchived === true
      });
      usersMap.set(visit.dentistId, {
        id: visit.dentistId,
        name,
        picturePath: avatar
      });
    });

    const fallbackUser: CalendarUser = {
      id: 'unknown',
      name: fallbackDentist,
      picturePath: null
    };

    const visitEvents: CalendarEvent[] = visits
      .filter((visit) => !!visit.scheduledAt)
      .map((visit) => {
        const isOptimistic = isOptimisticVisit(visit);
        const invoiceId = isOptimisticInvoiceId(visit.invoiceId)
          ? null
          : (visit.invoiceId ?? null);
        const user = usersMap.get(visit.dentistId) ?? fallbackUser;
        const startDate = visit.scheduledAt as string;
        const endDate =
          visit.endTime ??
          addMinutes(
            new Date(startDate),
            DEFAULT_VISIT_DURATION_MINUTES
          ).toISOString();

        const patientArrived = visit.patientArrived ?? !!visit.patientArrivedAt;
        const late = !patientArrived && isVisitLate(visit.lateByMinutes);

        return {
          id: visit.id,
          title: visit.title ?? null,
          patientName: resolvedFallbackPatientName,
          description: visit.notes ?? '',
          startDate,
          endDate,
          color: mapVisitCalendarColor(
            visit.status,
            visit.lateByMinutes ?? null,
            patientArrived
          ),
          user,
          patientId: visit.patientId,
          dentistId: visit.dentistId,
          visitId: isOptimistic ? null : visit.id,
          status: visit.status,
          invoiceId,
          invoiceStatus: visit.invoiceStatus ?? null,
          isReadOnly:
            isOptimistic ||
            !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
              visit.dentistId
            ),
          readOnlyReasons: [],
          isLate: late,
          lateByMinutes: visit.lateByMinutes ?? null,
          patientArrived,
          patientArrivedAt: visit.patientArrivedAt ?? null
        };
      });

    return {
      doctors:
        scopeOwnOnly && permissions.dentistId
          ? Array.from(doctorsMap.values()).filter(
              (d) => d.id === permissions.dentistId
            )
          : Array.from(doctorsMap.values()),
      users:
        scopeOwnOnly && permissions.dentistId
          ? Array.from(usersMap.values()).filter(
              (u) => u.id === permissions.dentistId
            )
          : Array.from(usersMap.values()),
      events: visitEvents
    };
  }, [
    visitsTreatmentPlansPermissions,
    fallbackPatientName,
    patientDentistsQuery.data,
    permissions.dentistId,
    visitsQuery.data,
    dentistOptions,
    t
  ]);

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

      const hasMatchingEvent = events.some((event) => {
        if (
          pendingVisitCreateSelection.dentistId &&
          event.dentistId !== pendingVisitCreateSelection.dentistId
        ) {
          return false;
        }

        return (
          event.startDate === pendingVisitCreateSelection.startDate &&
          event.endDate === pendingVisitCreateSelection.endDate
        );
      });

      if (hasMatchingEvent) {
        clearPendingVisitCreateSelection();
      }
    };

    clearMatchedSelection();

    return usePendingVisitCreateStore.subscribe(clearMatchedSelection);
  }, [clearPendingVisitCreateSelection, events]);

  const handleEventDrop = useCallback(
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

  const handleEventResize = useCallback(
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

  const createVisitFromSlot = useCallback(
    (date: Date, _hour: number, _minute: number, doctorId?: string) => {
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

      const requestedStart = new Date(date);
      const requestedEnd = addMinutes(
        requestedStart,
        DEFAULT_VISIT_DURATION_MINUTES
      );

      const selectedDentist = activeDentistOptions.find(
        (dentist) => dentist.id === resolvedDentistId
      );

      createVisitMutation.mutate({
        patientId,
        dentistId: resolvedDentistId,
        branchId,
        scheduledAt: requestedStart.toISOString(),
        endTime: requestedEnd.toISOString(),
        optimisticContext: {
          patientName: fallbackPatientName?.trim() ?? '',
          dentistName: selectedDentist?.user?.name ?? ''
        }
      });
    },
    [
      visitsTreatmentPlansPermissions,
      canSelectDentist,
      patientId,
      defaultBranchId,
      defaultDentistId,
      activeDentistOptions,
      fallbackPatientName,
      createVisitMutation
    ]
  );

  const handleTimeSlotPress = useCallback(
    (date: Date, hour: number, minute: number) => {
      createVisitFromSlot(date, hour, minute);
    },
    [createVisitFromSlot]
  );

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, hour: number, minute: number, doctorId: string) => {
      createVisitFromSlot(date, hour, minute, doctorId);
    },
    [createVisitFromSlot]
  );

  const createVisitFromRange = useCallback(
    (startDate: Date, endDate: Date, doctorId?: string) => {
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

      setPendingVisitCreateSelection({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        dentistId: resolvedDentistId
      });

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

  const handleTimeSlotRangeSelect = useCallback(
    (startDate: Date, endDate: Date) => {
      createVisitFromRange(startDate, endDate);
    },
    [createVisitFromRange]
  );

  const handleTimeSlotRangeWithDoctorSelect = useCallback(
    (startDate: Date, endDate: Date, doctorId: string) => {
      createVisitFromRange(startDate, endDate, doctorId);
    },
    [createVisitFromRange]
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
    async (events: CalendarEvent[]) => {
      const targets = events.flatMap((event) => {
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

  return {
    events,
    users,
    doctors,
    view,
    rangeDays,
    selectedDate,
    setView,
    setRangeDays,
    setSelectedDate,
    handleEventDrop,
    handleEventResize,
    handleEventDoctorChange,
    canCreateInDoctorColumn,
    handlePatientArrivalChange,
    handleEventsDelete,
    deleteVisitDialog: {
      isOpen: deleteDialog.isOpen,
      isConfirming: deleteDialog.isConfirming,
      events: deleteDialog.items,
      closeDialog: deleteDialog.close,
      confirmDelete: deleteDialog.confirm
    },
    handleTimeSlotPress,
    handleTimeSlotRangeSelect,
    handleTimeSlotWithDoctorPress,
    handleTimeSlotRangeWithDoctorSelect,
    handleShowDetails,
    handleViewPatientPress,
    handlePayInvoicePress,
    isLoading: visitsQuery.isLoading
  };
}

export type TabVisitHistoryHook = ReturnType<typeof useTabVisitHistory>;
