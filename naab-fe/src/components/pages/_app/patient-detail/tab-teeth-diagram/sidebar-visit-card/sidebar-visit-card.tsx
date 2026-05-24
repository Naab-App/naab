import { memo } from 'react';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { VisitResponse } from '@/lib/convex/data/visits';
import type { TFunction } from 'i18next';
import { SidebarCardFooter } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/sidebar-card-footer';
import {
  SidebarGhostAction,
  SidebarGhostActionPlaceholder
} from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/sidebar-ghost-action';
import { SidebarVisitCardHeader } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/sidebar-visit-card-header';
import { SidebarVisitCardSummary } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/sidebar-visit-card-summary';
import { sidebarVisitCardRootClass } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-styles';
import { useSidebarVisitCardView } from '@/hooks/pages/_app/patient-detail/sidebar-visit-card-view';
import { useSidebarVisitCard } from '@/hooks/pages/_app/patient-detail/sidebar-visit-card';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';

interface SidebarVisitCardProps {
  visit: VisitResponse;
  isSelected: boolean;
  isLocked: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice?: (invoice: InvoiceListItem) => Promise<void> | void;
  paymentInvoice?: InvoiceListItem | null;
  hasPaymentPermission?: boolean;
  canViewInvoice?: boolean;
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  stockItems: VisitStockItem[];
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  isDentistsLoading: boolean;
  isBranchesLoading: boolean;
  t: TFunction;
  locale: string;
  useVisits?: boolean;
  variant?: 'standalone' | 'nested';
  onAddVisit?: () => void;
  reserveAddVisitSlot?: boolean;
  isAddVisitDisabled?: boolean;
  isNotificationHighlighted?: boolean;
}

export const SidebarVisitCard = memo(function SidebarVisitCard(
  props: SidebarVisitCardProps
) {
  const sidebarVisitCard = useSidebarVisitCard({
    visit: props.visit,
    branches: props.branches,
    stockItems: props.stockItems,
    onUpdateVisit: props.onUpdateVisit,
    onPayInvoice: props.onPayInvoice,
    paymentInvoice: props.paymentInvoice
  });
  const view = useSidebarVisitCardView({
    variant: props.variant,
    useVisits: props.useVisits,
    isSelected: props.isSelected,
    onSelect: props.onSelect,
    onAddVisit: props.onAddVisit,
    reserveAddVisitSlot: props.reserveAddVisitSlot,
    canViewInvoice: props.canViewInvoice
  });

  return (
    <div
      dir={view.cardDir}
      onPointerDown={view.selectPress.onPointerDown}
      onPointerUp={view.selectPress.onPointerUp}
      onPointerCancel={view.selectPress.onPointerCancel}
      onClick={view.selectPress.onClick}
      style={view.outerShellStyle}
      className={cn(
        sidebarVisitCardRootClass,
        'cursor-pointer overflow-hidden',
        view.layoutEnabled && props.isSelected && 'ring-1 ring-primary/10',
        props.isNotificationHighlighted && 'animate-highlight-pulse',
        view.isNested && 'border border-border-default text-start',
        view.isNested &&
          props.isSelected &&
          'border-[color:color-mix(in_srgb,var(--primary)_75%,var(--border-default))]'
      )}
    >
      <div className={cn('flex flex-col', view.layoutEnabled && 'gap-2')}>
        <div
          className="flex flex-col gap-2 bg-background-base shadow-none transition-colors duration-300"
          style={view.visitBodyStyle}
        >
          {view.showVisitHeader ? (
            <SidebarVisitCardHeader
              deleteTooltip={props.t('common.delete')}
              locale={props.locale}
              notScheduledLabel={props.t('teethDiagram.notScheduled')}
              onDelete={props.onDelete}
              t={props.t}
              visit={props.visit}
            />
          ) : null}
          <SidebarVisitCardSummary
            dentists={props.dentists}
            branches={props.branches}
            isDentistsLoading={props.isDentistsLoading}
            isBranchesLoading={props.isBranchesLoading}
            sidebarVisitCard={sidebarVisitCard}
            t={props.t}
            visit={props.visit}
          />
        </div>
        {view.showAddVisitButton ? (
          <div className="px-4 pb-2">
            <SidebarGhostAction
              label={props.t('teethDiagram.addNewVisitGhost')}
              disabled={props.isAddVisitDisabled}
              onClick={() => {
                props.onAddVisit?.();
              }}
            />
          </div>
        ) : view.showAddVisitSlot ? (
          <SidebarGhostActionPlaceholder />
        ) : null}
      </div>
      {view.showFooter ? (
        <SidebarCardFooter
          totalPrice={props.visit.totalPrice}
          invoiceId={props.visit.invoiceId}
          invoicePaidAmount={props.visit.invoicePaidAmount}
          canViewInvoiceAmount={view.canViewInvoice}
          canPay={
            sidebarVisitCard.canPayInvoice &&
            view.canViewInvoice &&
            (props.hasPaymentPermission ?? true)
          }
          payLabel={props.t('teethDiagram.payInvoice')}
          onPayInvoice={sidebarVisitCard.handlePayInvoice}
        />
      ) : null}
    </div>
  );
});
