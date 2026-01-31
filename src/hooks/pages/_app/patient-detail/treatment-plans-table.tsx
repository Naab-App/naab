import { useCallback, useMemo, useState } from 'react';

import { api } from '@/api';
import { appointmentsListQueryOptions } from '@/api/appointments';
import type { InvoiceStatus } from '@/api/invoices/types';
import type {
  GetTreatmentPlansQueryParams,
  TreatmentPlanListResponse
} from '@/api/treatment-plans/types';
import {
  PlusIcon,
  ReceiptIcon,
  StethoscopeIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { getSortingParams, usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { formatCurrency, formatDate } from '@/utils/common';

const treatmentPlanSortFieldMap = {
  title: 'title',
  status: 'status',
  estimatedCost: 'estimatedCost',
  balance: 'balance',
  createdAt: 'createdAt'
} as const;

type TreatmentPlanSortField = 'createdAt' | 'title' | 'status' | 'estimatedCost' | 'balance';

type TreatmentPlanItem = TreatmentPlanListResponse['data'][number];

export interface TreatmentPlanRow {
  id: string;
  title: string;
  description: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  estimatedCost: number;
  totalPaid: number;
  balance: number;
  dentistName: string;
  createdAt: string;
  patientId: string;
  invoiceId: string | null;
  invoiceNumber: string | null;
  invoiceStatus: InvoiceStatus | null;
  raw: TreatmentPlanItem;
}

export type TreatmentPlansTableHook = ReturnType<typeof useTreatmentPlansTable>;

interface UseTreatmentPlansTableProps {
  patientDetail: PatientDetailHook;
  onOpenDialog: (treatmentPlan?: TreatmentPlanRow) => void;
  onInvoiceClick?: (row: TreatmentPlanRow) => void;
  onDeleteClick?: (row: TreatmentPlanRow) => void;
}

export function useTreatmentPlansTable(props: UseTreatmentPlansTableProps) {
  const { t, i18n } = useTranslation();
  const patientId = props.patientDetail.patientId;
  const [creatingInvoiceForPlanId, setCreatingInvoiceForPlanId] = useState<
    string | null
  >(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const { isDentist, dentistId, hasPermission } = usePermissions();
  const canDeleteTreatmentPlans = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_DELETE
  );

  const sortingParams = getSortingParams<TreatmentPlanSortField>(sorting, treatmentPlanSortFieldMap);

  const queryParams = useMemo(() => {
    const params: GetTreatmentPlansQueryParams = {
      patientId,
      include: 'procedures'
    };
    if (isDentist && dentistId) {
      params.dentistId = dentistId;
    }
    if (sortingParams.sortBy) {
      params.sortBy = sortingParams.sortBy;
      params.sortOrder = sortingParams.sortOrder;
    }
    return params;
  }, [patientId, isDentist, dentistId, sortingParams.sortBy, sortingParams.sortOrder]);

  const treatmentPlansQuery = api.treatmentPlans.useGetTreatmentPlans(
    queryParams,
    { enabled: !!patientId }
  );


  const appointmentsQuery = useQuery({
    ...appointmentsListQueryOptions({ patientId, limit: 100 }),
    enabled: !!patientId
  });

  const isAppointmentsReady =
    appointmentsQuery.isSuccess || appointmentsQuery.isError;

  const createInvoiceMutation = api.invoices.useCreateInvoice({
    onSuccess: () => {
      toast.success(
        t('patientDetail.treatmentPlansTable.invoice.createSuccess')
      );
      setCreatingInvoiceForPlanId(null);
    },
    onError: () => {
      toast.error(t('patientDetail.treatmentPlansTable.invoice.createError'));
      setCreatingInvoiceForPlanId(null);
    }
  });

  const handleCreateInvoice = useCallback(
    (row: TreatmentPlanRow, e: React.MouseEvent) => {
      e.stopPropagation();
      if (creatingInvoiceForPlanId) return;
      setCreatingInvoiceForPlanId(row.id);
      createInvoiceMutation.mutate({
        patientId: row.patientId,
        treatmentPlanId: row.id,
        title: row.title,
        totalAmount: row.estimatedCost
      });
    },
    [createInvoiceMutation, creatingInvoiceForPlanId]
  );

  const handleInvoiceClick = useCallback(
    (row: TreatmentPlanRow, e: React.MouseEvent) => {
      e.stopPropagation();
      props.onInvoiceClick?.(row);
    },
    [props]
  );

  const handleDeleteClick = useCallback(
    (row: TreatmentPlanRow, e: React.MouseEvent) => {
      e.stopPropagation();
      props.onDeleteClick?.(row);
    },
    [props]
  );

  const treatmentPlansData = treatmentPlansQuery.data?.data;
  const unknownDentistLabel = t(
    'patientDetail.treatmentPlansTable.unknownDentist'
  );
  const data: TreatmentPlanRow[] = useMemo(() => {
    if (!treatmentPlansData) {
      return [];
    }
    return treatmentPlansData.map((tp) => ({
      id: tp.id,
      title: tp.title,
      description: tp.description ?? null,
      status: tp.status,
      estimatedCost: tp.estimatedCost,
      totalPaid: tp.totalPaid,
      balance: tp.estimatedCost - tp.totalPaid,
      dentistName: tp.dentist?.user?.name ?? unknownDentistLabel,
      createdAt: tp.createdAt,
      patientId: tp.patientId,
      invoiceId: tp.invoice?.id ?? null,
      invoiceNumber: tp.invoice?.invoiceNumber ?? null,
      invoiceStatus: (tp.invoice?.status as InvoiceStatus) ?? null,
      raw: tp
    }));
  }, [treatmentPlansData, unknownDentistLabel]);

  const getStatusLabel = useCallback(
    (status: TreatmentPlanRow['status']) => {
      const statusLabels: Record<TreatmentPlanRow['status'], string> = {
        pending: t('patientDetail.treatmentPlansTable.status.pending'),
        in_progress: t('patientDetail.treatmentPlansTable.status.inProgress'),
        completed: t('patientDetail.treatmentPlansTable.status.completed'),
        cancelled: t('patientDetail.treatmentPlansTable.status.cancelled')
      };
      return statusLabels[status];
    },
    [t]
  );

  const getStatusVariant = (status: TreatmentPlanRow['status']) => {
    const variants: Record<TreatmentPlanRow['status'], string> = {
      pending: 'bg-warning/10 text-warning',
      in_progress: 'bg-primary/10 text-primary',
      completed: 'bg-success/10 text-success',
      cancelled: 'bg-error/10 text-error'
    };
    return variants[status];
  };

  const columns: ColumnDef<TreatmentPlanRow>[] = useMemo(
    () => [
      {
        accessorKey: 'title',
        header: t('patientDetail.treatmentPlansTable.columns.title'),
        cell: (info) => (
          <span className="font-medium text-text-primary">
            {info.getValue<string>()}
          </span>
        )
      },
      {
        accessorKey: 'dentistName',
        header: t('patientDetail.treatmentPlansTable.columns.dentist'),
        cell: (info) => (
          <span className="text-text-primary">{info.getValue<string>()}</span>
        )
      },
      {
        accessorKey: 'status',
        header: t('patientDetail.treatmentPlansTable.columns.status'),
        cell: (info) => {
          const status = info.getValue<TreatmentPlanRow['status']>();
          return (
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusVariant(status)}`}
            >
              {getStatusLabel(status)}
            </span>
          );
        }
      },
      {
        accessorKey: 'estimatedCost',
        header: t('patientDetail.treatmentPlansTable.columns.estimatedCost'),
        meta: { align: 'center' },
        cell: (info) => (
          <span dir="ltr" className="text-text-primary font-medium">
            {formatCurrency(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'balance',
        header: t('patientDetail.treatmentPlansTable.columns.balance'),
        meta: { align: 'center' },
        cell: (info) => {
          const value = info.getValue<number>();
          return (
            <span
              dir="ltr"
              className={
                value > 0
                  ? 'text-error font-medium'
                  : 'text-success font-medium'
              }
            >
              {formatCurrency(value)}
            </span>
          );
        }
      },
      {
        accessorKey: 'createdAt',
        header: t('patientDetail.treatmentPlansTable.columns.createdAt'),
        cell: (info) => (
          <span className="text-text-secondary">
            {formatDate(i18n.language, info.getValue<string>())}
          </span>
        )
      },
      {
        id: 'invoice',
        header: t('patientDetail.treatmentPlansTable.columns.invoice'),
        cell: (info) => {
          const row = info.row.original;
          const isCreating = creatingInvoiceForPlanId === row.id;
          if (row.invoiceId && row.invoiceNumber) {
            return (
              <button
                type="button"
                onClick={(e) => handleInvoiceClick(row, e)}
                className="inline-flex items-center gap-1 text-primary hover:text-primary-hover transition-colors text-sm font-medium cursor-pointer"
              >
                <ReceiptIcon className="size-4" weight="duotone" />
                {row.invoiceNumber}
              </button>
            );
          }
          return (
            <Button
              variant="link"
              size="sm"
              prefixIcon={PlusIcon}
              loading={isCreating}
              onClick={(e) => handleCreateInvoice(row, e)}
              className="text-text-secondary hover:text-primary"
            >
              {isCreating
                ? t('patientDetail.treatmentPlansTable.invoice.creatingInvoice')
                : t('patientDetail.treatmentPlansTable.invoice.createInvoice')}
            </Button>
          );
        }
      },
      ...(canDeleteTreatmentPlans && props.onDeleteClick
        ? [
            {
              id: 'actions',
              header: '',
              cell: (info: { row: { original: TreatmentPlanRow } }) => {
                const row = info.row.original;
                const hasPayments = row.totalPaid > 0;
                if (hasPayments) {
                  return (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          disabled
                          className="p-2 rounded-lg text-text-tertiary/50 cursor-not-allowed"
                        >
                          <TrashIcon className="size-5" weight="bold" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {t(
                          'patientDetail.treatmentPlansTable.delete.hasPaymentsTooltip'
                        )}
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                return (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteClick(row, e)}
                    className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-text-secondary hover:text-destructive cursor-pointer"
                    title={t('common.delete')}
                  >
                    <TrashIcon className="size-5" weight="bold" />
                  </button>
                );
              }
            }
          ]
        : [])
    ],
    [
      t,
      i18n.language,
      getStatusLabel,
      creatingInvoiceForPlanId,
      handleInvoiceClick,
      handleCreateInvoice,
      canDeleteTreatmentPlans,
      props.onDeleteClick,
      handleDeleteClick
    ]
  );

  const openDialogIfReady = useCallback(
    (row?: TreatmentPlanRow) => {
      if (!isAppointmentsReady) {
        toast.info(t('patientDetail.treatmentPlansTable.loadingAppointments'), {
          duration: 2000
        });
        return;
      }
      props.onOpenDialog(row);
    },
    [isAppointmentsReady, props, t]
  );

  const labels = {
    entriesKey: 'patientDetail.treatmentPlansTable.labels.entries',
    entriesIcon: StethoscopeIcon,
    previousLabel: t('patientDetail.treatmentPlansTable.labels.previous'),
    nextLabel: t('patientDetail.treatmentPlansTable.labels.next'),
    documentsKey: 'patientDetail.treatmentPlansTable.labels.documents',
    emptyTitle: t('patientDetail.treatmentPlansTable.labels.emptyMessage'),
    emptyDescription: t(
      'patientDetail.treatmentPlansTable.labels.emptyDescription'
    ),
    emptyIcon: StethoscopeIcon
  };

  const handleRowClick = useCallback(
    (row: TreatmentPlanRow) => {
      openDialogIfReady(row);
    },
    [openDialogIfReady]
  );

  return {
    columns,
    data,
    labels,
    handleRowClick,
    isLoading: treatmentPlansQuery.isLoading,
    isError: treatmentPlansQuery.isError,
    isAppointmentsReady,
    onSortingChange: setSorting,
    initialSorting: sorting
  };
}
