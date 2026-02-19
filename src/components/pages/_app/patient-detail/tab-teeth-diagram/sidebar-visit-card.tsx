import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { VisitResponse } from '@/api/visits/types';
import {
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CubeIcon,
  MagnifyingGlassIcon,
  ReceiptIcon,
  SpinnerIcon,
  ToothIcon,
  UserIcon,
  XIcon
} from '@phosphor-icons/react';
import { addMinutes } from 'date-fns';
import type { TFunction } from 'i18next';
import { DateTimePicker } from '@/components/common/date-time-picker/date-time-picker';
import { ProductImage } from '@/components/common/product-image/product-image';
import { QuantityStepper } from '@/components/common/quantity-stepper/quantity-stepper';
import { TruncateText } from '@/components/common/truncate-text';
import type { VisitStockItem } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useProductPicker } from '@/hooks/pages/_app/stock/product-picker';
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
  selectedStockIds: Set<string>;
  onSelectStockItem: (item: StockItemListItem) => void;
  onRemoveStockItem: (itemId: string) => void;
  onUpdateStockItemQuantity: (stockItemId: string, quantity: number) => void;
  stockItems: VisitStockItem[];
  dentists: TeethDiagramHook['dentistOptions'];
  t: TFunction;
  locale: string;
}

const DEFAULT_DURATION_MINUTES = 30;

function resolveDurationMinutes(
  scheduledAt: string | null | undefined,
  endTime: string | null | undefined
): number {
  if (!scheduledAt || !endTime) {
    return DEFAULT_DURATION_MINUTES;
  }

  const start = new Date(scheduledAt).getTime();
  const end = new Date(endTime).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return DEFAULT_DURATION_MINUTES;
  }

  const diff = Math.round((end - start) / 60000);

  return diff > 0 ? diff : DEFAULT_DURATION_MINUTES;
}

export const SidebarVisitCard = memo(function SidebarVisitCard(
  props: SidebarVisitCardProps
) {
  const { visit, isSelected, isLocked } = props;
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isDentistPopoverOpen, setIsDentistPopoverOpen] = useState(false);
  const [isTreatmentsPopoverOpen, setIsTreatmentsPopoverOpen] = useState(false);
  const [isViewOnlyItemsPopoverOpen, setIsViewOnlyItemsPopoverOpen] =
    useState(false);
  const isPayingInvoiceRef = useRef(false);
  const datePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const productPicker = useProductPicker({
    branchId: visit.branchId,
    selectedIds: props.selectedStockIds,
    onSelect: props.onSelectStockItem,
    onRemove: props.onRemoveStockItem
  });

  const dateValue = useMemo(() => {
    if (!visit.scheduledAt) return null;
    const parsed = new Date(visit.scheduledAt);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [visit.scheduledAt]);

  const initialDuration = useMemo(
    () => resolveDurationMinutes(visit.scheduledAt, visit.endTime),
    [visit.scheduledAt, visit.endTime]
  );

  const [duration, setDuration] = useState(initialDuration);
  const pendingScheduledAtRef = useRef<Date | null>(dateValue);

  useEffect(() => {
    setDuration(initialDuration);
  }, [initialDuration]);

  useEffect(() => {
    pendingScheduledAtRef.current = dateValue;
  }, [dateValue]);

  const currentDentist = useMemo(
    () => props.dentists.find((dentist) => dentist.id === visit.dentistId),
    [props.dentists, visit.dentistId]
  );

  const hasStockItems = props.stockItems.length > 0;
  const hasTreatments = visit.toothTreatments.length > 0;
  const treatmentCount = visit.toothTreatments.length;
  const stockItemCount = props.stockItems.length;
  const isTemp = visit.id.startsWith('temp-');
  const isInvoicePaid = visit.invoiceStatus === 'paid';
  const isInvoiceCancelled = visit.invoiceStatus === 'cancelled';
  const hasZeroPrice = visit.totalPrice === 0;
  const canPayInvoice =
    Boolean(visit.invoiceId) &&
    !isInvoicePaid &&
    !isInvoiceCancelled &&
    !isTemp &&
    !hasZeroPrice &&
    Boolean(props.onPayInvoice);
  const showPayInvoiceButton = !isTemp && !isInvoicePaid && !isInvoiceCancelled;

  const handleDateChange = (date: Date | null) => {
    if (!date) {
      pendingScheduledAtRef.current = null;
      props.onUpdateVisit(visit.id, {
        scheduledAt: null,
        endTime: null
      });

      return;
    }

    pendingScheduledAtRef.current = date;

    const endDate = addMinutes(date, duration);
    props.onUpdateVisit(visit.id, {
      scheduledAt: date.toISOString(),
      endTime: endDate.toISOString()
    });
  };

  const handleDurationChange = (minutes: number) => {
    const nextDuration = Number.isFinite(minutes)
      ? Math.max(1, Math.round(minutes))
      : DEFAULT_DURATION_MINUTES;
    setDuration(nextDuration);

    const baseScheduledAt = pendingScheduledAtRef.current ?? dateValue;
    if (baseScheduledAt) {
      const endDate = addMinutes(baseScheduledAt, nextDuration);
      props.onUpdateVisit(visit.id, {
        scheduledAt: baseScheduledAt.toISOString(),
        endTime: endDate.toISOString()
      });
    }
  };

  const handleDentistSelect = (dentistId: string) => {
    props.onUpdateVisit(visit.id, { dentistId });
    setIsDentistPopoverOpen(false);
  };

  const handlePayInvoice = async (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.stopPropagation();
    if (!canPayInvoice || !props.onPayInvoice || isPayingInvoiceRef.current) {
      return;
    }

    isPayingInvoiceRef.current = true;
    try {
      await props.onPayInvoice();
    } finally {
      isPayingInvoiceRef.current = false;
    }
  };

  const badgeConfig =
    visit.invoiceStatus === 'paid'
      ? {
          variant: 'success' as const,
          icon: CheckCircleIcon,
          label: props.t('teethDiagram.invoiceStatus.paid')
        }
      : visit.invoiceStatus === 'partial'
        ? {
            variant: 'warning' as const,
            icon: ClockIcon,
            label: props.t('teethDiagram.invoiceStatus.partial')
          }
        : {
            variant: 'secondary' as const,
            icon: CalendarIcon,
            label: props.t('teethDiagram.visitStatus.scheduled')
          };

  return (
    <div
      role="button"
      tabIndex={0}
      onMouseDown={props.onSelect}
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
      {visit.status === 'draft' && (
        <Button
          variant="ghost"
          size="equal"
          aria-label={props.t('common.delete')}
          className="absolute -top-2 -end-2 size-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 z-10 bg-background-default rounded-full border border-border-default hover:bg-red-50 dark:hover:bg-red-950 hover:border-red-200 dark:hover:border-red-800 hover:text-error"
          onMouseDown={(event) => {
            event.stopPropagation();
            props.onDelete();
          }}
        >
          <XIcon aria-hidden="true" className="size-3.5" weight="bold" />
        </Button>
      )}
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <Popover
            open={isDentistPopoverOpen && !isLocked}
            onOpenChange={(open) => !isLocked && setIsDentistPopoverOpen(open)}
          >
            <Tooltip>
              <TooltipTrigger>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={
                      currentDentist?.user.name ??
                      props.t('common.unknownDoctor')
                    }
                    className={cn(
                      'flex items-center gap-2.5 min-w-0 rounded-lg -mx-1.5 -my-1 !ps-1 !pe-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                      isLocked
                        ? 'cursor-default'
                        : 'hover:bg-secondary cursor-pointer'
                    )}
                    disabled={isLocked}
                    onMouseDown={(event) => event.stopPropagation()}
                  >
                    {currentDentist ? (
                      <UserAvatar
                        name={currentDentist.user.name}
                        imageUrl={currentDentist.user.image}
                        size="sm"
                        className="size-9 shrink-0"
                      />
                    ) : (
                      <span className="flex items-center justify-center size-9 rounded-full bg-background-surface shrink-0">
                        <UserIcon
                          size={18}
                          weight="duotone"
                          className="text-text-tertiary"
                          aria-hidden="true"
                        />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">
                        {currentDentist?.user.name ??
                          visit.dentistName ??
                          props.t('common.unknownDoctor')}
                      </p>
                      <p className="text-xs text-text-tertiary">
                        {props.t('common.dentist')}
                      </p>
                    </div>
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              {isLocked && (
                <TooltipContent>
                  {props.t(
                    'teethDiagram.visitLocked',
                    'Visit is locked due to payment'
                  )}
                </TooltipContent>
              )}
            </Tooltip>
            <PopoverContent
              align="start"
              className="p-1.5 w-56"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="flex flex-col gap-0.5">
                {props.dentists.map((dentist) => (
                  <button
                    key={dentist.id}
                    type="button"
                    className={cn(
                      'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                      'hover:bg-background-surface',
                      dentist.id === visit.dentistId && 'bg-primary/5'
                    )}
                    onMouseDown={(event) => {
                      event.stopPropagation();
                      handleDentistSelect(dentist.id);
                    }}
                  >
                    <UserAvatar
                      name={dentist.user.name}
                      imageUrl={dentist.user.image}
                      size="sm"
                    />
                    <span className="text-sm font-medium text-text-primary min-w-0 truncate">
                      {dentist.user.name}
                    </span>
                    {dentist.id === visit.dentistId && (
                      <CheckIcon
                        size={16}
                        weight="bold"
                        className="text-primary shrink-0 ms-auto"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <Badge variant={badgeConfig.variant} className="text-xs shrink-0">
            <badgeConfig.icon
              className="size-3.5"
              weight="bold"
              aria-hidden="true"
            />
            {badgeConfig.label}
          </Badge>
        </div>
        <div className="flex items-center gap-4 mt-3 text-text-secondary">
          <Tooltip>
            <TooltipTrigger>
              <button
                ref={datePickerTriggerRef}
                type="button"
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  isLocked
                    ? 'cursor-default'
                    : 'hover:text-text-primary hover:bg-secondary cursor-pointer'
                )}
                disabled={isLocked}
                onMouseDown={(event) => {
                  event.stopPropagation();
                  if (!isLocked) {
                    setIsDatePickerOpen(true);
                  }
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
            </TooltipTrigger>
            {isLocked && (
              <TooltipContent>
                {props.t(
                  'teethDiagram.visitLocked',
                  'Visit is locked due to payment'
                )}
              </TooltipContent>
            )}
          </Tooltip>
          <Popover
            open={isTreatmentsPopoverOpen}
            onOpenChange={setIsTreatmentsPopoverOpen}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                onMouseDown={(event) => event.stopPropagation()}
              >
                <ToothIcon size={14} weight="duotone" aria-hidden="true" />
                <span>{treatmentCount}</span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="p-2 w-64"
              onMouseDown={(event) => event.stopPropagation()}
            >
              {hasTreatments ? (
                <ScrollArea className="max-h-60">
                  <div className="flex flex-col gap-0.5">
                    {visit.toothTreatments.map((toothTreatment) => (
                      <div
                        key={toothTreatment.id}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg"
                      >
                        <span
                          className="size-2.5 rounded-full shrink-0 ring-1 ring-black/5"
                          aria-hidden="true"
                          style={{
                            backgroundColor: toothTreatment.treatmentColor
                          }}
                        />
                        <span className="text-sm text-text-primary min-w-0 truncate">
                          #{toothTreatment.toothNumber}{' '}
                          {toothTreatment.treatmentName}
                        </span>
                        <span className="text-xs text-text-tertiary tabular-nums shrink-0 ms-auto">
                          {formatCurrency(toothTreatment.effectivePrice)}
                        </span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <p className="text-sm text-text-tertiary text-center py-3">
                  {props.t('teethDiagram.noTreatmentsInVisit')}
                </p>
              )}
            </PopoverContent>
          </Popover>
          {isLocked ? (
            <Popover
              open={isViewOnlyItemsPopoverOpen}
              onOpenChange={setIsViewOnlyItemsPopoverOpen}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  onMouseDown={(event) => event.stopPropagation()}
                >
                  <CubeIcon size={14} weight="duotone" aria-hidden="true" />
                  <span>{stockItemCount}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={8}
                className="w-64 p-2"
                onMouseDown={(event) => event.stopPropagation()}
              >
                {hasStockItems ? (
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
                          <span className="text-sm text-text-primary min-w-0 truncate">
                            {item.name}
                            {item.quantity > 1 && (
                              <span className="text-text-tertiary ms-1">
                                ×{item.quantity}
                              </span>
                            )}
                          </span>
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
            <Popover
              open={productPicker.isOpen}
              onOpenChange={productPicker.handleOpenChange}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  onMouseDown={(event) => event.stopPropagation()}
                >
                  <CubeIcon size={14} weight="duotone" aria-hidden="true" />
                  <span>{stockItemCount}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={8}
                className="w-80 overflow-hidden p-0"
                onMouseDown={(event) => event.stopPropagation()}
              >
                <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5">
                  <MagnifyingGlassIcon
                    className="size-4 text-text-tertiary"
                    weight="regular"
                    aria-hidden="true"
                  />
                  <input
                    ref={productPicker.searchInputRef}
                    type="text"
                    aria-label={props.t(
                      'stock.restockDialog.searchPlaceholder'
                    )}
                    autoComplete="off"
                    spellCheck={false}
                    value={productPicker.searchQuery}
                    onChange={(event) =>
                      productPicker.setSearchQuery(event.target.value)
                    }
                    onKeyDown={productPicker.handleKeyDown}
                    placeholder={`${props.t('stock.restockDialog.searchPlaceholder')}…`}
                    className="flex-1 bg-transparent text-sm text-text-primary outline-none focus-visible:ring-0 placeholder:text-text-tertiary"
                  />
                </div>
                <div
                  ref={productPicker.setScrollElement}
                  onWheel={(event) => event.stopPropagation()}
                  className="max-h-64 overflow-auto overscroll-contain"
                >
                  {productPicker.isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
                      <SpinnerIcon
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>{props.t('common.loading')}…</span>
                    </div>
                  ) : productPicker.filteredItems.length === 0 ? (
                    <div className="flex items-center justify-center py-6">
                      <Empty>
                        <EmptyHeader>
                          <EmptyMedia variant="icon">
                            <CubeIcon className="size-5" weight="duotone" />
                          </EmptyMedia>
                          <EmptyTitle>
                            {props.t('stock.restockDialog.noProducts')}
                          </EmptyTitle>
                        </EmptyHeader>
                      </Empty>
                    </div>
                  ) : (
                    <>
                      <div
                        className="relative w-full"
                        style={{
                          height: `${productPicker.virtualizer.getTotalSize()}px`
                        }}
                      >
                        {productPicker.virtualizer
                          .getVirtualItems()
                          .map((virtualItem) => {
                            const item =
                              productPicker.filteredItems[virtualItem.index];

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onMouseDown={(event) => {
                                  event.stopPropagation();
                                  productPicker.handleSelect(item);
                                }}
                                style={{
                                  height: `${virtualItem.size}px`,
                                  transform: `translateY(${virtualItem.start}px)`
                                }}
                                className="absolute inset-x-1 top-1 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                              >
                                <ProductImage
                                  name={item.name}
                                  imageUrl={item.imageUrl}
                                  size="md"
                                />
                                <TruncateText
                                  as="p"
                                  className="min-w-0 text-start text-sm font-medium text-text-primary"
                                >
                                  {item.name}
                                </TruncateText>
                                {productPicker.selectedIds.has(item.id) && (
                                  <CheckIcon
                                    className="size-4 shrink-0 text-primary"
                                    weight="bold"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                      </div>
                      {productPicker.isFetchingNextPage && (
                        <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                          <SpinnerIcon
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                          <span>{props.t('common.loading')}…</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
                {hasStockItems && (
                  <div className="border-t border-border-default">
                    <ScrollArea className="max-h-40">
                      <div className="flex flex-col gap-0.5 p-1.5">
                        {props.stockItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2 rounded-lg px-2 py-1.5"
                            onMouseDown={(event) => event.stopPropagation()}
                          >
                            <ProductImage
                              name={item.name}
                              imageUrl={item.imageUrl}
                              size="sm"
                            />
                            <span className="min-w-0 text-sm text-text-primary truncate">
                              {item.name}
                            </span>
                            <QuantityStepper
                              size="sm"
                              value={item.quantity}
                              min={1}
                              onChange={(quantity) =>
                                props.onUpdateStockItemQuantity(
                                  item.id,
                                  quantity
                                )
                              }
                              className="shrink-0 ms-auto"
                            />
                            <button
                              type="button"
                              className="flex items-center justify-center size-5 shrink-0 rounded text-text-tertiary hover:text-error transition-colors cursor-pointer"
                              onMouseDown={(event) => {
                                event.stopPropagation();
                                props.onRemoveStockItem(item.id);
                              }}
                              aria-label={props.t('common.delete')}
                            >
                              <XIcon
                                className="size-3"
                                weight="bold"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          )}
        </div>
        <DateTimePicker
          open={isDatePickerOpen}
          onOpenChange={setIsDatePickerOpen}
          value={dateValue}
          onChange={handleDateChange}
          duration={duration}
          onDurationChange={handleDurationChange}
          triggerRef={datePickerTriggerRef}
        />
      </div>
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 border-t border-border-default/50">
        <span className="text-base font-semibold text-text-primary tabular-nums">
          {formatCurrency(visit.totalPrice)}
        </span>
        {showPayInvoiceButton && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 px-2.5 text-xs"
            onMouseDown={handlePayInvoice}
            disabled={!canPayInvoice}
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
