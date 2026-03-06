import type { StockItemListItem } from '@/api/stock/types';
import {
  CalendarBlankIcon,
  CalendarIcon,
  ReceiptIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import { SidebarVisitCard } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card';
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
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';

interface VisitsListContentProps {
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

export function VisitsListContent(props: VisitsListContentProps) {
  const {
    t,
    locale,
    diagram,
    sortedVisits,
    handlePayInvoice,
    prefetchInvoice,
    handleGoToCalendar,
    handleGoToPatientInformation,
    useVisits,
    visitRefs,
    handleRequestDelete,
    canDeleteVisit,
    canPayInvoice
  } = props.sidebarVisits;

  return (
    <div className="space-y-1.5 h-full">
      <div className="px-2 pt-2 pb-2 space-y-1.5 h-full overflow-y-auto hide-scrollbar">
        {sortedVisits.length === 0 && !diagram.isLoading && (
          <div className="flex items-center justify-center py-8 h-full">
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
        )}
        {sortedVisits.map((visit) => (
          <ContextMenu key={visit.id}>
            <ContextMenuTrigger asChild>
              <div
                ref={(el) => {
                  if (el) visitRefs.current.set(visit.id, el);
                  else visitRefs.current.delete(visit.id);
                }}
              >
                <SidebarVisitCard
                  visit={visit}
                  isSelected={diagram.selectedVisitId === visit.id}
                  isLocked={diagram.isVisitLocked(visit)}
                  onSelect={() => diagram.selectVisit(visit.id)}
                  onDelete={() => handleRequestDelete(visit)}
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
                  useVisits={useVisits}
                />
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              {useVisits && (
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
              {canPayInvoice && canPayVisitInvoice(visit) && (
                <ContextMenuItem
                  icon={<ReceiptIcon weight="duotone" />}
                  onSelect={() => handlePayInvoice(visit)}
                >
                  {t('teethDiagram.payInvoice')}
                </ContextMenuItem>
              )}
              {canDeleteVisit && (
                <>
                  <ContextMenuSeparator />
                  <ContextMenuItem
                    icon={<TrashIcon weight="duotone" />}
                    onSelect={() => handleRequestDelete(visit)}
                    className="text-error focus:text-error"
                  >
                    {t('common.delete')}
                  </ContextMenuItem>
                </>
              )}
            </ContextMenuContent>
          </ContextMenu>
        ))}
      </div>
    </div>
  );
}
