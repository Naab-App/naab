import { lazy } from 'react';
import type { StockItemListItem } from '@/lib/convex/data/stock';
import {
  CalendarBlankIcon,
  PlusIcon,
  ReceiptIcon,
  XIcon
} from '@phosphor-icons/react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { SidebarLoadingOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-loading-overlay';
import { VisitsListContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visits-list-content';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

const loadDeleteConfirmationDialogModule = () =>
  import('@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog');

const LazyDeleteConfirmationDialog = lazy(() =>
  loadDeleteConfirmationDialogModule().then((module) => ({
    default: module.DeleteConfirmationDialog
  }))
);

interface SidebarVisitsProps {
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap?: Record<string, VisitStockItem[]>;
  onSelectStockItem?: (
    visitId: string,
    item: StockItemListItem,
    quantity: number
  ) => void;
  onRemoveStockItem?: (visitId: string, itemId: string) => void;
  onUpdateStockItemQuantity?: (
    visitId: string,
    stockItemId: string,
    quantity: number
  ) => void;
}

function CreateVisitButton(props: {
  useVisits: boolean;
  onClick: () => void;
  disabled: boolean;
  t: SidebarVisitsHook['t'];
}) {
  return (
    <Button
      variant="primary"
      size="lgTall"
      className="w-full justify-center gap-1.5"
      onClick={props.onClick}
      disabled={props.disabled}
    >
      <PlusIcon className="size-4" weight="bold" />
      {props.useVisits
        ? props.t('teethDiagram.newVisit')
        : props.t('teethDiagram.newInvoice')}
    </Button>
  );
}

export function SidebarVisits(props: SidebarVisitsProps) {
  const {
    t,
    diagram,
    useDrawerMode,
    direction,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    isFilterChanging,
    createVisit,
    isCreatingVisit,
    useVisits,
    pendingDeleteVisit,
    setPendingDeleteVisit,
    handleConfirmDelete,
    pendingDeleteTreatmentPlan,
    setPendingDeleteTreatmentPlan,
    handleConfirmDeleteTreatmentPlan,
    canCreateVisit
  } = props.sidebarVisits;

  const deleteDialog = (
    <LazyDeleteConfirmationDialog
      open={!!pendingDeleteVisit}
      onOpenChange={(open) => {
        if (!open) setPendingDeleteVisit(null);
      }}
      title={
        useVisits
          ? t('bigCalendar.deleteVisitDialog.title')
          : t('teethDiagram.deleteInvoiceDialog.title')
      }
      description={
        useVisits
          ? t('bigCalendar.deleteVisitDialog.description', {
              name: diagram.patient?.fullName ?? ''
            })
          : t('teethDiagram.deleteInvoiceDialog.description', {
              name: diagram.patient?.fullName ?? ''
            })
      }
      confirmLabel={
        useVisits
          ? t('bigCalendar.deleteVisitDialog.confirmButton')
          : t('teethDiagram.deleteInvoiceDialog.confirmButton')
      }
      onConfirm={handleConfirmDelete}
    />
  );

  const treatmentPlanDeleteDialog = (
    <LazyDeleteConfirmationDialog
      open={!!pendingDeleteTreatmentPlan}
      onOpenChange={(open) => {
        if (!open) setPendingDeleteTreatmentPlan(null);
      }}
      title={t('teethDiagram.deleteTreatmentPlanDialog.title')}
      description={
        pendingDeleteTreatmentPlan
          ? t('teethDiagram.deleteTreatmentPlanDialog.description', {
              title: pendingDeleteTreatmentPlan.title
            })
          : undefined
      }
      confirmLabel={t('teethDiagram.deleteTreatmentPlanDialog.confirmButton')}
      onConfirm={handleConfirmDeleteTreatmentPlan}
    >
      {pendingDeleteTreatmentPlan &&
      pendingDeleteTreatmentPlan.invoicePaidAmount > 0 ? (
        <div className="px-6 min-w-0 overflow-hidden">
          <p className="text-sm text-text-secondary wrap-break-word">
            {t(
              'teethDiagram.deleteTreatmentPlanDialog.descriptionPaidBalance',
              {
                amount: formatCurrency(
                  pendingDeleteTreatmentPlan.invoicePaidAmount
                )
              }
            )}
          </p>
        </div>
      ) : null}
    </LazyDeleteConfirmationDialog>
  );

  if (!useDrawerMode) {
    return (
      <>
        <div className="flex flex-col w-90 shrink-0 m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
          <div className="relative flex-1 min-h-0 h-full">
            <SidebarLoadingOverlay visible={isFilterChanging} />
            <div className="h-full">
              <VisitsListContent {...props} />
            </div>
          </div>
          {canCreateVisit && (
            <div className="p-2 border-t border-border-default">
              <CreateVisitButton
                useVisits={useVisits}
                onClick={createVisit}
                disabled={diagram.isCreatingVisit || isCreatingVisit}
                t={t}
              />
            </div>
          )}
        </div>
        <DeferredLazyRender
          isOpen={!!pendingDeleteVisit}
          keepMountedAfterOpen
          preloadAfterIdle
          preloadModule={loadDeleteConfirmationDialogModule}
          warmMountAfterIdle
        >
          {deleteDialog}
        </DeferredLazyRender>
        <DeferredLazyRender
          isOpen={!!pendingDeleteTreatmentPlan}
          keepMountedAfterOpen
          preloadAfterIdle
          preloadModule={loadDeleteConfirmationDialogModule}
          warmMountAfterIdle
        >
          {treatmentPlanDeleteDialog}
        </DeferredLazyRender>
      </>
    );
  }

  return (
    <>
      <Drawer
        open={isMobileSidebarOpen}
        onOpenChange={setIsMobileSidebarOpen}
        direction={direction === 'rtl' ? 'right' : 'left'}
      >
        <DrawerTrigger asChild>
          <Button
            type="button"
            variant="primary"
            size="equal"
            roundness="full"
            className={cn(
              'fixed z-40 size-14 shrink-0 rounded-3xl shadow-sm transition-transform duration-200 active:scale-95',
              'bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]',
              'ltr:end-[calc(0.75rem+env(safe-area-inset-end,0px))]',
              'rtl:start-[calc(0.75rem+env(safe-area-inset-start,0px))]'
            )}
          >
            {useVisits ? (
              <CalendarBlankIcon className="size-6.5" weight="duotone" />
            ) : (
              <ReceiptIcon className="size-6.5" weight="duotone" />
            )}
            <span className="sr-only">
              {useVisits
                ? t('patientDetail.tabs.visitHistory')
                : t('patientDetail.tabs.invoices')}
            </span>
          </Button>
        </DrawerTrigger>
        <DrawerContent
          side={direction === 'rtl' ? 'right' : 'left'}
          showCloseButton={false}
          className="p-0 w-fit max-w-fit sm:w-90 sm:max-w-90 border-0"
        >
          <div className="flex h-full min-h-0 flex-col bg-background-base safe-top safe-bottom">
            <DrawerHeader className="flex w-full flex-row items-center justify-between gap-0 px-4 py-3 border-b border-border-default">
              <DrawerTitle className="text-base">
                {useVisits
                  ? t('teethDiagram.visits')
                  : t('teethDiagram.invoices')}
              </DrawerTitle>
              <DrawerClose
                type="button"
                className="rounded-sm p-2 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              >
                <XIcon className="size-5" />
              </DrawerClose>
            </DrawerHeader>
            <div className="relative flex-1 min-h-0">
              <SidebarLoadingOverlay visible={isFilterChanging} />
              <div className="h-full overflow-y-auto hide-scrollbar">
                <VisitsListContent {...props} />
              </div>
            </div>
            {canCreateVisit && (
              <div
                className="shrink-0 px-2 pt-2 border-t border-border-default"
                style={{
                  paddingBottom:
                    'calc(1.5rem + env(safe-area-inset-bottom, 0px))'
                }}
              >
                <CreateVisitButton
                  useVisits={useVisits}
                  onClick={createVisit}
                  disabled={diagram.isCreatingVisit || isCreatingVisit}
                  t={t}
                />
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
      <DeferredLazyRender
        isOpen={!!pendingDeleteVisit}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteConfirmationDialogModule}
        warmMountAfterIdle
      >
        {deleteDialog}
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={!!pendingDeleteTreatmentPlan}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteConfirmationDialogModule}
        warmMountAfterIdle
      >
        {treatmentPlanDeleteDialog}
      </DeferredLazyRender>
    </>
  );
}
