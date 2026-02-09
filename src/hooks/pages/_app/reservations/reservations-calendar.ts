import { useCallback, useMemo, useState } from 'react';

import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  EventColor,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { DentistListResponse } from '@/api/dentists';
import type { VisitListResponse, VisitStatus } from '@/api/visits/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import {
  type CreateVisitDialogOpenOptions,
  type TransferVisitData,
  openCreateVisitWithValidation,
  useDialogsStore
} from '@/stores/dialogs';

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

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

function mapStatusToColor(status: VisitStatus): EventColor {
  const statusColorMap: Record<VisitStatus, EventColor> = {
    draft: 'gray',
    scheduled: 'blue',
    confirmed: 'green',
    in_progress: 'purple',
    completed: 'gray',
    cancelled: 'red',
    no_show: 'orange',
    late: 'orange'
  };
  return statusColorMap[status] ?? 'blue';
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
  visit: ApiVisit
): CalendarEvent {
  const patientName = visit.title ?? 'Unknown Patient';

  return {
    id: visit.id,
    title: visit.title ?? null,
    startDate: visit.scheduledAt ?? new Date().toISOString(),
    endDate: visit.endTime ?? new Date().toISOString(),
    patientName,
    color: mapStatusToColor(visit.status),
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
    invoiceStatus: null,
    isReadOnly: false,
    readOnlyReasons: []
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
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isFullScreen, setIsFullScreen] = useState(false);
  const openDialog = useDialogsStore((state) => state.open);
  const closeDialog = useDialogsStore((state) => state.close);
  const transferData = useDialogsStore((state) =>
    state.getData('transferVisit')
  );
  const setExtras = useDialogsStore((state) => state.setExtras);
  const { dentistId } = useSearch({ from: '/_app/reservations' });
  const navigate = useNavigate();
  const updateVisit = api.visits.hooks.useUpdateVisit();
  const { hasPermission } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);
  const canCreateVisit = hasPermission(PERMISSIONS.VISITS_CREATE);
  const canUpdateVisit = hasPermission(PERMISSIONS.VISITS_UPDATE);

  const start = new Date(selectedDate);
  start.setDate(start.getDate() - 7);
  const end = new Date(selectedDate);
  end.setDate(end.getDate() + 30);

  const visitsQuery = useQuery({
    ...api.visits.queryOptions.byDateRange({
      start: start.toISOString(),
      end: end.toISOString()
    }),
    placeholderData: (previousData) => previousData
  });

  const mustIncludeDentistIds = useMemo(() => {
    if (!visitsQuery.data) return '';
    return [
      ...new Set(visitsQuery.data.data.map((v) => v.dentistId))
    ].join(',');
  }, [visitsQuery.data]);

  const mustIncludePatientIds = useMemo(() => {
    if (!visitsQuery.data) return '';
    return [
      ...new Set(visitsQuery.data.data.map((v) => v.patientId))
    ].join(',');
  }, [visitsQuery.data]);

  const dentistsQuery = useQuery({
    ...api.dentists.queryOptions.list(
      mustIncludeDentistIds ? { mustInclude: mustIncludeDentistIds } : undefined
    ),
    enabled: canReadDentists
  });
  const patientsQuery = useQuery({
    ...api.patients.queryOptions.list(
      mustIncludePatientIds ? { mustInclude: mustIncludePatientIds } : undefined
    ),
    enabled: canReadPatients
  });
  const patientsCount = patientsQuery.data?.data?.length ?? 0;

  const doctors = useMemo(() => {
    const allDoctors = (dentistsQuery.data?.data ?? []).map(
      transformDentistToCalendarDoctor
    );
    if (!dentistId) {
      return allDoctors;
    }

    const selectedIndex = allDoctors.findIndex(
      (doctor) => doctor.id === dentistId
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
  }, [dentistId, dentistsQuery.data]);

  const events = useMemo(() => {
    if (!visitsQuery.data) return [];
    return visitsQuery.data.data.map(transformVisitToCalendarEvent);
  }, [visitsQuery.data]);

  const users: CalendarUser[] = useMemo(() => {
    return doctors.map((doctor) => ({
      id: doctor.id,
      name: doctor.name,
      picturePath: doctor.avatar
    }));
  }, [doctors]);

  const handleSelectedDateChange = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleFullScreenToggle = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, hour: number, minute: number, doctorId: string) => {
      openCreateVisitWithValidation(
        queryClient,
        t,
        {
          date,
          hour,
          minute,
          dentistId: doctorId
        } as CreateVisitDialogOpenOptions,
        { canCreateVisit }
      );
    },
    [canCreateVisit, queryClient, t]
  );

  const handleEventPress = useCallback((event: CalendarEvent) => {
    useDialogsStore.getState().open('navigateToVisit', event);
  }, []);

  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      if (event.isReadOnly) return;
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
    [updateVisit]
  );

  const handleEventResize = useCallback(
    (event: CalendarEvent, newEndDate: Date) => {
      if (event.isReadOnly) return;
      if (!event.visitId) return;
      if (!event.patientId) return;

      updateVisit.mutate({
        visitId: String(event.visitId),
        body: {
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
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
      if (event.isReadOnly) return;

      const fromDoctor = doctors.find((d) => d.id === event.dentistId);
      const toDoctor = doctors.find((d) => d.id === newDoctorId);
      if (!fromDoctor || !toDoctor) return;
      openDialog('transferVisit', {
        event,
        fromDoctor,
        toDoctor,
        newStartDate,
        newEndDate
      } as TransferVisitData);
    },
    [doctors, openDialog]
  );

  const handleEventConfirm = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) return;
      if (!event.visitId) return;
      if (!event.patientId) return;

      updateVisit.mutate({
        visitId: String(event.visitId),
        body: { status: 'confirmed' },
        patientId: event.patientId
      });
    },
    [updateVisit]
  );

  const handleMarkLate = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) return;
      if (!event.visitId) return;
      if (!event.patientId) return;

      const isLate = event.color === 'orange';
      updateVisit.mutate({
        visitId: String(event.visitId),
        body: {
          status: isLate ? 'scheduled' : 'late'
        },
        patientId: event.patientId
      });
    },
    [updateVisit]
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

  const confirmTransfer = useCallback(() => {
    const data = transferData;
    if (!data) return;
    if (data.event.isReadOnly) return;
    if (!data.event.visitId) return;
    if (!data.event.patientId) return;

    setExtras('transferVisit', { isTransferring: true });
    const visitId = String(data.event.visitId);
    const updates = {
      dentistId: data.toDoctor.id,
      scheduledAt: data.newStartDate.toISOString(),
      endTime: data.newEndDate.toISOString()
    };
    queryClient.setQueriesData<VisitListResponse>(
      { queryKey: api.visits.keys.lists() },
      (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((item) =>
            String(item.id) === visitId
              ? { ...item, ...updates, updatedAt: new Date().toISOString() }
              : item
          )
        };
      }
    );
    updateVisit.mutate(
      { visitId, body: updates, patientId: data.event.patientId },
      {
        onSuccess: () => {
          closeDialog('transferVisit');
        },
        onError: () => {
          setExtras('transferVisit', { isTransferring: false });
          queryClient.invalidateQueries({
            queryKey: api.visits.keys.lists()
          });
        }
      }
    );
  }, [transferData, setExtras, closeDialog, updateVisit, queryClient]);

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
    handleTimeSlotWithDoctorPress,
    handleEventPress: canUpdateVisit ? handleEventPress : undefined,
    handleEventConfirm: canUpdateVisit ? handleEventConfirm : undefined,
    handleMarkLate: canUpdateVisit ? handleMarkLate : undefined,
    handleShowDetails: handleShowDetails,
    handleViewPatientPress: hasPermission(PERMISSIONS.PATIENTS_READ)
      ? handleViewPatientPress
      : undefined,
    handleEventDrop: canUpdateVisit ? handleEventDrop : undefined,
    handleEventResize: canUpdateVisit ? handleEventResize : undefined,
    handleEventDoctorChange: canUpdateVisit
      ? handleEventDoctorChange
      : undefined,
    confirmTransfer,
    patientsCount
  };
}
