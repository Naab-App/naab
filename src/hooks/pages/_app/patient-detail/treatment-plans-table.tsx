import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  DotsThreeVerticalIcon,
  PlusCircleIcon,
  ReceiptIcon,
  StethoscopeIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { InvoiceStatus } from '@/api/invoices/types';
import type {
  GetTreatmentPlansQueryParams,
  TreatmentPlanListResponse
} from '@/api/treatment-plans/types';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import { getSortingParams, usePermissions } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { formatCurrency, formatDate } from '@/utils/common';

const treatmentPlanSortFieldMap = {
  title: 'title',
  dentistName: 'dentistName',
  status: 'status',
  estimatedCost: 'estimatedCost',
  balance: 'balance',
  createdAt: 'createdAt'
} as const;

type TreatmentPlanSortField =
  | 'createdAt'
  | 'title'
  | 'dentistName'
  | 'status'
  | 'estimatedCost'
  | 'balance';

const DEFAULT_PAGE_SIZE = 10;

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { isDentist, dentistId, hasPermission } = usePermissions();
  const canDeleteTreatmentPlans = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_DELETE
  );

  const sortingParams = getSortingParams<TreatmentPlanSortField>(sorting, treatmentPlanSortFieldMap);

  const queryParams = useMemo(() => {
    const params: GetTreatmentPlansQueryParams = {
      patientId,
      include: 'procedures',
      page,
      limit: pageSize
    };
    if (isDentist && dentistId) {
      params.dentistId = dentistId;
    }
    if (sortingParams.sortBy) {
      params.sortBy = sortingParams.sortBy;
      params.sortOrder = sortingParams.sortOrder;
    }
    return params;
  }, [patientId, isDentist, dentistId, sortingParams.sortBy, sortingParams.sortOrder, page, pageSize]);

  const treatmentPlansQuery = api.treatmentPlans.hooks.useGetTreatmentPlans(
    queryParams,
    { enabled: !!patientId }
  );


  const appointmentsQuery = useQuery({
    ...api.appointments.queryOptions.list({ patientId, limit: 100 }),
    enabled: !!patientId
  });

  const isAppointmentsReady =
    appointmentsQuery.isSuccess || appointmentsQuery.isError;

  const createInvoiceMutation = api.invoices.hooks.useCreateInvoice({
    onSuccess: () => {
      toast.success(
        t('patientDetail.treatmentPlansTable.invoice.createSuccess')
      );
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

  useEffect(() => {
    if (!creatingInvoiceForPlanId) return;
    const plan = data.find((row) => row.id === creatingInvoiceForPlanId);
    if (plan?.invoiceId) {
      setCreatingInvoiceForPlanId(null);
    }
  }, [data, creatingInvoiceForPlanId]);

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
              <Button
                variant="link"
                size="sm"
                prefixIcon={ReceiptIcon}
                prefixIconProps={{ className: 'size-4' }}
                onClick={(e) => handleInvoiceClick(row, e)}
                className="text-primary hover:text-primary-hover"
              >
                {row.invoiceNumber}
              </Button>
            );
          }
          return (
            <Button
              variant="link"
              size="sm"
              prefixIcon={PlusCircleIcon}
              loading={isCreating}
              disabled={!!creatingInvoiceForPlanId && !isCreating}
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
              return (
                <Menu>
                  <MenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="equal"
                        className="size-9"
                        aria-label={t('common.menu')}
                      />
                    }
                    onClick={(event) => event.stopPropagation()}
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    <DotsThreeVerticalIcon className="size-5" />
                  </MenuTrigger>
                  <MenuPopup align="end" className="w-40">
                    <MenuItem
                      className="cursor-pointer"
                      variant="destructive"
                      disabled={hasPayments}
                      onClick={(event) => handleDeleteClick(row, event)}
                    >
                      <TrashIcon className="size-4" />
                      {t('common.delete')}
                    </MenuItem>
                  </MenuPopup>
                </Menu>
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

  const handleSortingChange = useCallback((newSorting: SortingState) => {
    setSorting(newSorting);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const serverPagination: ServerPaginationConfig = {
    page,
    pageSize,
    total: treatmentPlansQuery.data?.meta?.total,
    onPageChange: handlePageChange,
    onPageSizeChange: handlePageSizeChange
  };

  return {
    columns,
    data,
    labels,
    handleRowClick,
    isLoading: treatmentPlansQuery.isLoading,
    isFetching: treatmentPlansQuery.isFetching,
    isError: treatmentPlansQuery.isError,
    isAppointmentsReady,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    serverPagination
  };
}
