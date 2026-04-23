import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { api } from '@/lib/app-data';
import { GC_TIME, STALE_TIME } from '@/lib/app-data/common/constants';
import type { InvoiceListItem } from '@/lib/domain-types/invoices';
import type {
  InvoiceStatus,
  VisitListResponse,
  VisitResponse,
  VisitStatus
} from '@/lib/domain-types/visits';
import type { ConvexDashboardTodayVisit } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery, useQueryClient } from '@/lib/react-query-compat';
import { useNavigate } from '@tanstack/react-router';
import { useQuery as useConvexQuery } from 'convex/react';
import { addMinutes, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import {
  computeVisitLateByMinutes,
  isVisitLate,
  isVisitPatientAttendanceToggleable,
  mapVisitCalendarColor
} from '@/utils/common/visit-status';

type ApiVisit = VisitListResponse['data'][number];
const TODAY_VISITS_QUERY_KEY = ['dashboard', 'today-visits'] as const;

function toIso(ms: number | null | undefined): string | null {
  if (ms == null || Number.isNaN(ms)) {
    return null;
  }

  return new Date(ms).toISOString();
}

function convexTodayRowToVisitResponse(
  row: ConvexDashboardTodayVisit,
  nowMs: number
): VisitResponse {
  const scheduledAt = toIso(row.scheduledAt);
  const endTimeIso = toIso(row.endTime);
  const patientArrivedAt = toIso(row.patientArrivedAt);
  const scheduledDate = scheduledAt ? new Date(scheduledAt) : new Date(row.scheduledAt);
  const endDate = endTimeIso ? new Date(endTimeIso) : null;
  const patientArrivedDate = patientArrivedAt ? new Date(patientArrivedAt) : null;
  const lateByMinutes = computeVisitLateByMinutes(
    row.status,
    scheduledDate,
    patientArrivedDate,
    new Date(nowMs),
    endDate
  );
  const stamp =
    scheduledAt ?? new Date(row.scheduledAt).toISOString();

  return {
    id: row.id,
    patientId: row.patientId,
    dentistId: row.dentistId,
    branchId: row.branchId,
    organizationId: row.organizationId,
    treatmentPlanId: null,
    title: row.title,
    notes: row.notes,
    treatmentPriceOverrides: {},
    status: row.status as VisitStatus,
    scheduledAt,
    endTime: endTimeIso,
    checkedInAt: null,
    completedAt: null,
    patientArrivedAt,
    lateByMinutes,
    cancellationReason: null,
    totalPrice: row.totalPrice,
    dentistName: row.dentistName,
    toothTreatments: [],
    stockItems: [],
    invoiceId: row.invoiceId,
    invoiceStatus: row.invoiceStatus as InvoiceStatus | null | undefined,
    invoicePaidAmount: row.invoicePaidAmount,
    createdAt: stamp,
    updatedAt: stamp
  };
}

function getTodayVisitsReferenceTimestampMs(
  nowMs: number,
  timezoneOffsetMinutes: number
): number {
  const localNow = nowMs - timezoneOffsetMinutes * 60 * 1000;
  const localDate = new Date(localNow);

  return (
    Date.UTC(
      localDate.getUTCFullYear(),
      localDate.getUTCMonth(),
      localDate.getUTCDate(),
      12,
      0,
      0,
      0
    ) +
    timezoneOffsetMinutes * 60 * 1000
  );
}

function getTodayVisitsQueryKey(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number
) {
  return [
    ...TODAY_VISITS_QUERY_KEY,
    timezoneOffsetMinutes,
    referenceTimestamp
  ] as const;
}

async function fetchTodayVisits(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number
) {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return await convexClient.query(convexApi.dashboard.getTodayVisits, {
    referenceTimestamp,
    timezoneOffsetMinutes
  });
}

function convexTodayRowToTodayVisit(
  row: ConvexDashboardTodayVisit,
  nowMs: number
): TodayVisit {
  const raw = convexTodayRowToVisitResponse(row, nowMs);
  const startTime = raw.scheduledAt ? parseISO(raw.scheduledAt) : new Date(row.scheduledAt);
  const endTime = raw.endTime
    ? parseISO(raw.endTime)
    : addMinutes(startTime, 30);

  return {
    id: row.id,
    patientId: row.patientId,
    dentistId: row.dentistId,
    patientName: row.patientName,
    dentistName: row.dentistName,
    startTime,
    endTime,
    treatment: row.notes ?? '',
    status: raw.status,
    invoiceId: row.invoiceId,
    invoiceStatus: raw.invoiceStatus ?? null,
    isReadOnly: false,
    raw
  };
}

export interface TodayVisit {
  id: string;
  patientId: string;
  dentistId: string;
  patientName: string;
  dentistName: string;
  startTime: Date;
  endTime: Date;
  treatment: string;
  status: VisitStatus;
  invoiceId?: string | null;
  invoiceStatus?: InvoiceStatus | null;
  isReadOnly?: boolean;
  raw: ApiVisit;
}

function mapVisitToCalendarEvent(visit: TodayVisit): CalendarEvent {
  const raw = visit.raw;
  const hasPatientArrived = Boolean(raw.patientArrivedAt);
  const late = !hasPatientArrived && isVisitLate(raw.lateByMinutes);

  return {
    id: visit.id,
    title: visit.patientName,
    startDate: visit.startTime.toISOString(),
    endDate: visit.endTime.toISOString(),
    patientName: visit.patientName,
    color: mapVisitCalendarColor(
      raw.status,
      raw.lateByMinutes ?? null,
      raw.patientArrivedAt ?? null
    ),
    description: visit.treatment,
    user: {
      id: visit.dentistId,
      name: visit.dentistName,
      picturePath: null
    },
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    visitId: visit.id,
    invoiceId: visit.invoiceId,
    invoiceStatus: visit.invoiceStatus,
    isReadOnly: visit.isReadOnly,
    isLate: late,
    lateByMinutes: raw.lateByMinutes ?? null,
    patientArrivedAt: raw.patientArrivedAt ?? null,
    status: visit.status
  };
}

export type TodayVisitsSectionHook = ReturnType<typeof useTodayVisitsSection>;

export function useTodayVisitsSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const paymentDialog = usePaymentDialog();
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const [clockMs, setClockMs] = useState(() => Date.now());
  const [pendingDeleteVisits, setPendingDeleteVisits] = useState<TodayVisit[]>(
    []
  );

  const canRead = true;
  const canViewPatient = true;
  const canUpdateVisit = true;
  const canDeleteVisit = true;
  const canReadInvoices = true;
  const canCreatePayments = true;

  const isEnabled = !convexAuthedQuerySkip && canRead;
  const timezoneOffsetMinutes = useMemo(
    () => new Date().getTimezoneOffset(),
    []
  );
  const [referenceTimestamp, setReferenceTimestamp] = useState(() =>
    getTodayVisitsReferenceTimestampMs(Date.now(), timezoneOffsetMinutes)
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockMs(Date.now());
    }, 60_000);

    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getTodayVisitsReferenceTimestampMs(
        Date.now(),
        timezoneOffsetMinutes
      );
      setReferenceTimestamp((previous) =>
        previous === next ? previous : next
      );
    }, 60_000);

    return () => window.clearInterval(id);
  }, [timezoneOffsetMinutes]);

  const todayVisitsQueryKey = useMemo(
    () => getTodayVisitsQueryKey(referenceTimestamp, timezoneOffsetMinutes),
    [referenceTimestamp, timezoneOffsetMinutes]
  );

  const liveTodayVisits = useConvexQuery(
    convexApi.dashboard.getTodayVisits,
    isEnabled
      ? {
          referenceTimestamp,
          timezoneOffsetMinutes
        }
      : 'skip'
  );

  const todayVisitsQuery = useQuery({
    queryKey: todayVisitsQueryKey,
    queryFn: () => fetchTodayVisits(referenceTimestamp, timezoneOffsetMinutes),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT,
    enabled: isEnabled
  });

  useEffect(() => {
    if (liveTodayVisits === undefined) {
      return;
    }

    queryClient.setQueryData(todayVisitsQueryKey, liveTodayVisits);
  }, [liveTodayVisits, queryClient, todayVisitsQueryKey]);

  const updateVisit = api.visits.hooks.useUpdateVisit({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const deleteVisit = api.visits.hooks.useDeleteVisit({
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    }
  });

  const visits = useMemo(() => {
    const todayVisitsRows = liveTodayVisits ?? todayVisitsQuery.data;

    if (!todayVisitsRows) {
      return [];
    }

    return todayVisitsRows
      .map((row) => convexTodayRowToTodayVisit(row, clockMs))
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [clockMs, liveTodayVisits, todayVisitsQuery.data]);

  const handleVisitClick = useCallback(
    (visit: TodayVisit) => {
      if (!visit.patientId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: visit.patientId },
        search: { tab: 'teeth-diagram', visitId: visit.id }
      });
    },
    [navigate]
  );

  const handleVisitHover = useCallback((_visit: TodayVisit) => undefined, []);

  const handleViewPatient = useCallback(
    (visit: TodayVisit) => {
      if (!visit.patientId) return;
      navigate({
        to: '/patients/$patientId',
        params: { patientId: visit.patientId }
      });
    },
    [navigate]
  );

  const handlePatientArrivalChange = useCallback(
    (visit: TodayVisit, patientArrived: boolean) => {
      if (!visit.patientId || !visit.id) return;
      if (!isVisitPatientAttendanceToggleable(visit.status)) return;

      updateVisit.mutate(
        {
          visitId: visit.id,
          patientId: visit.patientId,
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
    [t, updateVisit]
  );

  const handlePayInvoice = useCallback(
    async (visit: TodayVisit) => {
      if (!visit.invoiceId) return;
      if (
        visit.invoiceStatus === 'paid' ||
        visit.invoiceStatus === 'cancelled'
      ) {
        return;
      }

      try {
        const invoice = await queryClient.ensureQueryData(
          api.invoices.queryOptions.detail(visit.invoiceId)
        );
        paymentDialog.openDialog(invoice as InvoiceListItem);
      } catch (error) {
        toast.error(getApiErrorMessage(error));
      }
    },
    [paymentDialog, queryClient]
  );

  const handleDeleteVisit = useCallback((visit: TodayVisit) => {
    if (!visit.id || !visit.patientId || visit.isReadOnly) {
      return;
    }
    setPendingDeleteVisits([visit]);
  }, []);

  const closeDeleteVisitDialog = useCallback(() => {
    setPendingDeleteVisits([]);
  }, []);

  const confirmDeleteVisits = useCallback(() => {
    if (pendingDeleteVisits.length === 0) {
      return;
    }

    const visitsToDelete = pendingDeleteVisits;
    setPendingDeleteVisits([]);

    visitsToDelete.forEach((visit) => {
      if (!visit.id || !visit.patientId) {
        return;
      }
      deleteVisit.mutate({
        visitId: visit.id,
        patientId: visit.patientId
      });
    });
  }, [deleteVisit, pendingDeleteVisits]);

  const deleteVisitEvents = useMemo(
    () => pendingDeleteVisits.map(mapVisitToCalendarEvent),
    [pendingDeleteVisits]
  );

  const isLoading =
    isEnabled &&
    liveTodayVisits === undefined &&
    todayVisitsQuery.data === undefined;

  return {
    visits,
    isLoading,
    isFetching: todayVisitsQuery.isFetching,
    isEmpty: visits.length === 0,
    canViewPatient,
    canUpdateVisit,
    canDeleteVisit,
    canPayInvoice: canReadInvoices && canCreatePayments,
    handleVisitClick,
    handleVisitHover,
    handleViewPatient,
    handlePatientArrivalChange,
    handlePayInvoice,
    handleDeleteVisit,
    deleteVisitDialog: {
      isOpen: pendingDeleteVisits.length > 0,
      events: deleteVisitEvents,
      closeDialog: closeDeleteVisitDialog,
      confirmDelete: confirmDeleteVisits
    }
  };
}
