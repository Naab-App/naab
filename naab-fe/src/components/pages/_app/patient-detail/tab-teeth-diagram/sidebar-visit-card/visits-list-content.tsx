import { memo } from 'react';
import type { VisitsListContentProps } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visits-list-content';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import { isOptimisticTreatmentPlanId } from '@/lib/convex/data/treatment-plans/optimistics';
import type { VisitResponse } from '@/lib/convex/data/visits';
import {
  CalendarBlankIcon,
  CalendarIcon,
  ReceiptIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import { SidebarVisitCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import { SidebarTreatmentPlanCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/sidebar-treatment-plan-card';
import { VisitCardShell } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-shell';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { VisitCardPickersCoordinatorProvider } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-card-pickers-coordinator';
import {
  canPayVisitInvoice,
  useVisitsListContent
} from '@/hooks/pages/_app/patient-detail/visits-list-content';

function VisitsListContentComponent(props: VisitsListContentProps) {
  const {
    t,
    locale,
    diagram,
    sidebarListItems,
    handlePayInvoice,
    handlePayTreatmentPlanInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation,
    useVisits,
    visitRefs,
    treatmentPlanRefs,
    handleRequestDelete,
    handleRequestDeleteTreatmentPlan,
    canDeleteVisit,
    canDeleteTreatmentPlan,
    canViewInvoiceForVisit,
    canViewInvoiceForTreatmentPlan,
    canPayInvoiceForVisit,
    canPayInvoiceForTreatmentPlan,
    collapsedTreatmentPlanIds,
    toggleTreatmentPlanCollapsed,
    createVisitInTreatmentPlan,
    canCreateTreatmentPlanFromVisit,
    isCreatingTreatmentPlanFromVisit,
    highlightedTreatmentPlanId
  } = props.sidebarVisits;
  const visitsListContent = useVisitsListContent(props);

  const renderVisitCard = (
    visit: VisitResponse,
    variant: 'standalone' | 'nested',
    paymentInvoice: InvoiceListItem | null
  ) => {
    const visitRenderId = diagram.getVisitRenderId(visit.id);
    const stableVisitCardActions = visitsListContent.getVisitCardActions(
      visit.id
    );
    const stableStockItems = visitsListContent.getStableStockItems(visit.id);
    const isNotificationHighlighted =
      props.sidebarVisits.highlightedVisitId === visit.id;
    const canViewInvoice = canViewInvoiceForVisit(visit);

    return (
      <div key={visitRenderId} className="w-full">
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <VisitCardShell
              visitId={visit.id}
              variant={variant}
              allowOverflow={isNotificationHighlighted}
              visitRefs={visitRefs}
            >
              <SidebarVisitCard
                visit={visit}
                isSelected={diagram.selectedVisitId === visit.id}
                isNotificationHighlighted={isNotificationHighlighted}
                isLocked={diagram.isVisitLocked(visit)}
                onSelect={stableVisitCardActions.onSelect}
                onDelete={stableVisitCardActions.onDelete}
                onPayInvoice={stableVisitCardActions.onPayInvoice}
                paymentInvoice={paymentInvoice}
                canViewInvoice={canViewInvoice}
                onUpdateVisit={diagram.updateVisit}
                stockItems={stableStockItems}
                dentists={diagram.dentistOptions}
                branches={diagram.branchOptions}
                isDentistsLoading={diagram.isDentistsLoading}
                isBranchesLoading={diagram.isBranchesLoading}
                t={t}
                locale={locale}
                useVisits={variant === 'nested' ? true : useVisits}
                variant={variant}
                onAddVisit={
                  variant === 'standalone' && canCreateTreatmentPlanFromVisit
                    ? stableVisitCardActions.onAddVisit
                    : undefined
                }
                reserveAddVisitSlot={variant === 'standalone' && useVisits}
                isAddVisitDisabled={isCreatingTreatmentPlanFromVisit(visit.id)}
              />
            </VisitCardShell>
          </ContextMenuTrigger>
          <ContextMenuContent>
            {useVisits ? (
              <ContextMenuItem
                icon={<CalendarIcon weight="duotone" />}
                onSelect={handleGoToCalendar}
              >
                {t('teethDiagram.contextMenu.goToCalendar')}
              </ContextMenuItem>
            ) : null}
            <ContextMenuItem
              icon={<UserIcon weight="duotone" />}
              onSelect={handleGoToPatientInformation}
            >
              {t('teethDiagram.contextMenu.goToPatientInformation')}
            </ContextMenuItem>
            {canPayInvoiceForVisit(visit) &&
            canPayVisitInvoice(visit) &&
            paymentInvoice ? (
              <ContextMenuItem
                icon={<ReceiptIcon weight="duotone" />}
                onSelect={() => handlePayInvoice(paymentInvoice)}
              >
                {t('teethDiagram.payInvoice')}
              </ContextMenuItem>
            ) : null}
            {canDeleteVisit ? (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem
                  destructive
                  icon={<TrashIcon weight="duotone" />}
                  onSelect={() => handleRequestDelete(visit)}
                >
                  {t('common.delete')}
                </ContextMenuItem>
              </>
            ) : null}
          </ContextMenuContent>
        </ContextMenu>
      </div>
    );
  };

  return (
    <VisitCardPickersCoordinatorProvider>
      <div className="h-full space-y-1.5">
        <div
          ref={visitsListContent.listContainerRef}
          className="h-full space-y-1.5 overflow-y-auto px-2 pt-2 pb-2 hide-scrollbar"
        >
          {visitsListContent.isEmpty ? (
            <div className="flex h-full items-center justify-center py-8">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    {useVisits ? (
                      <CalendarBlankIcon className="size-5" weight="duotone" />
                    ) : (
                      <ReceiptIcon className="size-5" weight="duotone" />
                    )}
                  </EmptyMedia>
                  <EmptyTitle>
                    {useVisits
                      ? t('teethDiagram.noVisits')
                      : t('teethDiagram.noInvoices')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {t(
                      'teethDiagram.dropToCreate',
                      'Drop a treatment on a tooth to start'
                    )}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : null}
          {sidebarListItems.map((item) => {
            if (item.type === 'visit') {
              return renderVisitCard(
                item.visit,
                'standalone',
                item.paymentInvoice
              );
            }

            const isOptimisticTreatmentPlan = isOptimisticTreatmentPlanId(
              item.plan.id
            );

            return (
              <div key={item.renderId} className="w-full">
                <SidebarTreatmentPlanCard
                  title={item.plan.title}
                  isCollapsed={collapsedTreatmentPlanIds.has(item.plan.id)}
                  totalPrice={item.totalPrice}
                  invoicePaidAmount={item.invoicePaidAmount}
                  canViewInvoice={canViewInvoiceForTreatmentPlan(item)}
                  canPayInvoice={canPayInvoiceForTreatmentPlan(item)}
                  treatmentPlanId={item.plan.id}
                  invoiceId={item.invoiceId}
                  invoiceStatus={item.invoiceStatus}
                  paymentInvoice={item.paymentInvoice}
                  canDelete={
                    canDeleteTreatmentPlan &&
                    !item.plan.id.startsWith('local-treatment-plan-') &&
                    !isOptimisticTreatmentPlan
                  }
                  canCreateVisit={
                    canCreateTreatmentPlanFromVisit &&
                    !isOptimisticTreatmentPlan
                  }
                  isHighlighted={highlightedTreatmentPlanId === item.plan.id}
                  setCardRef={(element) => {
                    if (element) {
                      treatmentPlanRefs.current.set(item.plan.id, element);
                    } else {
                      treatmentPlanRefs.current.delete(item.plan.id);
                    }
                  }}
                  onRequestDelete={() => {
                    handleRequestDeleteTreatmentPlan({
                      planId: item.plan.id,
                      title: item.plan.title,
                      invoicePaidAmount: canViewInvoiceForTreatmentPlan(item)
                        ? item.invoicePaidAmount
                        : 0,
                      visitIds: item.visits.map((visit) => visit.id)
                    });
                  }}
                  onToggleCollapse={() => {
                    toggleTreatmentPlanCollapsed(item.plan.id);
                  }}
                  onCreateVisit={() => {
                    createVisitInTreatmentPlan(item.plan.id);
                  }}
                  onPayInvoice={(invoice) => {
                    handlePayTreatmentPlanInvoice(invoice);
                  }}
                  t={t}
                >
                  {item.visits.map((visit) =>
                    renderVisitCard(visit, 'nested', item.paymentInvoice)
                  )}
                </SidebarTreatmentPlanCard>
              </div>
            );
          })}
        </div>
      </div>
    </VisitCardPickersCoordinatorProvider>
  );
}

function areVisitsListContentPropsEqual(
  previousProps: VisitsListContentProps,
  nextProps: VisitsListContentProps
): boolean {
  const previous = previousProps.sidebarVisits;
  const next = nextProps.sidebarVisits;

  return (
    previous.t === next.t &&
    previous.locale === next.locale &&
    previous.diagram.selectedVisitId === next.diagram.selectedVisitId &&
    previous.diagram.getVisitRenderId === next.diagram.getVisitRenderId &&
    previous.diagram.isVisitLocked === next.diagram.isVisitLocked &&
    previous.diagram.selectVisit === next.diagram.selectVisit &&
    previous.diagram.updateVisit === next.diagram.updateVisit &&
    previous.diagram.dentistOptions === next.diagram.dentistOptions &&
    previous.diagram.branchOptions === next.diagram.branchOptions &&
    previous.diagram.isDentistsLoading === next.diagram.isDentistsLoading &&
    previous.diagram.isBranchesLoading === next.diagram.isBranchesLoading &&
    previous.diagram.isLoading === next.diagram.isLoading &&
    previous.sidebarListItems === next.sidebarListItems &&
    previous.handlePayInvoice === next.handlePayInvoice &&
    previous.handlePayTreatmentPlanInvoice ===
      next.handlePayTreatmentPlanInvoice &&
    previous.handleGoToCalendar === next.handleGoToCalendar &&
    previous.handleGoToPatientInformation ===
      next.handleGoToPatientInformation &&
    previous.useVisits === next.useVisits &&
    previous.visitRefs === next.visitRefs &&
    previous.treatmentPlanRefs === next.treatmentPlanRefs &&
    previous.handleRequestDelete === next.handleRequestDelete &&
    previous.handleRequestDeleteTreatmentPlan ===
      next.handleRequestDeleteTreatmentPlan &&
    previous.canDeleteVisit === next.canDeleteVisit &&
    previous.canDeleteTreatmentPlan === next.canDeleteTreatmentPlan &&
    previous.canViewInvoiceForVisit === next.canViewInvoiceForVisit &&
    previous.canViewInvoiceForTreatmentPlan ===
      next.canViewInvoiceForTreatmentPlan &&
    previous.canPayInvoiceForVisit === next.canPayInvoiceForVisit &&
    previous.canPayInvoiceForTreatmentPlan ===
      next.canPayInvoiceForTreatmentPlan &&
    previous.collapsedTreatmentPlanIds === next.collapsedTreatmentPlanIds &&
    previous.toggleTreatmentPlanCollapsed ===
      next.toggleTreatmentPlanCollapsed &&
    previous.createVisitInTreatmentPlan === next.createVisitInTreatmentPlan &&
    previous.createTreatmentPlanFromVisit ===
      next.createTreatmentPlanFromVisit &&
    previous.canCreateTreatmentPlanFromVisit ===
      next.canCreateTreatmentPlanFromVisit &&
    previous.isCreatingTreatmentPlanFromVisit ===
      next.isCreatingTreatmentPlanFromVisit &&
    previous.isTreatmentPlansLoading === next.isTreatmentPlansLoading &&
    previous.highlightedTreatmentPlanId === next.highlightedTreatmentPlanId &&
    previousProps.stockItemsMap === nextProps.stockItemsMap
  );
}

export const VisitsListContent = memo(
  VisitsListContentComponent,
  areVisitsListContentPropsEqual
);
