import type { DataTableRowActionsConfig } from '@/@types/common/data-table';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import {
  CalendarCheckIcon,
  CaretDownIcon,
  CaretRightIcon,
  EyeIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import type { useInvoicePermissions } from '@/hooks/common/invoice-permissions';
import type { usePermissions } from '@/hooks/common/permissions';
import type { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import { invoiceHasOrderItemsForPreview } from '@/hooks/pages/_app/sales/sales-table.helpers';

export interface BuildSalesTableRowActionsParams {
  t: TFunction;
  isMobile: boolean;
  expandedRows: Set<string>;
  canExpand: (invoice: InvoiceListItem) => boolean;
  onDeleteInvoice?: (invoice: InvoiceListItem) => void;
  invoicePermissions: ReturnType<typeof useInvoicePermissions>;
  permissions: ReturnType<typeof usePermissions>;
  visitsTreatmentPlansPermissions: ReturnType<
    typeof useVisitsTreatmentPlansPermissions
  >;
  handlePreview: (invoice: InvoiceListItem) => void;
  handleNavigateToPatient: (invoice: InvoiceListItem) => void;
  handleNavigateToRelatedRecord: (invoice: InvoiceListItem) => void;
  toggleRowExpansion: (rowId: string) => void;
}

export function buildSalesTableRowActions(
  params: BuildSalesTableRowActionsParams
): DataTableRowActionsConfig<InvoiceListItem> {
  const {
    t,
    isMobile,
    expandedRows,
    canExpand,
    onDeleteInvoice,
    invoicePermissions,
    permissions,
    visitsTreatmentPlansPermissions,
    handlePreview,
    handleNavigateToPatient,
    handleNavigateToRelatedRecord,
    toggleRowExpansion
  } = params;

  return {
    mode: 'inline',
    inlineStyle: 'icon',
    enableRowContextMenu: !isMobile,
    actionsColumnWidth: 132,
    getActions: (invoice) => {
      const canDelete =
        !!onDeleteInvoice &&
        invoicePermissions.canDeleteForDentist(invoice.dentistId);
      const canOpenPatientDetails = !!invoice.patientId;
      const canOpenRelatedRecord =
        permissions.isPermissionsReady &&
        visitsTreatmentPlansPermissions.canView &&
        !!invoice.patientId &&
        !!(invoice.visitId || invoice.treatmentPlanId);
      const canExpandRow = canExpand(invoice);
      const expanded = expandedRows.has(invoice.id);
      const showExpandedIcon = expanded;
      const canPreviewInvoice = invoiceHasOrderItemsForPreview(invoice);

      return [
        ...(canOpenRelatedRecord
          ? [
              {
                key: 'viewRelatedRecord',
                label: invoice.treatmentPlanId
                  ? t('sales.table.actions.viewRelatedTreatmentPlan')
                  : t('sales.table.actions.viewRelatedVisit'),
                icon: CalendarCheckIcon,
                hideInInline: true,
                onClick: () => handleNavigateToRelatedRecord(invoice)
              }
            ]
          : []),
        {
          key: 'preview',
          label: t('sales.table.actions.preview'),
          icon: EyeIcon,
          inlineButtonClassName: canPreviewInvoice
            ? 'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50'
            : 'text-text-tertiary/50',
          disabled: !canPreviewInvoice,
          disabledReason: canPreviewInvoice
            ? undefined
            : t('sales.table.actions.previewDisabledNoItems'),
          hideInDropdown: !canPreviewInvoice,
          onClick: () => {
            if (!canPreviewInvoice) {
              return;
            }
            void handlePreview(invoice);
          }
        },
        {
          key: 'togglePayments',
          label: t('sales.table.actions.togglePayments'),
          icon: showExpandedIcon ? (
            <CaretDownIcon className="size-5" weight="bold" />
          ) : (
            <CaretRightIcon className="size-5 rtl:rotate-180" weight="bold" />
          ),
          hideInDropdown: true,
          disabled: !canExpandRow,
          inlineButtonClassName: canExpandRow
            ? 'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50'
            : 'text-text-tertiary/50',
          onClick: () => {
            if (!canExpandRow) {
              return;
            }
            toggleRowExpansion(invoice.id);
          }
        },
        ...(canOpenPatientDetails
          ? [
              {
                key: 'viewPatient',
                label: t('bigCalendar.eventActions.viewPatient'),
                icon: UserIcon,
                hideInInline: true,
                onClick: () => handleNavigateToPatient(invoice)
              }
            ]
          : []),
        ...(canDelete
          ? [
              {
                key: 'delete',
                label: t('sales.table.actions.delete'),
                icon: TrashIcon,
                destructive: true,
                hideInInline: true,
                onClick: () => onDeleteInvoice?.(invoice)
              }
            ]
          : []),
      ];
    }
  };
}
