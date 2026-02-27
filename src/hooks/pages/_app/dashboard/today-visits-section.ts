import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CalendarEvent } from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { InvoiceListItem } from '@/api/invoices/types';
import type {
  InvoiceStatus,
  VisitListResponse,
  VisitStatus
} from '@/api/visits/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes, format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { usePaymentDialog } from '@/hooks/pages/_app/sales/payment-dialog';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

type ApiVisit = VisitListResponse['data'][number];
const LATE_TOGGLEABLE_STATUSES = [
  'draft',
  'scheduled',
  'confirmed',
  'in_progress',
  'completed',
  'late'
];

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

function transformApiVisitToTodayVisit(visit: ApiVisit): TodayVisit {
  const patientName = visit.title ?? '';
  const dentistName = visit.dentistName ?? '';
  const startTime = visit.scheduledAt
    ? parseISO(visit.scheduledAt)
    : new Date();
  const endTime = visit.endTime
    ? parseISO(visit.endTime)
    : addMinutes(startTime, 30);

  return {
    id: visit.id,
    patientId: visit.patientId,
    dentistId: visit.dentistId,
    patientName,
    dentistName,
    startTime,
    endTime,
    treatment: visit.notes ?? '',
    status: visit.status,
    invoiceId: visit.invoiceId ?? null,
    invoiceStatus: visit.invoiceStatus ?? null,
    isReadOnly: false,
    raw: visit
  };
}

function mapVisitToCalendarEvent(visit: TodayVisit): CalendarEvent {
  return {
    id: visit.id,
    title: visit.patientName,
    startDate: visit.startTime.toISOString(),
    endDate: visit.endTime.toISOString(),
    patientName: visit.patientName,
    color: 'blue',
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
    status: visit.status
  };
}

export type TodayVisitsSectionHook = ReturnType<typeof useTodayVisitsSection>;

export function useTodayVisitsSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const paymentDialog = usePaymentDialog();
  const { hasPermission, dentistId } = usePermissions();
  const todayStr = useMemo(() => format(new Date(), 'yyyy-MM-dd'), []);
  const [now, setNow] = useState(() => Date.now());
  const [pendingDeleteVisits, setPendingDeleteVisits] = useState<TodayVisit[]>(
    []
  );

  const canRead = hasPermission(PERMISSIONS.MY_VISITS_READ);
  const canViewPatient = hasPermission(PERMISSIONS.PATIENTS_READ);
  const canUpdateVisit = hasPermission(PERMISSIONS.MY_VISITS_UPDATE);
  const canDeleteVisit = hasPermission(PERMISSIONS.MY_VISITS_DELETE);
  const canReadInvoices = hasPermission(PERMISSIONS.INVOICES_READ);
  const canCreatePayments = hasPermission(PERMISSIONS.PAYMENTS_CREATE);

  const visitsQuery = useQuery({
    ...api.visits.queryOptions.list({
      date: todayStr,
      excludeFinished: true,
      upcomingOnly: true,
      dentistId: dentistId ?? undefined
    }),
    enabled: canRead,
    placeholderData: (previousData) => previousData
  });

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
    if (!visitsQuery.data) return [];

    return visitsQuery.data.data
      .filter(
        (v) =>
          v.status !== 'cancelled' &&
          v.status !== 'no_show' &&
          v.status !== 'completed'
      )
      .map(transformApiVisitToTodayVisit)
      .filter((v) => v.startTime.getTime() > now)
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [visitsQuery.data, now]);

  useEffect(() => {
    if (visits.length === 0) return;

    const nextVisitStartTime = visits[0]?.startTime.getTime();
    if (!nextVisitStartTime) return;

    const timeUntilNextStart = nextVisitStartTime - Date.now();
    if (timeUntilNextStart <= 0) {
      setNow(Date.now());

      return;
    }

    const timerId = setTimeout(() => {
      setNow(Date.now());
    }, timeUntilNextStart + 100);

    return () => clearTimeout(timerId);
  }, [visits]);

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

  const handleStatusToggle = useCallback(
    (visit: TodayVisit) => {
      if (!visit.patientId || !visit.id) return;
      if (!LATE_TOGGLEABLE_STATUSES.includes(visit.status)) return;
      const isLate = visit.status === 'late';
      const newStatus = isLate ? 'in_progress' : 'late';
      updateVisit.mutate(
        {
          visitId: visit.id,
          body: { status: newStatus },
          patientId: visit.patientId
        },
        {
          onSuccess: () => {
            const messageKey = isLate
              ? 'reservations.completeToast.success'
              : 'reservations.lateToast.success';
            toast.success(t(messageKey));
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
    if (deleteVisit.isPending) {
      return;
    }
    setPendingDeleteVisits([]);
  }, [deleteVisit.isPending]);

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

  return {
    visits,
    isLoading: visitsQuery.isLoading,
    isFetching: visitsQuery.isFetching,
    isEmpty: visits.length === 0,
    canViewPatient,
    canUpdateVisit,
    canDeleteVisit,
    canPayInvoice: canReadInvoices && canCreatePayments,
    handleVisitClick,
    handleViewPatient,
    handleStatusToggle,
    handlePayInvoice,
    handleDeleteVisit,
    deleteVisitDialog: {
      isOpen: pendingDeleteVisits.length > 0,
      isDeleting: deleteVisit.isPending,
      events: deleteVisitEvents,
      closeDialog: closeDeleteVisitDialog,
      confirmDelete: confirmDeleteVisits
    }
  };
}
