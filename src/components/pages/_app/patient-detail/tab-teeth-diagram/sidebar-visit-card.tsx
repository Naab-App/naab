import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { StockItemListItem } from '@/api/stock/types';
import type { ToothTreatmentResponse, VisitResponse } from '@/api/visits/types';
import {
  BuildingsIcon,
  CalendarIcon,
  CheckIcon,
  CubeIcon,
  ReceiptIcon,
  ToothIcon,
  TrashIcon,
  UserIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import { addMinutes } from 'date-fns';
import type { TFunction } from 'i18next';
import { AnimatePresence, motion } from 'motion/react';
import { DateTimePicker } from '@/components/common/date-time-picker/date-time-picker';
import { ProductImage } from '@/components/common/product-image/product-image';
import { StockItemsDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-teeth-diagram/stock-items-dialog';
import type { VisitStockItem } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tab-teeth-diagram';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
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

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface VisitTreatmentRowProps {
  treatment: ToothTreatmentResponse;
  isLocked: boolean;
  onRemove: (toothTreatmentId: string) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onHighlight: (rect: HighlightRect) => void;
}

function VisitTreatmentRow(props: VisitTreatmentRowProps) {
  const [isHovered, setIsHovered] = useState(false);
  const itemRef = useRef<HTMLButtonElement>(null);
  const { containerRef, onHighlight } = props;

  const handleMouseEnter = useCallback(() => {
    setIsHovered(true);
    if (!itemRef.current || !containerRef.current) return;

    const itemRect = itemRef.current.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    onHighlight({
      top: itemRect.top - containerRect.top + containerRef.current.scrollTop,
      left:
        itemRect.left - containerRect.left + containerRef.current.scrollLeft,
      width: itemRect.width,
      height: itemRect.height
    });
  }, [containerRef, onHighlight]);

  if (props.isLocked) {
    return (
      <div className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start">
        <span
          className="size-5 shrink-0 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.treatmentColor }}
        />
        <span className="flex-1 truncate text-sm font-medium text-text-primary">
          <span className="text-text-tertiary">
            #{props.treatment.toothNumber}
          </span>{' '}
          {props.treatment.treatmentName}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
          {formatCurrency(props.treatment.effectivePrice)}
        </span>
      </div>
    );
  }

  return (
    <button
      ref={itemRef}
      type="button"
      onClick={() => props.onRemove(props.treatment.id)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setIsHovered(false)}
      className="relative z-10 flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-start"
    >
      <span className="relative flex size-5 shrink-0 items-center justify-center">
        <motion.span
          initial={false}
          animate={{ opacity: isHovered ? 0 : 1 }}
          transition={{ duration: 0.15 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-4 rounded-full ring-1 ring-black/5"
          style={{ backgroundColor: props.treatment.treatmentColor }}
        />
        <motion.span
          initial={false}
          animate={{ opacity: isHovered ? 1 : 0 }}
          transition={{ duration: 0.15 }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <XCircleIcon className="size-5 text-error" weight="fill" />
        </motion.span>
      </span>
      <span className="flex-1 truncate text-sm font-medium text-text-primary">
        <span className="text-text-tertiary">
          #{props.treatment.toothNumber}
        </span>{' '}
        {props.treatment.treatmentName}
      </span>
      <span className="shrink-0 text-xs tabular-nums text-text-tertiary">
        {formatCurrency(props.treatment.effectivePrice)}
      </span>
    </button>
  );
}

interface VisitTreatmentsPopoverContentProps {
  visit: VisitResponse;
  isLocked: boolean;
  onRemoveToothTreatment: (visitId: string, toothTreatmentId: string) => void;
  t: TFunction;
}

function VisitTreatmentsPopoverContent(
  props: VisitTreatmentsPopoverContentProps
) {
  const { visit, isLocked } = props;
  const { isAbove } = useBreakpoint();
  const containerRef = useRef<HTMLDivElement>(null);
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );

  const groupedByTooth = useMemo(() => {
    const groups = new Map<number, ToothTreatmentResponse[]>();
    for (const tt of visit.toothTreatments) {
      const existing = groups.get(tt.toothNumber);
      if (existing) {
        existing.push(tt);
      } else {
        groups.set(tt.toothNumber, [tt]);
      }
    }

    return Array.from(groups.entries()).sort(([a], [b]) => a - b);
  }, [visit.toothTreatments]);

  if (visit.toothTreatments.length === 0) {
    return (
      <p className="text-sm text-text-tertiary text-center py-3">
        {props.t('teethDiagram.noTreatmentsInVisit')}
      </p>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseLeave={() => setHighlightRect(null)}
      className="relative max-h-60 overflow-auto overscroll-contain hide-scrollbar"
    >
      <AnimatePresence>
        {highlightRect && !isLocked && isAbove('2xl') && (
          <motion.div
            key="visit-highlight"
            className="pointer-events-none absolute z-0 rounded-lg bg-error/10"
            initial={false}
            animate={{
              x: highlightRect.left,
              y: highlightRect.top,
              width: highlightRect.width,
              height: highlightRect.height,
              opacity: 1
            }}
            exit={{ opacity: 0 }}
            transition={{
              type: 'spring',
              stiffness: 400,
              damping: 25,
              mass: 1,
              opacity: { duration: 0.15 }
            }}
            style={{ top: 0, left: 0 }}
          />
        )}
      </AnimatePresence>
      {groupedByTooth.map(([toothNumber, treatments], groupIndex) => (
        <div key={toothNumber}>
          {groupIndex > 0 && (
            <div className="mx-2.5 my-1 border-t border-border-default" />
          )}
          {treatments.map((toothTreatment) => (
            <VisitTreatmentRow
              key={toothTreatment.id}
              treatment={toothTreatment}
              isLocked={isLocked}
              onRemove={(id) => props.onRemoveToothTreatment(visit.id, id)}
              containerRef={containerRef}
              onHighlight={setHighlightRect}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export const SidebarVisitCard = memo(function SidebarVisitCard(
  props: SidebarVisitCardProps
) {
  const { visit, isSelected, isLocked } = props;
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isDentistPopoverOpen, setIsDentistPopoverOpen] = useState(false);
  const [isBranchPopoverOpen, setIsBranchPopoverOpen] = useState(false);
  const [isTreatmentsPopoverOpen, setIsTreatmentsPopoverOpen] = useState(false);
  const [isViewOnlyItemsPopoverOpen, setIsViewOnlyItemsPopoverOpen] =
    useState(false);
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const isPayingInvoiceRef = useRef(false);
  const datePickerTriggerRef = useRef<HTMLButtonElement>(null);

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
  const currentBranch = useMemo(
    () => props.branches.find((branch) => branch.id === visit.branchId),
    [props.branches, visit.branchId]
  );

  const hasStockItems = props.stockItems.length > 0;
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
  const showPayInvoiceButton = !isInvoicePaid && !isInvoiceCancelled;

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

  const handleBranchSelect = (branchId: string) => {
    if (branchId === visit.branchId) {
      setIsBranchPopoverOpen(false);

      return;
    }
    props.onUpdateVisit(visit.id, { branchId });
    setIsBranchPopoverOpen(false);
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
              <Popover
                open={isDentistPopoverOpen}
                onOpenChange={setIsDentistPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label={
                      currentDentist?.user.name ??
                      props.t('common.unknownDoctor')
                    }
                    className={cn(
                      'flex h-11 w-full min-w-0 items-center justify-start gap-2 rounded-lg py-1 ps-1 pe-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 hover:bg-secondary cursor-pointer'
                    )}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {currentDentist ? (
                      <UserAvatar
                        name={currentDentist.user.name}
                        imageUrl={currentDentist.user.image}
                        size="sm"
                        className="size-9 shrink-0"
                      />
                    ) : (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background-surface">
                        <UserIcon
                          size={18}
                          weight="duotone"
                          className="text-text-tertiary"
                          aria-hidden="true"
                        />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text-primary">
                        {currentDentist?.user.name ??
                          visit.dentistName ??
                          props.t('common.unknownDoctor')}
                      </p>
                      <p className="truncate text-xs text-text-tertiary">
                        {props.t('common.dentist')}
                      </p>
                    </div>
                  </button>
                </PopoverTrigger>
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
                          'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                          'hover:bg-background-surface',
                          dentist.id === visit.dentistId && 'bg-primary/5'
                        )}
                        onClick={(event) => {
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
            </div>
            <div className="min-w-0 flex-1 basis-0">
              <Popover
                open={isBranchPopoverOpen}
                onOpenChange={setIsBranchPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="flex h-11 w-full min-w-0 items-center justify-start gap-2 rounded-lg py-1 ps-1 pe-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 hover:bg-secondary cursor-pointer"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background-elevated">
                      <BuildingsIcon
                        size={18}
                        weight="duotone"
                        className="text-text-tertiary"
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-text-primary">
                        {currentBranch?.name ??
                          props.t('stock.filters.selectBranch')}
                      </p>
                      <p className="truncate text-xs text-text-tertiary">
                        {currentBranch?.address ??
                          currentBranch?.city ??
                          currentBranch?.code ??
                          props.t('stock.filters.branch')}
                      </p>
                    </div>
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-64 p-1.5"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="flex flex-col gap-0.5">
                    {props.branches.map((branch) => (
                      <button
                        key={branch.id}
                        type="button"
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                          'hover:bg-background-surface',
                          branch.id === visit.branchId && 'bg-primary/5'
                        )}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleBranchSelect(branch.id);
                        }}
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background-elevated">
                          <BuildingsIcon
                            size={18}
                            weight="duotone"
                            className="text-text-tertiary"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-text-primary">
                            {branch.name}
                          </p>
                          <p className="truncate text-xs text-text-tertiary">
                            {branch.address ??
                              branch.city ??
                              branch.code ??
                              props.t('stock.filters.branch')}
                          </p>
                        </div>
                        {branch.id === visit.branchId && (
                          <CheckIcon
                            size={16}
                            weight="bold"
                            className="ms-auto shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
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
                ref={datePickerTriggerRef}
                type="button"
                className={cn(
                  'inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 hover:text-text-primary hover:bg-secondary cursor-pointer'
                )}
                onClick={(event) => {
                  event.stopPropagation();
                  setIsDatePickerOpen(true);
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
                open={isTreatmentsPopoverOpen}
                onOpenChange={setIsTreatmentsPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ToothIcon size={14} weight="duotone" aria-hidden="true" />
                    <span>{treatmentCount}</span>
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
                  open={isViewOnlyItemsPopoverOpen}
                  onOpenChange={setIsViewOnlyItemsPopoverOpen}
                >
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <CubeIcon size={14} weight="duotone" aria-hidden="true" />
                      <span>{stockItemCount}</span>
                    </button>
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
                <>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-xs transition-colors rounded px-1.5 py-1 -mx-1.5 -my-1 hover:text-text-primary hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                    onClick={(event) => {
                      event.stopPropagation();
                      setIsStockDialogOpen(true);
                    }}
                  >
                    <CubeIcon size={14} weight="duotone" aria-hidden="true" />
                    <span>{stockItemCount}</span>
                  </button>
                  <StockItemsDialog
                    open={isStockDialogOpen}
                    onOpenChange={setIsStockDialogOpen}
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
              open={isDatePickerOpen}
              onOpenChange={setIsDatePickerOpen}
              value={dateValue}
              onChange={handleDateChange}
              duration={duration}
              onDurationChange={handleDurationChange}
              triggerRef={datePickerTriggerRef}
              forceTextStart
            />
          </>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 min-h-[49px] px-3.5 py-2.5 border-t border-border-default/50">
        <span className="text-base font-semibold text-text-primary tabular-nums">
          {formatCurrency(visit.totalPrice)}
        </span>
        {showPayInvoiceButton && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 px-2.5 text-xs"
            onClick={handlePayInvoice}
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
