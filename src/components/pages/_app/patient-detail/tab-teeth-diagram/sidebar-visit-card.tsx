import { memo } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { VisitResponse } from '@/api/visits/types';
import {
  CalendarIcon,
  CubeIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { DateTimePicker } from '@/components/common/date-time-picker/date-time-picker';
import { ProductImage } from '@/components/common/product-image/product-image';
import { TruncateText } from '@/components/common/truncate-text';
import { StockItemsDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-teeth-diagram/stock-items-dialog';
import { BranchPickerPopover } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/branch-picker-popover';
import { DentistPickerPopover } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/dentist-picker-popover';
import { VisitTreatmentsPopoverContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visit-card/visit-treatments-popover-content';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  resolveDurationMinutes,
  useSidebarVisitCard
} from '@/hooks/pages/_app/patient-detail/sidebar-visit-card';
import type { VisitStockItem } from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';
import {
  formatDayMonth,
  formatDurationHumanReadable,
  formatTime
} from '@/utils/common/date-format';

interface SidebarVisitCardProps {
  visit: VisitResponse;
  isSelected: boolean;
  isLocked: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice?: () => Promise<void>;
  onPrefetchInvoice?: () => void;
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  onRemoveToothTreatment: (visitId: string, toothTreatmentId: string) => void;
  onSelectStockItem: (item: StockItemListItem, quantity: number) => void;
  onRemoveStockItem: (itemId: string) => void;
  onUpdateStockItemQuantity: (stockItemId: string, quantity: number) => void;
  stockItems: VisitStockItem[];
  dentists: TeethDiagramHook['dentistOptions'];
  branches: TeethDiagramHook['branchOptions'];
  t: TFunction;
  locale: string;
  useVisits?: boolean;
}

export const SidebarVisitCard = memo(function SidebarVisitCard(
  props: SidebarVisitCardProps
) {
  const { visit, isSelected, isLocked } = props;
  const sidebarVisitCard = useSidebarVisitCard({
    visit: props.visit,
    dentists: props.dentists,
    branches: props.branches,
    stockItems: props.stockItems,
    onUpdateVisit: props.onUpdateVisit,
    onPayInvoice: props.onPayInvoice,
    useVisits: props.useVisits
  });

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={props.onSelect}
      onMouseEnter={props.onPrefetchInvoice}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          props.onSelect();
        }
      }}
      className={cn(
        'group relative w-full rounded-xl border text-start cursor-pointer transition-[border-color] duration-150',
        isSelected
          ? 'border-primary bg-background-default ring-1 ring-primary/20'
          : 'border-border-default bg-background-default hover:border-border-default/80'
      )}
    >
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-1.5">
            <div className="min-w-0 flex-1 basis-0">
              <DentistPickerPopover
                visit={visit}
                dentists={props.dentists}
                currentDentist={sidebarVisitCard.currentDentist}
                isOpen={sidebarVisitCard.isDentistPopoverOpen}
                onOpenChange={sidebarVisitCard.setIsDentistPopoverOpen}
                onSelect={sidebarVisitCard.handleDentistSelect}
                t={props.t}
              />
            </div>
            <div className="min-w-0 flex-1 basis-0">
              <BranchPickerPopover
                visit={visit}
                branches={props.branches}
                currentBranch={sidebarVisitCard.currentBranch}
                isOpen={sidebarVisitCard.isBranchPopoverOpen}
                onOpenChange={sidebarVisitCard.setIsBranchPopoverOpen}
                onSelect={sidebarVisitCard.handleBranchSelect}
                t={props.t}
              />
            </div>
          </div>
          <IconButton
            icon={TrashIcon}
            tooltip={props.t('common.delete')}
            variant="ghost"
            size="equal"
            className="size-7 shrink-0 text-text-tertiary hover:text-error"
            iconProps={{ className: 'size-4' }}
            onClick={(event) => {
              event.stopPropagation();
              props.onDelete();
            }}
          />
        </div>
        {(props.useVisits ?? true) && (
          <>
            <div className="flex items-center gap-4 mt-3 text-text-secondary">
              <button
                ref={sidebarVisitCard.datePickerTriggerRef}
                type="button"
                className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 hover:text-text-primary hover:bg-secondary cursor-pointer"
                onClick={(event) => {
                  event.stopPropagation();
                  sidebarVisitCard.setIsDatePickerOpen(true);
                }}
              >
                <CalendarIcon size={14} weight="duotone" aria-hidden="true" />
                <span>
                  {visit.scheduledAt
                    ? (() => {
                        const datePart = `${formatDayMonth(props.locale, visit.scheduledAt)}، ${formatTime(props.locale, visit.scheduledAt)}`;
                        if (!visit.endTime) return datePart;
                        const durationText = formatDurationHumanReadable(
                          resolveDurationMinutes(
                            visit.scheduledAt,
                            visit.endTime
                          ),
                          props.locale as 'ar' | 'en'
                        );
                        if (!durationText) return datePart;

                        return `${datePart} (${durationText})`;
                      })()
                    : props.t('teethDiagram.notScheduled')}
                </span>
              </button>
              <Popover
                open={sidebarVisitCard.isTreatmentsPopoverOpen}
                onOpenChange={sidebarVisitCard.setIsTreatmentsPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ToothIcon size={14} weight="duotone" aria-hidden="true" />
                    <span>{sidebarVisitCard.treatmentCount}</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="p-1.5 w-64"
                  onClick={(event) => event.stopPropagation()}
                >
                  <VisitTreatmentsPopoverContent
                    visit={visit}
                    isLocked={isLocked}
                    onRemoveToothTreatment={props.onRemoveToothTreatment}
                    t={props.t}
                  />
                </PopoverContent>
              </Popover>
              {isLocked ? (
                <Popover
                  open={sidebarVisitCard.isViewOnlyItemsPopoverOpen}
                  onOpenChange={sidebarVisitCard.setIsViewOnlyItemsPopoverOpen}
                >
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <CubeIcon size={14} weight="duotone" aria-hidden="true" />
                      <span>{sidebarVisitCard.stockItemCount}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    sideOffset={8}
                    className="w-64 p-2"
                    onClick={(event) => event.stopPropagation()}
                  >
                    {sidebarVisitCard.hasStockItems ? (
                      <ScrollArea className="max-h-60">
                        <div className="flex flex-col gap-0.5">
                          {props.stockItems.map((item) => (
                            <div
                              key={item.stockItemId}
                              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg"
                            >
                              <ProductImage
                                name={item.name}
                                imageUrl={item.imageUrl}
                                size="sm"
                              />
                              <TruncateText className="text-sm text-text-primary">
                                {item.name}
                                {item.quantity > 1 && (
                                  <span className="text-text-tertiary ms-1">
                                    ×{item.quantity}
                                  </span>
                                )}
                              </TruncateText>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    ) : (
                      <p className="text-sm text-text-tertiary text-center py-3">
                        {props.t('teethDiagram.noUsedItems')}
                      </p>
                    )}
                  </PopoverContent>
                </Popover>
              ) : (
                <>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    onClick={(event) => {
                      event.stopPropagation();
                      sidebarVisitCard.setIsStockDialogOpen(true);
                    }}
                  >
                    <CubeIcon size={14} weight="duotone" aria-hidden="true" />
                    <span>{sidebarVisitCard.stockItemCount}</span>
                  </button>
                  <StockItemsDialog
                    open={sidebarVisitCard.isStockDialogOpen}
                    onOpenChange={sidebarVisitCard.setIsStockDialogOpen}
                    branchId={visit.branchId}
                    stockItems={props.stockItems}
                    onSelectStockItem={props.onSelectStockItem}
                    onUpdateStockItemQuantity={props.onUpdateStockItemQuantity}
                    onRemoveStockItem={props.onRemoveStockItem}
                    t={props.t}
                  />
                </>
              )}
            </div>
            <DateTimePicker
              open={sidebarVisitCard.isDatePickerOpen}
              onOpenChange={sidebarVisitCard.setIsDatePickerOpen}
              value={sidebarVisitCard.dateValue}
              onChange={sidebarVisitCard.handleDateChange}
              duration={sidebarVisitCard.duration}
              onDurationChange={sidebarVisitCard.handleDurationChange}
              triggerRef={sidebarVisitCard.datePickerTriggerRef}
              forceTextStart
            />
          </>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 min-h-[49px] px-3.5 py-2.5 border-t border-border-default/50">
        <span className="text-base font-semibold text-text-primary tabular-nums">
          {formatCurrency(visit.totalPrice)}
        </span>
        {sidebarVisitCard.showPayInvoiceButton && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 px-2.5 text-xs"
            onClick={sidebarVisitCard.handlePayInvoice}
            disabled={!sidebarVisitCard.canPayInvoice}
          >
            <ReceiptIcon
              className="size-3.5"
              weight="duotone"
              aria-hidden="true"
            />
            {props.t('teethDiagram.payInvoice')}
          </Button>
        )}
      </div>
    </div>
  );
});
