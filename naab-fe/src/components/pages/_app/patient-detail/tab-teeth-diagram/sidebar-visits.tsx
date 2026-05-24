import type { StockItemListItem } from '@/lib/convex/data/stock';
import {
  CalendarBlankIcon,
  PlusIcon,
  ReceiptIcon,
  XIcon
} from '@phosphor-icons/react';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog';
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

function getDrawerSide(direction: SidebarVisitsHook['direction']) {
  return direction === 'rtl' ? 'right' : 'left';
}

function CreateVisitButton(props: {
  sidebarVisits: SidebarVisitsHook;
}) {
  const label = props.sidebarVisits.useVisits
    ? props.sidebarVisits.t('teethDiagram.newVisit')
    : props.sidebarVisits.t('teethDiagram.newInvoice');
  const isDisabled =
    props.sidebarVisits.diagram.isCreatingVisit ||
    props.sidebarVisits.isCreatingVisit;

  return (
    <Button
      variant="primary"
      size="lgTall"
      className="w-full justify-center gap-1.5"
      onClick={props.sidebarVisits.createVisit}
      disabled={isDisabled}
    >
      <PlusIcon className="size-4" weight="bold" />
      {label}
    </Button>
  );
}

function SidebarVisitsDeleteDialogs(props: {
  sidebarVisits: SidebarVisitsHook;
}) {
  const patientName = props.sidebarVisits.diagram.patient?.fullName ?? '';

  return (
    <>
      <DeleteConfirmationDialog
        open={!!props.sidebarVisits.pendingDeleteVisit}
        onOpenChange={(open) => {
          if (!open) props.sidebarVisits.setPendingDeleteVisit(null);
        }}
        title={
          props.sidebarVisits.useVisits
            ? props.sidebarVisits.t('bigCalendar.deleteVisitDialog.title')
            : props.sidebarVisits.t('teethDiagram.deleteInvoiceDialog.title')
        }
        description={
          props.sidebarVisits.useVisits
            ? props.sidebarVisits.t('bigCalendar.deleteVisitDialog.description', {
                name: patientName
              })
            : props.sidebarVisits.t('teethDiagram.deleteInvoiceDialog.description', {
                name: patientName
              })
        }
        confirmLabel={
          props.sidebarVisits.useVisits
            ? props.sidebarVisits.t('bigCalendar.deleteVisitDialog.confirmButton')
            : props.sidebarVisits.t('teethDiagram.deleteInvoiceDialog.confirmButton')
        }
        onConfirm={props.sidebarVisits.handleConfirmDelete}
      />
      <DeleteConfirmationDialog
        open={!!props.sidebarVisits.pendingDeleteTreatmentPlan}
        onOpenChange={(open) => {
          if (!open) {
            props.sidebarVisits.setPendingDeleteTreatmentPlan(null);
          }
        }}
        title={props.sidebarVisits.t('teethDiagram.deleteTreatmentPlanDialog.title')}
        description={
          props.sidebarVisits.pendingDeleteTreatmentPlan
            ? props.sidebarVisits.t(
                'teethDiagram.deleteTreatmentPlanDialog.description',
                {
                  title: props.sidebarVisits.pendingDeleteTreatmentPlan.title
                }
              )
            : undefined
        }
        confirmLabel={props.sidebarVisits.t(
          'teethDiagram.deleteTreatmentPlanDialog.confirmButton'
        )}
        onConfirm={props.sidebarVisits.handleConfirmDeleteTreatmentPlan}
      >
        {props.sidebarVisits.pendingDeleteTreatmentPlan &&
        props.sidebarVisits.pendingDeleteTreatmentPlan.invoicePaidAmount > 0 ? (
          <div className="px-6 min-w-0 overflow-hidden">
            <p className="text-sm text-text-secondary wrap-break-word">
              {props.sidebarVisits.t(
                'teethDiagram.deleteTreatmentPlanDialog.descriptionPaidBalance',
                {
                  amount: formatCurrency(
                    props.sidebarVisits.pendingDeleteTreatmentPlan
                      .invoicePaidAmount
                  )
                }
              )}
            </p>
          </div>
        ) : null}
      </DeleteConfirmationDialog>
    </>
  );
}

function SidebarVisitsListSection(props: SidebarVisitsProps & {
  listClassName?: string;
}) {
  return (
    <div className="relative flex-1 min-h-0">
      <SidebarLoadingOverlay
        visible={props.sidebarVisits.isFilterChanging}
      />
      <div className={cn('h-full', props.listClassName)}>
        <VisitsListContent {...props} />
      </div>
    </div>
  );
}

function SidebarVisitsCreateFooter(props: {
  sidebarVisits: SidebarVisitsHook;
  className?: string;
}) {
  if (!props.sidebarVisits.canCreateVisit) {
    return null;
  }

  return (
    <div
      className={cn(
        'border-t border-border-default',
        props.className ?? 'p-2'
      )}
    >
      <CreateVisitButton sidebarVisits={props.sidebarVisits} />
    </div>
  );
}

export function SidebarVisits(props: SidebarVisitsProps) {
  const deleteDialogs = (
    <SidebarVisitsDeleteDialogs sidebarVisits={props.sidebarVisits} />
  );
  const listTitle = props.sidebarVisits.useVisits
    ? props.sidebarVisits.t('teethDiagram.visits')
    : props.sidebarVisits.t('teethDiagram.invoices');
  const fabLabel = props.sidebarVisits.useVisits
    ? props.sidebarVisits.t('patientDetail.tabs.visitHistory')
    : props.sidebarVisits.t('patientDetail.tabs.invoices');

  if (!props.sidebarVisits.useDrawerMode) {
    return (
      <>
        <div className="flex flex-col w-90 shrink-0 m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
          <div className="relative flex-1 min-h-0 h-full">
            <SidebarVisitsListSection {...props} />
          </div>
          <SidebarVisitsCreateFooter sidebarVisits={props.sidebarVisits} />
        </div>
        {deleteDialogs}
      </>
    );
  }

  const drawerSide = getDrawerSide(props.sidebarVisits.direction);

  return (
    <>
      <Drawer
        open={props.sidebarVisits.isMobileSidebarOpen}
        onOpenChange={props.sidebarVisits.setIsMobileSidebarOpen}
        direction={drawerSide}
      >
        <DrawerTrigger asChild>
          <Button
            type="button"
            variant="primary"
            size="equal"
            roundness="full"
            className={cn(
              'absolute z-40 size-14 shrink-0 rounded-3xl shadow-sm transition-transform duration-200 active:scale-95',
              'bottom-4 ltr:end-3 rtl:start-3'
            )}
          >
            {props.sidebarVisits.useVisits ? (
              <CalendarBlankIcon className="size-6.5" weight="duotone" />
            ) : (
              <ReceiptIcon className="size-6.5" weight="duotone" />
            )}
            <span className="sr-only">{fabLabel}</span>
          </Button>
        </DrawerTrigger>
        <DrawerContent
          side={drawerSide}
          showCloseButton={false}
          className="p-0 w-fit max-w-fit sm:w-90 sm:max-w-90 border-0"
        >
          <div className="flex h-full min-h-0 flex-col bg-background-base safe-top safe-bottom">
            <DrawerHeader className="flex w-full flex-row items-center justify-between gap-0 px-4 py-3 border-b border-border-default">
              <DrawerTitle className="text-base">{listTitle}</DrawerTitle>
              <DrawerClose
                type="button"
                className="rounded-sm p-2 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              >
                <XIcon className="size-5" />
              </DrawerClose>
            </DrawerHeader>
            <SidebarVisitsListSection
              {...props}
              listClassName="overflow-y-auto hide-scrollbar"
            />
            <SidebarVisitsCreateFooter
              sidebarVisits={props.sidebarVisits}
              className="shrink-0 px-2 pt-2 pb-6 safe-bottom"
            />
          </div>
        </DrawerContent>
      </Drawer>
      {deleteDialogs}
    </>
  );
}
