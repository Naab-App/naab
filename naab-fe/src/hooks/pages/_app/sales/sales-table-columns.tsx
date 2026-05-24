import type { ReactNode } from 'react';
import type { InvoiceListItem, InvoiceStatus } from '@/lib/convex/data/invoices';
import {
  CheckCircleIcon,
  ClockIcon,
  PercentIcon,
  StarIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  getInvoiceDentistName,
  getPatientFullName,
  isNewInvoice
} from '@/hooks/pages/_app/sales/sales-table.helpers';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';
import { formatInvoiceDisplayId } from '@naab/shared/invoice-display';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'success'
  | 'warning';

const INVOICE_STATUS_META = {
  pending: {
    variant: 'warning',
    icon: <ClockIcon weight="bold" />
  },
  partial: {
    variant: 'default',
    icon: <PercentIcon weight="bold" />
  },
  paid: {
    variant: 'success',
    icon: <CheckCircleIcon weight="bold" />
  }
} satisfies Record<string, { variant: BadgeVariant; icon: ReactNode }>;

export interface BuildSalesTableColumnsParams {
  t: TFunction;
  language: string;
  isSingleBranchMode: boolean;
}

export function buildSalesTableColumns(
  params: BuildSalesTableColumnsParams
): ColumnDef<InvoiceListItem>[] {
  const { t, language, isSingleBranchMode } = params;

  return [
    {
      accessorKey: 'invoiceNumber',
      header: t('sales.table.columns.invoiceNumber'),
      meta: {
        filterType: 'string',
        filterLabel: t('sales.table.columns.invoiceNumber')
      },
      cell: (info) => {
        const invoice = info.row.original;
        const isNew = isNewInvoice(invoice.createdAt);

        return (
          <div className="flex items-center gap-2">
            <TruncateText
              dir="ltr"
              className="text-text-primary max-w-32 font-medium"
            >
              {formatInvoiceDisplayId(String(invoice.invoiceNumber))}
            </TruncateText>
            {isNew && (
              <Badge variant="secondary" icon={<StarIcon weight="fill" />}>
                {t('sales.table.newBadge')}
              </Badge>
            )}
          </div>
        );
      }
    },
    {
      accessorKey: 'patient',
      header: t('sales.table.columns.patientName'),
      meta: {
        filterFieldId: 'patientName',
        filterType: 'string',
        filterLabel: t('sales.table.columns.patientName')
      },
      cell: (info) => {
        const invoice = info.row.original;
        const patientName = getPatientFullName(invoice.patient);

        return (
          <div className="flex min-w-0 max-w-48 items-center gap-3">
            <UserAvatar name={patientName} size="md" />
            <TruncateText className="font-medium text-secondary-foreground">
              {patientName}
            </TruncateText>
          </div>
        );
      }
    },
    {
      id: 'dentist',
      accessorFn: (row) => getInvoiceDentistName(row),
      header: t('common.dentist'),
      meta: { filterable: false },
      cell: (info) => (
        <TruncateText className="text-text-secondary block">
          {info.getValue<string>()}
        </TruncateText>
      )
    },
    ...(!isSingleBranchMode
      ? [
          {
            accessorKey: 'branchName',
            header: t('sales.table.columns.branch'),
            meta: { filterable: false },
            cell: (info) => {
              const invoice = info.row.original;
              const branchName = invoice.branchName?.trim();

              return (
                <TruncateText className="text-text-secondary block max-w-48">
                  {branchName || '-'}
                </TruncateText>
              );
            }
          } satisfies ColumnDef<InvoiceListItem>
        ]
      : []),
    {
      accessorKey: 'createdAt',
      header: t('sales.table.columns.createdAt'),
      meta: { filterable: false },
      cell: (info) => (
        <span className="text-text-primary">
          {formatDate(language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'totalAmount',
      header: t('sales.table.columns.totalAmount'),
      meta: {
        filterType: 'number',
        filterLabel: t('sales.table.columns.totalAmount')
      },
      cell: (info) => (
        <span className="text-text-primary font-medium">
          {formatCurrency(info.getValue<number>())}
        </span>
      )
    },
    {
      accessorKey: 'balance',
      header: t('sales.table.columns.balance'),
      meta: {
        filterType: 'number',
        filterLabel: t('sales.table.columns.balance')
      },
      cell: (info) => {
        const balance = info.getValue<number>();
        const colorClass = balance > 0 ? 'text-red-500' : 'text-green-600';

        return (
          <span className={cn('font-medium', colorClass)}>
            {formatCurrency(balance)}
          </span>
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('sales.table.columns.status'),
      meta: {
        filterType: 'enum',
        filterLabel: t('sales.table.columns.status'),
        filterOptions: (['pending', 'partial', 'paid'] as const).map(
          (value) => ({
            label: t(`sales.table.status.${value}`),
            value
          })
        )
      },
      cell: (info) => {
        const status = info.getValue<InvoiceStatus>();
        const meta =
          INVOICE_STATUS_META[status as keyof typeof INVOICE_STATUS_META] ??
          INVOICE_STATUS_META.pending;

        return (
          <Badge variant={meta.variant} icon={meta.icon}>
            {t(`sales.table.status.${status}`)}
          </Badge>
        );
      }
    },
    {
      id: 'actions',
      header: '',
      enableSorting: false,
      meta: { actionsWidth: 132 }
    }
  ];
}
