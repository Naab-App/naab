import { CalendarBlankIcon, PlusIcon, XIcon } from '@phosphor-icons/react';

import type { StockItemListItem } from '@/api/stock/types';
import { SidebarVisitCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
import type { VisitStockItem } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger
} from '@/components/ui/sheet';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';

interface SidebarVisitsProps {
  sidebarVisits: SidebarVisitsHook;
  stockItemsMap?: Record<string, VisitStockItem[]>;
  selectedStockIds?: Record<string, Set<string>>;
  onSelectStockItem?: (visitId: string, item: StockItemListItem) => void;
  onRemoveStockItem?: (visitId: string, itemId: string) => void;
}

function renderVisitsListContent(props: SidebarVisitsProps) {
  const { t, locale, diagram, sortedVisits, handlePayInvoice } =
    props.sidebarVisits;

  return (
    <div className="p-2 space-y-1.5">
      <Button
        variant="outline"
        size="lgp"
        className="w-full justify-center gap-1.5 border-dashed"
        onClick={diagram.createVisit}
        disabled={diagram.isCreatingVisit}
      >
        <PlusIcon className="size-4" weight="bold" />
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
        <SidebarVisitCard
          key={visit.id}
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
    <Sheet open={isMobileSidebarOpen} onOpenChange={setIsMobileSidebarOpen}>
      <SheetTrigger asChild>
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
      </SheetTrigger>
      <SheetContent
        side={direction === 'rtl' ? 'right' : 'left'}
        className="p-0 w-full max-w-none sm:max-w-none border-0"
        showCloseButton={false}
      >
        <div className="flex h-full min-h-0 flex-col bg-background-base safe-top safe-bottom">
          <div className="flex shrink-0 items-center border-b border-border-default">
            <h2 className="px-4 text-base font-semibold text-text-primary">
              {t('teethDiagram.visits')}
            </h2>
            <SheetClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="equal"
                className="ms-auto size-12 rounded-none border-0 border-s border-border-default shadow-none hover:bg-background-surface"
                aria-label={t('common.close')}
              >
                <XIcon className="size-5 text-text-secondary" weight="bold" />
              </Button>
            </SheetClose>
          </div>
          <ScrollArea className="flex-1 min-h-0">
            {renderVisitsListContent(props)}
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  );
}
