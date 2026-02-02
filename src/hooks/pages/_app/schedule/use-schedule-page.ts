import { useMemo } from 'react';

import { api } from '@/api';
import type { AppointmentListResponse } from '@/api/appointments';
import { useQuery } from '@tanstack/react-query';
import { format, isAfter, parseISO, startOfDay } from 'date-fns';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';

type ApiAppointment = AppointmentListResponse['data'][number];

export type AppointmentStatus = ApiAppointment['status'];
export type InvoiceStatus = NonNullable<ApiAppointment['invoiceStatus']>;

export interface ScheduleAppointment {
  id: string;
  startTime: Date;
  endTime: Date;
  title: string;
  visitInfo: string;
  branchName: string;
  status: AppointmentStatus;
  isMultipleVisits: boolean;
  invoiceId: string | null;
  invoiceStatus: InvoiceStatus | null;
  mockInvoiceAmount: number;
  raw: ApiAppointment;
}

export interface GroupedAppointment {
  date: Date;
  appointments: ScheduleAppointment[];
}

interface ScheduleSectionData {
  count: number;
  groups: GroupedAppointment[];
}

export interface UseSchedulePageResult {
  current: ScheduleSectionData;
  upcoming: ScheduleSectionData;
  finished: ScheduleSectionData;
  isLoading: boolean;
  isFetching: boolean;
}

function mockInvoiceAmountFromId(id: string) {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) % 1000;
  }

  const base = 80;
  const variance = 420;
  return base + (hash % variance);
}

function buildBranchNameMap(
  branches: { id: string; name?: string | null }[]
): Map<string, string> {
  const map = new Map<string, string>();
  branches.forEach((branch) => {
    if (branch.name) {
      map.set(branch.id, branch.name);
    }
  });
  return map;
}

function groupByDate(
  appointments: ScheduleAppointment[],
  options?: { direction?: 'asc' | 'desc' }
): GroupedAppointment[] {
  const direction = options?.direction ?? 'asc';
  const map = new Map<
    string,
    { date: Date; appointments: ScheduleAppointment[] }
  >();

  appointments.forEach((appointment) => {
    const date = startOfDay(appointment.startTime);
    const key = format(date, 'yyyy-MM-dd');
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { date, appointments: [appointment] });
      return;
    }
    existing.appointments.push(appointment);
  });

  const groups = Array.from(map.values())
    .map((group) => {
      const sortedAppointments = [...group.appointments].sort(
        (a, b) => a.startTime.getTime() - b.startTime.getTime()
      );

      const isMultiple = sortedAppointments.length > 1;

      return {
        date: group.date,
        appointments: sortedAppointments.map((appointment) => ({
          ...appointment,
          isMultipleVisits: isMultiple
        }))
      };
    })
    .sort((a, b) =>
      direction === 'asc'
        ? a.date.getTime() - b.date.getTime()
        : b.date.getTime() - a.date.getTime()
    );

  return groups;
}

function transformApiAppointment(
  appointment: ApiAppointment,
  branchNameMap: Map<string, string>
): ScheduleAppointment {
  const startTime = parseISO(appointment.startTime);
  const endTime = parseISO(appointment.endTime);
  const title = appointment.title ?? appointment.notes ?? 'Appointment';

  const branchName = appointment.branchId
    ? (branchNameMap.get(appointment.branchId) ?? '')
    : '';

  return {
    id: appointment.id,
    startTime,
    endTime,
    title,
    visitInfo: appointment.notes ?? '',
    branchName,
    status: appointment.status,
    isMultipleVisits: false,
    invoiceId: appointment.invoiceId ?? null,
    invoiceStatus: appointment.invoiceStatus ?? null,
    mockInvoiceAmount: mockInvoiceAmountFromId(appointment.id),
    raw: appointment
  };
}

export function useSchedulePage(): UseSchedulePageResult {
  const { hasPermission } = usePermissions();
  const canReadBranches = hasPermission(PERMISSIONS.BRANCHES_READ);

  const branchesQuery = useQuery({
    ...api.branches.queryOptions.list({ isActive: true }),
    enabled: canReadBranches
  });

  const appointmentsQuery = useQuery({
    ...api.appointments.queryOptions.list({ limit: 100 }),
    placeholderData: (previousData) => previousData
  });

  const branchNameMap = useMemo(() => {
    const branches = branchesQuery.data?.data ?? [];
    return buildBranchNameMap(branches);
  }, [branchesQuery.data?.data]);

  const scheduleAppointments = useMemo(() => {
    const data = appointmentsQuery.data?.data ?? [];
    return data.map((appointment) =>
      transformApiAppointment(appointment, branchNameMap)
    );
  }, [appointmentsQuery.data?.data, branchNameMap]);

  const sections = useMemo(() => {
    const now = new Date();

    const current = scheduleAppointments.filter(
      (appointment) => appointment.status === 'in_progress'
    );

    const upcoming = scheduleAppointments.filter(
      (appointment) =>
        (appointment.status === 'scheduled' ||
          appointment.status === 'confirmed') &&
        isAfter(appointment.startTime, now)
    );

    const finished = scheduleAppointments.filter(
      (appointment) => appointment.status === 'completed'
    );

    return {
      current: {
        count: current.length,
        groups: groupByDate(current, { direction: 'asc' })
      },
      upcoming: {
        count: upcoming.length,
        groups: groupByDate(upcoming, { direction: 'asc' })
      },
      finished: {
        count: finished.length,
        groups: groupByDate(finished, { direction: 'desc' })
      }
    };
  }, [scheduleAppointments]);

  const isLoading = appointmentsQuery.isLoading || branchesQuery.isLoading;

  return {
    ...sections,
    isLoading,
    isFetching: appointmentsQuery.isFetching
  };
}
