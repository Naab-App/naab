import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays
} from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import {
  addMinutes,
  endOfMonth,
  isAfter,
  isBefore,
  startOfMonth
} from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useDeleteDialogState } from '@/hooks/common/use-delete-dialog-state';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSession } from '@/hooks/common/use-session';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  getRangeEndDate,
  getRangeStartDate
} from '@/utils/common/big-calendar';
import {
  getApiErrorMessage,
  handleApiError
} from '@/utils/common/handle-api-error';
import {
  isVisitLate,
  mapVisitStatusToColor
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

function isEventInRange(eventDate: Date, rangeStart: Date, rangeEnd: Date) {
  return !isBefore(eventDate, rangeStart) && !isAfter(eventDate, rangeEnd);
}

export function useTabVisitHistory(
  patientId: string,
  fallbackPatientName?: string
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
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
  const { hasPermission, hasAnyPermission } = usePermissions();

  const canCreateVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_CREATE,
    PERMISSIONS.OTHER_VISITS_CREATE
  ]);
  const canEditVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_UPDATE,
    PERMISSIONS.OTHER_VISITS_UPDATE
  ]);
  const canDeleteVisit = hasAnyPermission([
    PERMISSIONS.MY_VISITS_DELETE,
    PERMISSIONS.OTHER_VISITS_DELETE
  ]);
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const canReadInvoices = hasPermission(PERMISSIONS.INVOICES_READ);
  const canCreatePayments = hasPermission(PERMISSIONS.PAYMENTS_CREATE);

  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;

  const dentistsSummaryQuery = api.dentists.hooks.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: canReadDentists }
  );
  const branchesQuery = api.branches.hooks.useGetBranches({
    limit: 100,
    isActive: true
  });
  const patientDentistsQuery = api.patients.hooks.useGetPatientDentists(
    patientId,
    {
      placeholderData: (previousData) => previousData
    }
  );
  const visitsQuery = api.visits.hooks.useGetVisits({ patientId });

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

  const createVisitMutation = api.visits.hooks.useCreateVisit({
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

  const updateVisitMutation = api.visits.hooks.useUpdateVisit({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const checkInVisitMutation = api.visits.hooks.useCheckInVisit({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const markVisitNoShowMutation = api.visits.hooks.useMarkVisitNoShow({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const deleteVisitMutation = api.visits.hooks.useDeleteVisit({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const [view, setView] = useState<CalendarView>(storedPreferences.view);
  const [rangeDays, setRangeDays] = useState<RangeDays>(
    storedPreferences.rangeDays
  );
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const rangeStart = useMemo(() => {
    if (view === 'month') {
      return startOfMonth(selectedDate);
    }

    return getRangeStartDate(selectedDate, rangeDays);
  }, [view, selectedDate, rangeDays]);

  const rangeEnd = useMemo(() => {
    if (view === 'month') {
      return endOfMonth(selectedDate);
    }

    return getRangeEndDate(rangeStart, rangeDays);
  }, [view, selectedDate, rangeDays, rangeStart]);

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
      .filter((visit) =>
        isEventInRange(
          new Date(visit.scheduledAt as string),
          rangeStart,
          rangeEnd
        )
      )
      .map((visit) => {
        const user = usersMap.get(visit.dentistId) ?? fallbackUser;
        const startDate = visit.scheduledAt as string;
        const endDate =
          visit.endTime ??
          addMinutes(
            new Date(startDate),
            DEFAULT_VISIT_DURATION_MINUTES
          ).toISOString();

        const late = isVisitLate(visit.lateByMinutes);

        return {
          id: visit.id,
          title: visit.title ?? null,
          patientName: resolvedFallbackPatientName,
          description: visit.notes ?? '',
          startDate,
          endDate,
          color: mapVisitStatusToColor(visit.status),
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
          lateByMinutes: visit.lateByMinutes ?? null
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
    rangeStart,
    rangeEnd,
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

  const handleEventAccept = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;

      checkInVisitMutation.mutate(
        { visitId: event.visitId, patientId: event.patientId },
        {
          onSuccess: () => {
            toast.success(t('reservations.checkInToast.success'));
          }
        }
      );
    },
    [t, checkInVisitMutation]
  );

  const handleEventReject = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;

      markVisitNoShowMutation.mutate(
        { visitId: event.visitId, patientId: event.patientId },
        {
          onSuccess: () => {
            toast.success(t('reservations.noShowToast.success'));
          }
        }
      );
    },
    [t, markVisitNoShowMutation]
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
    handleEventDrop: canEditVisit ? handleEventDrop : undefined,
    handleEventResize: canEditVisit ? handleEventResize : undefined,
    handleEventDoctorChange: canEditVisit ? handleEventDoctorChange : undefined,
    handleEventAccept: canEditVisit ? handleEventAccept : undefined,
    handleEventReject: canEditVisit ? handleEventReject : undefined,
    handleEventsDelete: canDeleteVisit ? handleEventsDelete : undefined,
    deleteVisitDialog: {
      isOpen: deleteDialog.isOpen,
      events: deleteDialog.items,
      closeDialog: deleteDialog.close,
      confirmDelete: deleteDialog.confirm
    },
    handleTimeSlotPress: canCreateVisit ? handleTimeSlotPress : undefined,
    handleTimeSlotRangeSelect: canCreateVisit
      ? handleTimeSlotRangeSelect
      : undefined,
    handleTimeSlotWithDoctorPress: canCreateVisit
      ? handleTimeSlotWithDoctorPress
      : undefined,
    handleTimeSlotRangeWithDoctorSelect: canCreateVisit
      ? handleTimeSlotRangeWithDoctorSelect
      : undefined,
    handleShowDetails,
    handleViewPatientPress,
    handlePayInvoicePress:
      canReadInvoices && canCreatePayments ? handlePayInvoicePress : undefined,
    isLoading: visitsQuery.isLoading
  };
}
