import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { VisitResponse } from '@/api/visits/types';
import {
  CalendarBlankIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  PackageIcon,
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
import { TruncateText } from '@/components/common/truncate-text';
import type { VisitStockItem } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { formatDayMonth } from '@/utils/common/date-format';

interface SidebarVisitCardProps {
  visit: VisitResponse;
  isSelected: boolean;
  isLocked: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onPayInvoice?: () => Promise<void>;
  onUpdateVisit: TeethDiagramHook['updateVisit'];
  selectedStockIds: Set<string>;
  onSelectStockItem: (item: StockItemListItem) => void;
  onRemoveStockItem: (itemId: string) => void;
  stockItems: VisitStockItem[];
  dentists: TeethDiagramHook['dentistOptions'];
  t: TFunction;
  locale: string;
}

const STATUS_CONFIG = {
  draft: { icon: ClockIcon, variant: 'secondary' as const },
  scheduled: { icon: CalendarBlankIcon, variant: 'secondary' as const },
  confirmed: { icon: CalendarBlankIcon, variant: 'default' as const },
  in_progress: { icon: ClockIcon, variant: 'default' as const },
  completed: { icon: CheckCircleIcon, variant: 'default' as const },
  cancelled: { icon: ClockIcon, variant: 'destructive' as const },
  no_show: { icon: ClockIcon, variant: 'warning' as const },
  late: { icon: ClockIcon, variant: 'warning' as const }
} as const;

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
  const config = STATUS_CONFIG[visit.status] ?? STATUS_CONFIG.draft;
  const StatusIcon = config.icon;
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isDentistPopoverOpen, setIsDentistPopoverOpen] = useState(false);
  const [isTreatmentsPopoverOpen, setIsTreatmentsPopoverOpen] = useState(false);
  const [isViewOnlyItemsPopoverOpen, setIsViewOnlyItemsPopoverOpen] =
    useState(false);
  const [isPayingInvoice, setIsPayingInvoice] = useState(false);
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
  const canPayInvoice =
    Boolean(visit.invoiceId) &&
    visit.invoiceStatus !== 'paid' &&
    visit.invoiceStatus !== 'cancelled' &&
    !visit.id.startsWith('temp-') &&
    Boolean(props.onPayInvoice);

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
    if (!canPayInvoice || !props.onPayInvoice || isPayingInvoice) {
      return;
    }

    setIsPayingInvoice(true);
    try {
      await props.onPayInvoice();
    } finally {
      setIsPayingInvoice(false);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={props.onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          props.onSelect();
        }
      }}
      className={cn(
        'group relative w-full rounded-xl border px-4 py-4 text-start cursor-pointer transition-colors duration-150',
        isSelected
          ? 'border-primary/40 bg-primary/5'
          : 'border-border-default/60 bg-background-default hover:border-border-default'
      )}
    >
      {visit.status === 'draft' && (
        <Button
          variant="outline"
          size="equal"
          className="absolute -top-2 -end-2 size-7 p-1.5 2xl:opacity-0 2xl:group-hover:opacity-100 transition-opacity duration-150 z-10 !bg-white dark:!bg-zinc-900 rounded-full shadow-sm hover:!bg-red-50 dark:hover:!bg-red-950 hover:border-error/40"
          onClick={(event) => {
            event.stopPropagation();
            props.onDelete();
          }}
        >
          <XIcon className="size-3.5 text-error" weight="bold" />
        </Button>
      )}
      <div className="flex items-center gap-1 min-w-0">
        <Tooltip>
          <TooltipTrigger>
            <Button
              ref={datePickerTriggerRef}
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5 px-2.5 h-8 text-text-secondary hover:text-text-primary shrink-0"
              disabled={isLocked}
              onClick={(event) => {
                event.stopPropagation();
                if (!isLocked) {
                  setIsDatePickerOpen(true);
                }
              }}
            >
              <CalendarIcon size={16} weight="duotone" className="shrink-0" />
              <span className="text-sm font-medium truncate">
                {visit.scheduledAt
                  ? formatDayMonth(props.locale, visit.scheduledAt)
                  : props.t('treatmentPlanPage.notScheduled')}
              </span>
            </Button>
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
          open={isDentistPopoverOpen && !isLocked}
          onOpenChange={(open) => !isLocked && setIsDentistPopoverOpen(open)}
        >
          <Tooltip>
            <TooltipTrigger>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 px-2.5 h-8 text-text-secondary hover:text-text-primary min-w-0 flex-1 justify-start"
                  disabled={isLocked}
                  onClick={(event) => event.stopPropagation()}
                >
                  {currentDentist ? (
                    <>
                      <UserAvatar
                        name={currentDentist.user.name}
                        imageUrl={currentDentist.user.image}
                        size="xs"
                        className="size-5"
                      />
                      <span className="text-sm font-medium truncate">
                        {currentDentist.user.name}
                      </span>
                    </>
                  ) : (
                    <>
                      <UserIcon
                        size={16}
                        weight="duotone"
                        className="shrink-0"
                      />
                      <span className="text-sm font-medium truncate">
                        {visit.dentistName ?? props.t('common.unknownDoctor')}
                      </span>
                    </>
                  )}
                </Button>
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
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex flex-col gap-0.5">
              {props.dentists.map((dentist) => (
                <button
                  key={dentist.id}
                  type="button"
                  className={cn(
                    'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start transition-colors cursor-pointer',
                    'hover:bg-background-surface',
                    dentist.id === visit.dentistId && 'bg-primary/5'
                  )}
                  onClick={() => handleDentistSelect(dentist.id)}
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
                      className="text-primary shrink-0"
                    />
                  )}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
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
      <div className="flex items-center gap-1 mt-1.5">
        {isLocked ? (
          <Popover
            open={isViewOnlyItemsPopoverOpen}
            onOpenChange={setIsViewOnlyItemsPopoverOpen}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="relative overflow-visible gap-1.5 px-2.5 h-8 text-text-secondary hover:text-text-primary"
                onClick={(event) => event.stopPropagation()}
              >
                <PackageIcon size={16} weight="duotone" className="shrink-0" />
                <span className="text-sm font-medium truncate">
                  {props.t('teethDiagram.usedItems')}
                </span>
                {hasStockItems && (
                  <span className="absolute -top-0.5 -start-0.5 size-2 rounded-full bg-error" />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              sideOffset={8}
              className="w-64 p-2"
              onClick={(event) => event.stopPropagation()}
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
                            <span className="text-text-tertiary ml-1">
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
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="relative overflow-visible gap-1.5 px-2.5 h-8 text-text-secondary hover:text-text-primary"
                onClick={(event) => event.stopPropagation()}
              >
                <PackageIcon size={16} weight="duotone" className="shrink-0" />
                <span className="text-sm font-medium truncate">
                  {props.t('teethDiagram.usedItems')}
                </span>
                {hasStockItems && (
                  <span className="absolute -top-0.5 -start-0.5 size-2 rounded-full bg-error" />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              sideOffset={8}
              className="w-80 overflow-hidden p-0"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5">
                <MagnifyingGlassIcon
                  className="size-4 text-text-tertiary"
                  weight="regular"
                />
                <input
                  ref={productPicker.searchInputRef}
                  type="text"
                  value={productPicker.searchQuery}
                  onChange={(event) =>
                    productPicker.setSearchQuery(event.target.value)
                  }
                  onKeyDown={productPicker.handleKeyDown}
                  placeholder={props.t('stock.restockDialog.searchPlaceholder')}
                  className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
                />
              </div>
              <div
                ref={productPicker.setScrollElement}
                onWheel={(event) => event.stopPropagation()}
                className="max-h-64 overflow-auto overscroll-contain"
              >
                {productPicker.isLoading ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-sm text-text-secondary">
                    <SpinnerIcon className="size-4 animate-spin" />
                    <span>{props.t('common.loading')}</span>
                  </div>
                ) : productPicker.filteredItems.length === 0 ? (
                  <div className="py-6 text-center text-sm text-text-secondary">
                    {props.t('stock.restockDialog.noProducts')}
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
                              onClick={() => productPicker.handleSelect(item)}
                              style={{
                                height: `${virtualItem.size}px`,
                                transform: `translateY(${virtualItem.start}px)`
                              }}
                              className="absolute inset-x-1 top-1 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-secondary/40"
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
                                />
                              )}
                            </button>
                          );
                        })}
                    </div>
                    {productPicker.isFetchingNextPage && (
                      <div className="flex items-center justify-center gap-2 py-3 text-sm text-text-secondary">
                        <SpinnerIcon className="size-4 animate-spin" />
                        <span>{props.t('common.loading')}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </PopoverContent>
          </Popover>
        )}
        <Popover
          open={isTreatmentsPopoverOpen}
          onOpenChange={setIsTreatmentsPopoverOpen}
        >
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="relative overflow-visible gap-1.5 px-2.5 h-8 text-text-secondary hover:text-text-primary"
              onClick={(event) => event.stopPropagation()}
            >
              <ToothIcon size={16} weight="duotone" className="shrink-0" />
              <span className="text-sm font-medium truncate">
                {props.t('teethDiagram.treatments')}
              </span>
              {hasTreatments && (
                <span className="absolute -top-0.5 -start-0.5 size-2 rounded-full bg-error" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="p-2 w-64"
            onClick={(event) => event.stopPropagation()}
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
                        style={{
                          backgroundColor: toothTreatment.treatmentColor
                        }}
                      />
                      <span className="text-sm text-text-primary min-w-0 truncate">
                        #{toothTreatment.toothNumber}{' '}
                        {toothTreatment.treatmentName}
                      </span>
                      <span className="text-xs text-text-tertiary tabular-nums shrink-0">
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
      </div>
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border-default/40">
        <div className="flex items-center gap-1.5">
          {visit.invoiceStatus === 'paid' ? (
            <Badge variant="success" className="text-sm px-2.5 py-0.5">
              <CheckCircleIcon className="size-4" weight="bold" />
              {props.t('teethDiagram.invoiceStatus.paid')}
            </Badge>
          ) : visit.invoiceStatus === 'partial' ? (
            <Badge variant="warning" className="text-sm px-2.5 py-0.5">
              <ClockIcon className="size-4" weight="bold" />
              {props.t('teethDiagram.invoiceStatus.partial')}
            </Badge>
          ) : (
            <Badge variant={config.variant} className="text-sm px-2.5 py-0.5">
              <StatusIcon className="size-4" weight="bold" />
              {props.t(
                `teethDiagram.visitStatus.${visit.status}`,
                visit.status
              )}
            </Badge>
          )}
          {canPayInvoice && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 gap-1.5 px-2.5 text-xs"
              onClick={handlePayInvoice}
            >
              <ReceiptIcon className="size-3.5" weight="duotone" />
              {props.t('teethDiagram.payInvoice')}
            </Button>
          )}
        </div>
        <span className="text-base font-semibold text-text-primary tabular-nums">
          {formatCurrency(visit.totalPrice)}
        </span>
      </div>
    </div>
  );
});
