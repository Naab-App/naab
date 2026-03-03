import { useCallback, useEffect, useRef, useState } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { VisitResponse } from '@/api/visits/types';
import {
  CalendarBlankIcon,
  CalendarIcon,
  PlusIcon,
  ReceiptIcon,
  TrashIcon,
  UserIcon,
  XIcon
} from '@phosphor-icons/react';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import { SidebarLoadingOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-loading-overlay';
import { SidebarVisitCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import type { VisitStockItem } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type {
  SidebarVisitsHook,
  VisitFilter
} from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { useUserPreferencesStore } from '@/stores/user-preferences';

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

interface VisitsListContentProps extends SidebarVisitsProps {
  visitRefs: React.MutableRefObject<Map<string, HTMLDivElement>>;
  onRequestDelete: (visit: VisitResponse) => void;
  useVisits: boolean;
}

function canPayVisitInvoice(visit: {
  invoiceId?: string | null;
  invoiceStatus?: string | null;
  id: string;
}): boolean {
  return (
    Boolean(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid' &&
    visit.invoiceStatus !== 'cancelled' &&
    !visit.id.startsWith('temp-')
  );
}

const VISIT_FILTER_OPTIONS: VisitFilter[] = [
  'mine',
  'unpaid',
  'paid',
  'partial'
];

const INVOICE_FILTER_OPTIONS: VisitFilter[] = [
  'mine',
  'unpaid',
  'paid',
  'partial'
];

function VisitFilterBadges(props: {
  activeFilters: Set<VisitFilter>;
  toggleFilter: (filter: VisitFilter) => void;
  currentDentistId: string | null;
  t: SidebarVisitsHook['t'];
  useVisits: boolean;
}) {
  const filterOptions = props.useVisits
    ? VISIT_FILTER_OPTIONS
    : INVOICE_FILTER_OPTIONS;
  const labelPrefix = props.useVisits
    ? 'teethDiagram.filters'
    : 'teethDiagram.invoiceFilters';

  return (
    <div className="flex gap-1.5 overflow-x-auto hide-scrollbar px-2 py-2 border-b border-border-default">
      {filterOptions.map((filter) => {
        if (filter === 'mine' && !props.currentDentistId) return null;

        const isActive = props.activeFilters.has(filter);

        return (
          <Badge
            key={filter}
            variant={isActive ? 'default' : 'outline'}
            className="cursor-pointer shrink-0 select-none px-3 py-1 text-sm"
            onClick={() => props.toggleFilter(filter)}
          >
            {props.t(`${labelPrefix}.${filter}`)}
          </Badge>
        );
      })}
    </div>
  );
}

function VisitsListContent(props: VisitsListContentProps) {
  const {
    t,
    locale,
    diagram,
    sortedVisits,
    handlePayInvoice,
    prefetchInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation
  } = props.sidebarVisits;

  return (
    <div className="space-y-1.5 h-full">
      <div className="px-2 pt-2 pb-2 space-y-1.5 h-full overflow-y-auto hide-scrollbar">
        {sortedVisits.length === 0 && !diagram.isLoading && (
          <div className="flex items-center justify-center py-8 h-full">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  {props.useVisits ? (
                    <CalendarBlankIcon className="size-5" weight="duotone" />
                  ) : (
                    <ReceiptIcon className="size-5" weight="duotone" />
                  )}
                </EmptyMedia>
                <EmptyTitle>
                  {props.useVisits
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
        )}
        {sortedVisits.map((visit) => (
          <ContextMenu key={visit.id}>
            <ContextMenuTrigger asChild>
              <div
                ref={(el) => {
                  if (el) props.visitRefs.current.set(visit.id, el);
                  else props.visitRefs.current.delete(visit.id);
                }}
              >
                <SidebarVisitCard
                  visit={visit}
                  isSelected={diagram.selectedVisitId === visit.id}
                  isLocked={diagram.isVisitLocked(visit)}
                  onSelect={() => diagram.selectVisit(visit.id)}
                  onDelete={() => props.onRequestDelete(visit)}
                  onPayInvoice={() => handlePayInvoice(visit)}
                  onPrefetchInvoice={() => prefetchInvoice(visit)}
                  onUpdateVisit={diagram.updateVisit}
                  onRemoveToothTreatment={diagram.removeToothTreatment}
                  onSelectStockItem={(item, quantity) =>
                    props.onSelectStockItem?.(visit.id, item, quantity)
                  }
                  onRemoveStockItem={(itemId) =>
                    props.onRemoveStockItem?.(visit.id, itemId)
                  }
                  onUpdateStockItemQuantity={(stockItemId, quantity) =>
                    props.onUpdateStockItemQuantity?.(
                      visit.id,
                      stockItemId,
                      quantity
                    )
                  }
                  stockItems={props.stockItemsMap?.[visit.id] ?? []}
                  dentists={diagram.dentistOptions}
                  branches={diagram.branchOptions}
                  t={t}
                  locale={locale}
                  useVisits={props.useVisits}
                />
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              {props.useVisits && (
                <ContextMenuItem
                  icon={<CalendarIcon weight="duotone" />}
                  onSelect={handleGoToCalendar}
                >
                  {t('teethDiagram.contextMenu.goToCalendar')}
                </ContextMenuItem>
              )}
              <ContextMenuItem
                icon={<UserIcon weight="duotone" />}
                onSelect={handleGoToPatientInformation}
              >
                {t('teethDiagram.contextMenu.goToPatientInformation')}
              </ContextMenuItem>
              {canPayVisitInvoice(visit) && (
                <ContextMenuItem
                  icon={<ReceiptIcon weight="duotone" />}
                  onSelect={() => handlePayInvoice(visit)}
                >
                  {t('teethDiagram.payInvoice')}
                </ContextMenuItem>
              )}
              <ContextMenuSeparator />
              <ContextMenuItem
                icon={<TrashIcon weight="duotone" />}
                onSelect={() => props.onRequestDelete(visit)}
                className="text-error focus:text-error"
              >
                {t('common.delete')}
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </div>
    </div>
  );
}

function visitHasContent(visit: VisitResponse): boolean {
  return visit.toothTreatments.length > 0 || visit.stockItems.length > 0;
}

export function SidebarVisits(props: SidebarVisitsProps) {
  const {
    t,
    diagram,
    useDrawerMode,
    direction,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    activeFilters,
    toggleFilter,
    currentDentistId,
    isFilterChanging,
    createVisit,
    isCreatingVisit
  } = props.sidebarVisits;
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  const visitRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [pendingDeleteVisit, setPendingDeleteVisit] =
    useState<VisitResponse | null>(null);

  const handleRequestDelete = useCallback(
    (visit: VisitResponse) => {
      if (visitHasContent(visit)) {
        setPendingDeleteVisit(visit);
      } else {
        diagram.deleteVisit(visit.id);
      }
    },
    [diagram]
  );

  const handleConfirmDelete = useCallback(() => {
    if (pendingDeleteVisit) {
      diagram.deleteVisit(pendingDeleteVisit.id);
      setPendingDeleteVisit(null);
    }
  }, [diagram, pendingDeleteVisit]);

  useEffect(() => {
    if (diagram.selectedVisitId) {
      const element = visitRefs.current.get(diagram.selectedVisitId);
      element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [diagram.selectedVisitId]);

  const deleteDialog = (
    <DeleteConfirmationDialog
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

  if (!useDrawerMode) {
    return (
      <>
        <div className="flex flex-col w-90 shrink-0 m-2.5 border border-border-default rounded-lg bg-background-base overflow-hidden">
          {/* <VisitFilterBadges
            activeFilters={activeFilters}
            toggleFilter={toggleFilter}
            currentDentistId={currentDentistId}
            t={t}
            useVisits={useVisits}
          /> */}
          <div className="relative flex-1 min-h-0 h-full">
            <SidebarLoadingOverlay visible={isFilterChanging} />
            <div className="h-full">
              <VisitsListContent
                {...props}
                visitRefs={visitRefs}
                onRequestDelete={handleRequestDelete}
                useVisits={useVisits}
              />
            </div>
          </div>
          <div className="p-2 border-t border-border-default">
            <Button
              variant="primary"
              size="lgp"
              className="w-full justify-center gap-1.5"
              onClick={createVisit}
              disabled={diagram.isCreatingVisit || isCreatingVisit}
            >
              <PlusIcon className="size-4" weight="bold" />
              {useVisits
                ? t('teethDiagram.newVisit')
                : t('teethDiagram.newInvoice')}
            </Button>
          </div>
        </div>
        {deleteDialog}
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
            className="fixed end-4 z-40 size-12 rounded-full shadow-sm transition-transform duration-200 active:scale-95"
            style={{ bottom: 'calc(env(safe-area-inset-bottom) + 5rem)' }}
            aria-label={
              useVisits
                ? t('patientDetail.tabs.visitHistory')
                : t('patientDetail.tabs.invoices')
            }
          >
            {useVisits ? (
              <CalendarBlankIcon className="size-5" weight="duotone" />
            ) : (
              <ReceiptIcon className="size-5" weight="duotone" />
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
          className="p-0 w-full max-w-full sm:w-90 sm:max-w-90 border-0"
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
                aria-label={t('common.close')}
              >
                <XIcon className="size-5" />
              </DrawerClose>
            </DrawerHeader>
            {/* <VisitFilterBadges
              activeFilters={activeFilters}
              toggleFilter={toggleFilter}
              currentDentistId={currentDentistId}
              t={t}
              useVisits={useVisits}
            /> */}
            <div className="relative flex-1 min-h-0">
              <SidebarLoadingOverlay visible={isFilterChanging} />
              <div className="h-full overflow-y-auto hide-scrollbar">
                <VisitsListContent
                  {...props}
                  visitRefs={visitRefs}
                  onRequestDelete={handleRequestDelete}
                  useVisits={useVisits}
                />
              </div>
            </div>
            <div
              className="shrink-0 px-2 pt-2 border-t border-border-default"
              style={{
                paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))'
              }}
            >
              <Button
                variant="primary"
                size="lgp"
                className="w-full justify-center gap-1.5"
                onClick={createVisit}
                disabled={diagram.isCreatingVisit || isCreatingVisit}
              >
                <PlusIcon className="size-4" weight="bold" />
                {useVisits
                  ? t('teethDiagram.newVisit')
                  : t('teethDiagram.newInvoice')}
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      {deleteDialog}
    </>
  );
}
