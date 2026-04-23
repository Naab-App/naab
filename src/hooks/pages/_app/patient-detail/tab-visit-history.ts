import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays
} from '@/@types/common/big-calendar';
import type { InvoiceListItem } from '@/lib/convex/api';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { functions as invoicesFunctions } from '@/lib/convex/data/requests/invoices';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDeleteDialogState } from '@/hooks/common/delete-dialog-state';
import { useSession } from '@/hooks/common/session';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  getApiErrorMessage,
  handleApiError
} from '@/utils/common/handle-api-error';
import {
  isVisitLate,
  mapVisitCalendarColor
} from '@/utils/common/visit-status';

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
  const pendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.selection
  );
  const setPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.setSelection
  );
  const storedPreferences = useUserPreferencesStore((state) => state.calendar);
  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;

  const dentistsSummaryQuery = dentistsHooks.useGetDentistsSummary({
    page: 1,
    limit: 100
  });
  const branchesQuery = branchesHooks.useGetBranches({
    limit: 100,
    isActive: true
  });
  const patientDentistsQuery = patientsHooks.useGetPatientDentists(patientId, {
    staleWhileRevalidate: true
  });
  const visitsQuery = visitsHooks.useGetVisits({ patientId });

  const dentistOptions = useMemo(
    () => dentistsSummaryQuery.data?.data ?? [],
    [dentistsSummaryQuery.data?.data]
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );

  const defaultDentistId = useMemo(() => {
    if (!currentUserId) return dentistOptions[0]?.id ?? null;

    return (
      dentistOptions.find((dentist) => dentist.userId === currentUserId)?.id ??
      dentistOptions[0]?.id ??
      null
    );
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useMemo(() => {
    if (!branchOptions.length) return null;
    const mainBranch = branchOptions.find((branch) => branch.isMain);

    return mainBranch?.id ?? branchOptions[0]?.id ?? null;
  }, [branchOptions]);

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
      handleApiError(error);
    }
  });

  const updateVisitMutation = visitsHooks.useUpdateVisit({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const deleteVisitMutation = visitsHooks.useDeleteVisit({
    onError: (error) => {
      handleApiError(error);
    }
  });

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
        color: doctor.color ?? generateDoctorColor(index)
      });
      usersMap.set(doctor.id, {
        id: doctor.id,
        name,
        picturePath: avatar
      });
    });

    const visits = visitsQuery.data?.data ?? [];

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
        color: summaryDentist?.color ?? generateDoctorColor(doctorsMap.size)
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
        const user = usersMap.get(visit.dentistId) ?? fallbackUser;
        const startDate = visit.scheduledAt as string;
        const endDate =
          visit.endTime ??
          addMinutes(
            new Date(startDate),
            DEFAULT_VISIT_DURATION_MINUTES
          ).toISOString();

        const hasPatientArrived = Boolean(visit.patientArrivedAt);
        const late = !hasPatientArrived && isVisitLate(visit.lateByMinutes);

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
            visit.patientArrivedAt ?? null
          ),
          user,
          patientId: visit.patientId,
          dentistId: visit.dentistId,
          visitId: visit.id,
          status: visit.status,
          invoiceId: visit.invoiceId ?? null,
          invoiceStatus: visit.invoiceStatus ?? null,
          isReadOnly: false,
          readOnlyReasons: [],
          isLate: late,
          lateByMinutes: visit.lateByMinutes ?? null,
          patientArrivedAt: visit.patientArrivedAt ?? null
        };
      });

    return {
      doctors: Array.from(doctorsMap.values()),
      users: Array.from(usersMap.values()),
      events: visitEvents
    };
  }, [
    fallbackPatientName,
    patientDentistsQuery.data,
    visitsQuery.data,
    dentistOptions,
    t
  ]);

  useEffect(() => {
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
  }, [clearPendingVisitCreateSelection, events, pendingVisitCreateSelection]);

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

      const toDoctor = doctors.find((doctor) => doctor.id === newDoctorId);
      if (!toDoctor) return;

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
    [doctors, updateVisitMutation, t]
  );

  const createVisitFromSlot = useCallback(
    (date: Date, _hour: number, _minute: number, doctorId?: string) => {
      const branchId = defaultBranchId;
      const resolvedDentistId = doctorId ?? defaultDentistId;
      if (!branchId || !resolvedDentistId) return;

      const requestedStart = new Date(date);
      const requestedEnd = addMinutes(
        requestedStart,
        DEFAULT_VISIT_DURATION_MINUTES
      );

      createVisitMutation.mutate({
        patientId,
        dentistId: resolvedDentistId,
        branchId,
        scheduledAt: requestedStart.toISOString(),
        endTime: requestedEnd.toISOString()
      });
    },
    [patientId, defaultBranchId, defaultDentistId, createVisitMutation]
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

      setPendingVisitCreateSelection({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        dentistId: resolvedDentistId
      });

      createVisitMutation.mutate({
        patientId,
        dentistId: resolvedDentistId,
        branchId,
        scheduledAt: startDate.toISOString(),
        endTime: endDate.toISOString()
      });
    },
    [
      createVisitMutation,
      defaultBranchId,
      defaultDentistId,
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

      updateVisitMutation.mutate(
        {
          visitId: String(event.visitId),
          patientId: event.patientId,
          body: {
            patientArrivedAt: patientArrived ? new Date().toISOString() : null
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
    [t, updateVisitMutation]
  );

  const executeDeleteVisits = useCallback(
    (events: CalendarEvent[]) => {
      events.forEach((event) => {
        if (!event.visitId || !event.patientId) return;

        deleteVisitMutation.mutate({
          visitId: String(event.visitId),
          patientId: event.patientId
        });
      });
    },
    [deleteVisitMutation]
  );

  const deleteDialog = useDeleteDialogState(executeDeleteVisits);

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter((event) => {
        if (event.isReadOnly) return false;

        return Boolean(event.visitId && event.patientId);
      });

      deleteDialog.open(deletableEvents);
    },
    [deleteDialog.open]
  );

  const handlePayInvoicePress = useCallback(
    async (event: CalendarEvent) => {
      if (!event.invoiceId) return;
      if (
        event.invoiceStatus === 'paid' ||
        event.invoiceStatus === 'cancelled'
      ) {
        return;
      }

      try {
        const invoice = await invoicesFunctions.getInvoice(event.invoiceId);
        paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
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
    handlePatientArrivalChange,
    handleEventsDelete,
    deleteVisitDialog: {
      isOpen: deleteDialog.isOpen,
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
