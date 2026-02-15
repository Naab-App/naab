import type { StockItemListItem } from '@/api/stock/types';
import {
  CalendarBlankIcon,
  CalendarIcon,
  PlusIcon,
  ReceiptIcon,
  UserIcon
} from '@phosphor-icons/react';
import { SidebarVisitCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import type { VisitStockItem } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { Button } from '@/components/ui/button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger
} from '@/components/ui/drawer';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';

interface SidebarVisitsProps {
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap?: Record<string, VisitStockItem[]>;
  selectedStockIds?: Record<string, Set<string>>;
  onSelectStockItem?: (visitId: string, item: StockItemListItem) => void;
  onRemoveStockItem?: (visitId: string, itemId: string) => void;
}

function canPayVisitInvoice(visit: { invoiceId?: string | null; invoiceStatus?: string | null; id: string }): boolean {
  return (
    Boolean(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid' &&
    visit.invoiceStatus !== 'cancelled' &&
    !visit.id.startsWith('temp-')
  );
}

function renderVisitsListContent(props: SidebarVisitsProps) {
  const {
    t,
    locale,
    diagram,
    sortedVisits,
    handlePayInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation
  } = props.sidebarVisits;

  return (
    <div className="p-2 space-y-1.5">
      <Button
        variant="outline"
        size="lgp"
        className="w-full justify-center gap-1.5 border-dashed"
        onClick={diagram.createVisit}
        disabled={diagram.isCreatingVisit}
      >
        <PlusIcon className="size-4" weight="duotone" />
        {t('teethDiagram.newVisit')}
      </Button>
      {sortedVisits.length === 0 && !diagram.isLoading && (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <CalendarBlankIcon
            className="size-8 text-text-tertiary/50 mb-2"
            weight="duotone"
          />
          <p className="text-xs text-text-tertiary">
            {t('teethDiagram.noVisits')}
          </p>
          <p className="text-xs text-text-tertiary/60 mt-1">
            {t(
              'teethDiagram.dropToCreate',
              'Drop a treatment on a tooth to start'
            )}
          </p>
        </div>
      )}
      {sortedVisits.map((visit) => (
        <ContextMenu key={visit.id}>
          <ContextMenuTrigger asChild>
            <div>
              <SidebarVisitCard
                visit={visit}
                isSelected={diagram.selectedVisitId === visit.id}
                isLocked={diagram.isVisitLocked(visit)}
                onSelect={() => diagram.selectVisit(visit.id)}
                onDelete={() => diagram.deleteVisit(visit.id)}
                onPayInvoice={() => handlePayInvoice(visit)}
                onUpdateVisit={diagram.updateVisit}
                selectedStockIds={props.selectedStockIds?.[visit.id] ?? new Set()}
                onSelectStockItem={(item) =>
                  props.onSelectStockItem?.(visit.id, item)
                }
                onRemoveStockItem={(itemId) =>
                  props.onRemoveStockItem?.(visit.id, itemId)
                }
                stockItems={props.stockItemsMap?.[visit.id] ?? []}
                dentists={diagram.dentistOptions}
                t={t}
                locale={locale}
              />
            </div>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem
              icon={<CalendarIcon weight="duotone" />}
              onSelect={handleGoToCalendar}
            >
              {t('teethDiagram.contextMenu.goToCalendar')}
            </ContextMenuItem>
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
          </ContextMenuContent>
        </ContextMenu>
      ))}
    </div>
  );
}

export function SidebarVisits(props: SidebarVisitsProps) {
  const {
    t,
    isMobile,
    direction,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen
  } = props.sidebarVisits;

  if (!isMobile) {
    return (
      <div className="flex flex-col w-90 shrink-0 bg-background-base">
        <ScrollArea className="flex-1 min-h-0">
          {renderVisitsListContent(props)}
        </ScrollArea>
      </div>
    );
  }

  return (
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
          aria-label={t('patientDetail.tabs.visitHistory')}
        >
          <CalendarBlankIcon className="size-5" weight="duotone" />
          <span className="sr-only">
            {t('patientDetail.tabs.visitHistory')}
          </span>
        </Button>
      </DrawerTrigger>
      <DrawerContent
        side={direction === 'rtl' ? 'right' : 'left'}
        className="p-0 w-full max-w-none sm:max-w-none border-0"
      >
        <div className="flex h-full min-h-0 flex-col bg-background-base safe-top safe-bottom">
          <DrawerHeader className="px-4 py-3 border-b border-border-default">
            <DrawerTitle className="text-base">
              {t('teethDiagram.visits')}
            </DrawerTitle>
          </DrawerHeader>
          <ScrollArea className="flex-1 min-h-0">
            {renderVisitsListContent(props)}
          </ScrollArea>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

