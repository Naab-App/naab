import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { DentistListResponse } from '@/api/dentists/types';
import type { InvoiceListItem } from '@/api/invoices/types';
import type { VisitListResponse } from '@/api/visits/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { addMinutes, startOfDay } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useDeleteDialogState } from '@/hooks/common/use-delete-dialog-state';
import { usePermissions } from '@/hooks/common/use-permissions';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { openCreateVisitWithValidation } from '@/stores/dialogs/selectors';
import type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { filterEventsByView } from '@/utils/common/big-calendar';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { getSystemTimeZone } from '@/utils/common/time-zone';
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
const DEFAULT_VISIT_DURATION_MINUTES = 30;

function buildMustIncludeParam(ids: Array<string | null | undefined>): string {
  const uniqueSortedIds = Array.from(
    new Set(ids.filter((id): id is string => Boolean(id)))
  ).sort();

  return uniqueSortedIds.join(',');
}

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

type ApiDentist = DentistListResponse['data'][number];
type ApiVisit = VisitListResponse['data'][number];

function transformDentistToCalendarDoctor(
  dentist: ApiDentist,
  index: number
): CalendarDoctor {
  return {
    id: dentist.id,
    name: dentist.user?.name ?? 'Unknown',
    avatar: dentist.user?.image ?? null,
    specialty: dentist.specialization ?? '',
    color: dentist.color ?? generateDoctorColor(index)
  };
}

function transformVisitToCalendarEvent(
  visit: ApiVisit,
  isReadOnly = false
): CalendarEvent {
  const patientName = visit.title ?? 'Unknown Patient';
  const hasPatientArrived = Boolean(visit.patientArrivedAt);
  const late = !hasPatientArrived && isVisitLate(visit.lateByMinutes);
  const startDate = visit.scheduledAt ?? new Date().toISOString();
  const endDate =
    visit.endTime ??
    addMinutes(
      new Date(startDate),
      DEFAULT_VISIT_DURATION_MINUTES
    ).toISOString();

  return {
    id: visit.id,
    title: visit.title ?? null,
    startDate,
    endDate,
    patientName,
    color: mapVisitCalendarColor(
      visit.status,
      visit.lateByMinutes ?? null,
      visit.patientArrivedAt ?? null
    ),
    description: visit.notes ?? '',
    dentistId: visit.dentistId,
    patientId: visit.patientId,
    visitId: visit.id,
    user: {
      id: visit.dentistId,
      name: visit.dentistName ?? '',
      picturePath: null
    },
    invoiceId: visit.invoiceId ?? null,
    invoiceStatus: visit.invoiceStatus ?? null,
    isReadOnly,
    readOnlyReasons: [],
    isLate: late,
    lateByMinutes: visit.lateByMinutes ?? null,
    patientArrivedAt: visit.patientArrivedAt ?? null,
    status: visit.status
  };
}

const DEFAULT_VISIBLE_HOURS: VisibleHours = { from: 0, to: 24 };

const DEFAULT_WORKING_HOURS: WorkingHours = {
  0: { from: 9, to: 17 },
  1: { from: 9, to: 17 },
  2: { from: 9, to: 17 },
  3: { from: 9, to: 17 },
  4: { from: 9, to: 17 },
  5: { from: 9, to: 17 },
  6: { from: 9, to: 17 }
};

export type ReservationsCalendarHook = ReturnType<
  typeof useReservationsCalendar
>;

export function useReservationsCalendar() {
  const { t } = useTranslation();
  const storedCalendar = useUserPreferencesStore((state) => state.calendar);
  const [systemTimeZone, setSystemTimeZone] = useState(getSystemTimeZone);
  const queryClient = useQueryClient();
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
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isFullScreen, setIsFullScreen] = useState(false);
  const { dentistId: selectedDentistId } = useSearch({
    from: '/_app/reservations'
  });
  const navigate = useNavigate();
  const updateVisit = api.visits.hooks.useUpdateVisit();
  const deleteVisit = api.visits.hooks.useDeleteVisit({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });
  const {
    hasPermission,
    hasAnyPermission,
    role,
    dentistId: currentUserDentistId
  } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);
  const canCreateVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE
  ]);
  const canUpdateVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE
  ]);
  const canDeleteVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_DELETE,
    PERMISSIONS.OTHER_VISITS_DELETE
  ]);
  const canReadInvoices = hasPermission(PERMISSIONS.INVOICES_READ);
  const canCreatePayments = hasPermission(PERMISSIONS.PAYMENTS_CREATE);
  const isDentistRole = role.toLowerCase() === 'dentist';

  const canInteractWithDentist = useCallback(
    (targetDentistId?: string | null) => {
      if (!isDentistRole) {
        return true;
      }
      if (!currentUserDentistId || !targetDentistId) {
        return false;
      }

      return targetDentistId === currentUserDentistId;
    },
    [currentUserDentistId, isDentistRole]
  );

  const canCreateVisitForDentist = useCallback(
    (targetDentistId: string) => {
      return canCreateVisit && canInteractWithDentist(targetDentistId);
    },
    [canCreateVisit, canInteractWithDentist]
  );

  const baseDate = startOfDay(selectedDate);
  const start = new Date(baseDate);
  start.setDate(start.getDate() - 7);
  const end = new Date(baseDate);
  end.setDate(end.getDate() + 30);

  useEffect(() => {
    const syncSystemTimeZone = () => {
      const nextTimeZone = getSystemTimeZone();
      setSystemTimeZone((currentTimeZone) =>
        currentTimeZone === nextTimeZone ? currentTimeZone : nextTimeZone
      );
    };

    syncSystemTimeZone();

    window.addEventListener('focus', syncSystemTimeZone);
    document.addEventListener('visibilitychange', syncSystemTimeZone);

    const intervalId = window.setInterval(syncSystemTimeZone, 60_000);

    return () => {
      window.removeEventListener('focus', syncSystemTimeZone);
      document.removeEventListener('visibilitychange', syncSystemTimeZone);
      window.clearInterval(intervalId);
    };
  }, []);

  const visitsQuery = useQuery({
    ...api.visits.queryOptions.list({
      start: start.toISOString(),
      end: end.toISOString()
    }),
    placeholderData: (previousData) => previousData
  });

  const mustIncludeDentistIds = useMemo(() => {
    return buildMustIncludeParam([
      ...(visitsQuery.data?.data.map((visit) => visit.dentistId) ?? []),
      selectedDentistId,
      currentUserDentistId
    ]);
  }, [currentUserDentistId, selectedDentistId, visitsQuery.data]);

  const mustIncludePatientIds = useMemo(() => {
    return buildMustIncludeParam(
      visitsQuery.data?.data.map((visit) => visit.patientId) ?? []
    );
  }, [visitsQuery.data]);

  const dentistsQuery = useQuery({
    ...api.dentists.queryOptions.list(
      mustIncludeDentistIds ? { mustInclude: mustIncludeDentistIds } : undefined
    ),
    enabled: canReadDentists,
    placeholderData: (previousData) => previousData
  });
  const patientsQuery = useQuery({
    ...api.patients.queryOptions.list(
      mustIncludePatientIds ? { mustInclude: mustIncludePatientIds } : undefined
    ),
    enabled: canReadPatients,
    placeholderData: (previousData) => previousData
  });
  const patientsCount = patientsQuery.data?.data?.length ?? 0;

  const doctors = useMemo(() => {
    const doctorsMap = new Map<string, CalendarDoctor>();

    (dentistsQuery.data?.data ?? []).forEach((dentist, index) => {
      doctorsMap.set(
        dentist.id,
        transformDentistToCalendarDoctor(dentist, index)
      );
    });

    (visitsQuery.data?.data ?? []).forEach((visit) => {
      if (doctorsMap.has(visit.dentistId)) {
        return;
      }

      doctorsMap.set(visit.dentistId, {
        id: visit.dentistId,
        name: visit.dentistName?.trim() || 'Unknown',
        avatar: null,
        specialty: '',
        color: generateDoctorColor(doctorsMap.size)
      });
    });

    const allDoctors = Array.from(doctorsMap.values());
    if (!selectedDentistId) {
      return allDoctors;
    }

    const selectedIndex = allDoctors.findIndex(
      (doctor) => doctor.id === selectedDentistId
    );
    if (selectedIndex === -1) {
      return allDoctors;
    }

    const selectedDoctor = allDoctors[selectedIndex];

    return [
      selectedDoctor,
      ...allDoctors.slice(0, selectedIndex),
      ...allDoctors.slice(selectedIndex + 1)
    ];
  }, [selectedDentistId, dentistsQuery.data, visitsQuery.data]);

  const resolvedCalendarTimeZone =
    storedCalendar.timeZoneMode === 'manual'
      ? storedCalendar.timeZone
      : systemTimeZone;

  const events = useMemo(() => {
    if (!visitsQuery.data) return [];

    return visitsQuery.data.data.map((visit) => {
      const isReadOnly =
        !canUpdateVisit || !canInteractWithDentist(visit.dentistId);

      return transformVisitToCalendarEvent(visit, isReadOnly);
    });
  }, [canInteractWithDentist, canUpdateVisit, visitsQuery.data]);

  const visitsInSelectedTimelineCount = useMemo(
    () =>
      filterEventsByView(
        events,
        selectedDate,
        'all',
        'doctor',
        0,
        storedCalendar.rangeDays,
        resolvedCalendarTimeZone
      ).length,
    [events, resolvedCalendarTimeZone, selectedDate, storedCalendar.rangeDays]
  );

  const users: CalendarUser[] = useMemo(() => {
    return doctors.map((doctor) => ({
      id: doctor.id,
      name: doctor.name,
      picturePath: doctor.avatar
    }));
  }, [doctors]);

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

  const handleSelectedDateChange = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleFullScreenToggle = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, _hour: number, _minute: number, doctorId: string) => {
      const canCreateForSelectedDoctor = canCreateVisitForDentist(doctorId);
      if (!canCreateForSelectedDoctor) {
        return;
      }
      const requestedStart = new Date(date);
      openCreateVisitWithValidation(
        queryClient,
        t,
        {
          date: requestedStart,
          hour: requestedStart.getHours(),
          minute: requestedStart.getMinutes(),
          dentistId: doctorId
        } as CreateVisitDialogOpenOptions,
        { canCreateVisit: canCreateForSelectedDoctor }
      );
    },
    [canCreateVisitForDentist, queryClient, t]
  );

  const handleTimeSlotRangeWithDoctorSelect = useCallback(
    async (startDate: Date, endDate: Date, doctorId: string) => {
      const canCreateForSelectedDoctor = canCreateVisitForDentist(doctorId);
      if (!canCreateForSelectedDoctor) {
        return;
      }
      setPendingVisitCreateSelection({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        dentistId: doctorId
      });

      const didOpenCreateVisit = await openCreateVisitWithValidation(
        queryClient,
        t,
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
        clearPendingVisitCreateSelection();
      }
    },
    [
      canCreateVisitForDentist,
      clearPendingVisitCreateSelection,
      queryClient,
      setPendingVisitCreateSelection,
      t
    ]
  );

  const handleEventPress = useCallback(
    (event: CalendarEvent) => {
      if (!event.patientId || !event.visitId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: event.patientId },
        search: { tab: 'teeth-diagram', visitId: event.visitId }
      });
    },
    [navigate]
  );

  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      if (event.isReadOnly) return;
      if (!canInteractWithDentist(event.dentistId)) return;
      if (!event.visitId) return;
      if (!event.patientId) return;

      updateVisit.mutate({
        visitId: String(event.visitId),
        body: {
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
      });
    },
    [canInteractWithDentist, updateVisit]
  );

  const handleEventResize = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      if (event.isReadOnly) return;
      if (!canInteractWithDentist(event.dentistId)) return;
      if (!event.visitId) return;
      if (!event.patientId) return;

      updateVisit.mutate({
        visitId: String(event.visitId),
        body: {
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
      });
    },
    [canInteractWithDentist, updateVisit]
  );

  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      if (event.isReadOnly) return;
      if (!canInteractWithDentist(event.dentistId)) return;
      if (!canInteractWithDentist(newDoctorId)) return;
      if (!event.visitId) return;
      if (!event.patientId) return;

      const toDoctor = doctors.find((d) => d.id === newDoctorId);
      if (!toDoctor) return;

      updateVisit.mutate({
        visitId: String(event.visitId),
        body: {
          dentistId: newDoctorId,
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
      });
    },
    [canInteractWithDentist, doctors, updateVisit, t]
  );

  const executeDeleteVisits = useCallback(
    (events: CalendarEvent[]) => {
      events.forEach((event) => {
        if (!event.visitId || !event.patientId) return;

        deleteVisit.mutate({
          visitId: String(event.visitId),
          patientId: event.patientId
        });
      });
    },
    [deleteVisit]
  );

  const deleteDialog = useDeleteDialogState(executeDeleteVisits);

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter((event) => {
        if (event.isReadOnly) return false;
        if (!canInteractWithDentist(event.dentistId)) return false;

        return Boolean(event.visitId && event.patientId);
      });

      deleteDialog.open(deletableEvents);
    },
    [canInteractWithDentist, deleteDialog.open]
  );

  const handlePatientArrivalChange = useCallback(
    (event: CalendarEvent, patientArrived: boolean) => {
      if (event.isReadOnly) return;
      if (!canInteractWithDentist(event.dentistId)) return;
      if (!event.visitId) return;
      if (!event.patientId) return;

      updateVisit.mutate(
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
    [canInteractWithDentist, updateVisit, t]
  );

  const handleShowDetails = useCallback(
    (event: CalendarEvent) => {
      if (!event.patientId || !event.visitId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: event.patientId },
        search: { tab: 'teeth-diagram', visitId: event.visitId }
      });
    },
    [navigate]
  );

  const handleViewPatientPress = useCallback(
    (event: CalendarEvent) => {
      if (!event.patientId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: event.patientId }
      });
    },
    [navigate]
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
        const invoice = await queryClient.ensureQueryData(
          api.invoices.queryOptions.detail(event.invoiceId)
        );
        paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [paymentDialog, queryClient]
  );

  const visitsInViewLabel =
    visitsInSelectedTimelineCount === 1
      ? t('bigCalendar.visitsInView_one')
      : t('bigCalendar.visitsInView_other', {
          count: visitsInSelectedTimelineCount
        });

  return {
    events,
    users,
    doctors,
    selectedDate,
    isFullScreen,
    visibleHours: DEFAULT_VISIBLE_HOURS,
    workingHours: DEFAULT_WORKING_HOURS,
    isLoading: visitsQuery.isLoading,
    handleSelectedDateChange,
    handleFullScreenToggle,
    handleTimeSlotWithDoctorPress: canCreateVisit
      ? handleTimeSlotWithDoctorPress
      : undefined,
    handleTimeSlotRangeWithDoctorSelect: canCreateVisit
      ? handleTimeSlotRangeWithDoctorSelect
      : undefined,
    canCreateInDoctorColumn: canCreateVisit
      ? canCreateVisitForDentist
      : undefined,
    handleEventPress: canUpdateVisit ? handleEventPress : undefined,
    handlePatientArrivalChange: canUpdateVisit
      ? handlePatientArrivalChange
      : undefined,
    handleShowDetails: handleShowDetails,
    handleViewPatientPress: hasPermission(PERMISSIONS.PATIENTS_READ)
      ? handleViewPatientPress
      : undefined,
    handlePayInvoicePress:
      canReadInvoices && canCreatePayments ? handlePayInvoicePress : undefined,
    handleEventDrop: canUpdateVisit ? handleEventDrop : undefined,
    handleEventResize: canUpdateVisit ? handleEventResize : undefined,
    handleEventDoctorChange:
      canUpdateVisit && !isDentistRole ? handleEventDoctorChange : undefined,
    handleEventsDelete: canDeleteVisit ? handleEventsDelete : undefined,
    deleteVisitDialog: {
      isOpen: deleteDialog.isOpen,
      events: deleteDialog.items,
      closeDialog: deleteDialog.close,
      confirmDelete: deleteDialog.confirm
    },
    patientsCount,
    visitsInSelectedTimelineCount,
    countLabel: visitsInViewLabel
  };
}
