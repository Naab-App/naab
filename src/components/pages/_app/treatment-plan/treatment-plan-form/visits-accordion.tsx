import { forwardRef, useEffect, useMemo, useRef, useState, useCallback } from 'react';

import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  CoinIcon,
  CoinsIcon,
  PackageIcon,
  TagIcon,
  ToothIcon,
  TrashIcon,
  UserCircleIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { type ConflictCheckParams, DateTimePicker } from '@/components/common/date-time-picker';
import { TruncateText } from '@/components/common';
import {
  buildTreatmentCatalogMap,
  resolveToothPaletteFromTreatments,
  type TeethData,
  ToothSchema,
  type ToothStatus,
  type ToothTreatmentCatalogItem,
  type ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema';
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';
import {
  cn,
  formatDayMonth,
  formatDateTimeCompact,
  formatDurationHumanReadable
} from '@/utils/common';

interface VisitsAccordionProps {
  treatmentPlan: UseTreatmentPlanHook;
  branchId: string | undefined;
  hasProducts: boolean;
  onOpenTeethDialog: (visitIndex: number) => void;
  onOpenStockDialog: (visitIndex: number) => void;
}

const DURATION_TO_MINUTES: Record<string, number> = {
  '15m': 15,
  '30m': 30,
  '45m': 45,
  '1h': 60,
  '2h': 120,
  '3h': 180
};

const MINUTES_TO_DURATION: Record<number, string> = {
  15: '15m',
  30: '30m',
  45: '45m',
  60: '1h',
  120: '2h',
  180: '3h'
};

export function VisitsAccordion(props: VisitsAccordionProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const {
    shouldScrollToVisitError,
    shouldScrollToNewVisit,
    expandedVisitIndex,
    setShouldScrollToVisitError,
    setShouldScrollToNewVisit
  } = tp;
  const visitRefs = useRef<(HTMLDivElement | null)[]>([]);
  const treatmentsSummaryQuery = api.treatments.hooks.useGetTreatmentsSummary();
  const treatmentCatalogMap = useMemo(
    () =>
      buildTreatmentCatalogMap(
        (treatmentsSummaryQuery.data?.data ?? []) as ToothTreatmentCatalogItem[]
      ),
    [treatmentsSummaryQuery.data?.data]
  );

  useEffect(() => {
    if (shouldScrollToVisitError && expandedVisitIndex !== null) {
      const ref = visitRefs.current[expandedVisitIndex];
      if (ref) {
        setTimeout(() => {
          ref.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
      setShouldScrollToVisitError(false);
    }
  }, [shouldScrollToVisitError, expandedVisitIndex, setShouldScrollToVisitError]);

  useEffect(() => {
    if (shouldScrollToNewVisit && expandedVisitIndex !== null) {
      const ref = visitRefs.current[expandedVisitIndex];
      if (ref) {
        setTimeout(() => {
          ref.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      }
      setShouldScrollToNewVisit(false);
    }
  }, [shouldScrollToNewVisit, expandedVisitIndex, setShouldScrollToNewVisit]);

  const handleValueChange = (value: string[]) => {
    const newValue = value[0];
    if (newValue) {
      const index = parseInt(newValue.replace('visit-', ''), 10);
      tp.setExpandedVisitIndex(index);
    } else {
      tp.setExpandedVisitIndex(null);
    }
  };

  return (
    <div className="rounded-xl border border-border-default bg-background-base overflow-hidden">
      <Accordion
        value={tp.expandedVisitIndex !== null ? [`visit-${tp.expandedVisitIndex}`] : []}
        onValueChange={handleValueChange}
      >
        {tp.visits.map((visit, index) => (
          <VisitAccordionItem
            key={visit.id}
            index={index}
            treatmentPlan={tp}
            branchId={props.branchId}
            hasProducts={props.hasProducts}
            onOpenTeethDialog={props.onOpenTeethDialog}
            onOpenStockDialog={props.onOpenStockDialog}
            treatmentCatalogMap={treatmentCatalogMap}
            t={t}
            i18n={i18n}
            isLast={index === tp.visits.length - 1}
            ref={(el) => {
              visitRefs.current[index] = el;
            }}
          />
        ))}
      </Accordion>
    </div>
  );
}

interface VisitAccordionItemProps {
  index: number;
  treatmentPlan: UseTreatmentPlanHook;
  branchId: string | undefined;
  hasProducts: boolean;
  onOpenTeethDialog: (visitIndex: number) => void;
  onOpenStockDialog: (visitIndex: number) => void;
  treatmentCatalogMap: ToothTreatmentCatalogMap;
  t: ReturnType<typeof useTranslation>['t'];
  i18n: ReturnType<typeof useTranslation>['i18n'];
  isLast: boolean;
}

const VisitAccordionItem = forwardRef<HTMLDivElement, VisitAccordionItemProps>(
  function VisitAccordionItem(props, ref) {
    const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
    const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);
    const tp = props.treatmentPlan;

    const visitTitle = tp.form.watch(`visits.${props.index}.name`) ?? '';
    const duration = tp.form.watch(`visits.${props.index}.duration`);
    const scheduledDateTime = tp.form.watch(`visits.${props.index}.scheduledDateTime`);
    const price = tp.form.watch(`visits.${props.index}.price`);
    const watchedTeethData = tp.form.watch(`visits.${props.index}.teethData`);
    const watchedStockItems = tp.form.watch(`visits.${props.index}.stockItems`);

    const teethData: TeethData = useMemo(() => {
      const raw = (watchedTeethData ?? {}) as Record<
        string,
        {
          toothNumber: number;
          status?: ToothStatus;
          treatmentIds?: string[];
          comment?: string;
        }
      >;
      const normalized: TeethData = {};
      for (const [key, value] of Object.entries(raw)) {
        normalized[Number(key)] = {
          toothNumber: value.toothNumber,
          status: value.status ?? 'warning',
          treatmentIds: value.treatmentIds ?? [],
          comment: value.comment
        };
      }
      return normalized;
    }, [watchedTeethData]);

    const selectedTeethWithStatus = useMemo(() => {
      return Object.values(teethData)
        .map((tooth) => ({
          toothNumber: tooth.toothNumber,
          status: tooth.status,
          treatmentIds: tooth.treatmentIds ?? []
        }))
        .sort((a, b) => a.toothNumber - b.toothNumber);
    }, [teethData]);

    const durationInMinutes = duration ? DURATION_TO_MINUTES[duration] : undefined;

    const handleDateTimeChange = (date: Date | null) => {
      tp.form.setValue(`visits.${props.index}.scheduledDateTime`, date ?? undefined, {
        shouldDirty: true,
        shouldValidate: true
      });
      tp.form.clearErrors(`visits.${props.index}.scheduledDateTime`);
    };

    const handleDentistChange = (newDentistId: string) => {
      tp.form.setValue(`visits.${props.index}.dentistId`, newDentistId, {
        shouldDirty: true,
        shouldValidate: true
      });
      if (scheduledDateTime) {
        tp.checkVisitConflict(
          props.index,
          scheduledDateTime,
          duration || '30m',
          newDentistId || undefined
        );
      }
    };

    const handleDurationChange = (minutes: number) => {
      const key = MINUTES_TO_DURATION[minutes];
      if (key) {
        tp.form.setValue(
          `visits.${props.index}.duration`,
          key as '15m' | '30m' | '45m' | '1h' | '2h' | '3h',
          {
            shouldDirty: true,
            shouldValidate: true
          }
        );
      }
    };

    const handleBeforeApply = useCallback(
      async (params: ConflictCheckParams): Promise<string | null> => {
        return tp.createConflictChecker(props.index)(params);
      },
      [tp, props.index]
    );

    const cardTitle = visitTitle.trim()
      ? visitTitle
      : props.t('treatmentPlanPage.visitNumber', { number: props.index + 1 });

    const durationDisplay = durationInMinutes
      ? formatDurationHumanReadable(
        durationInMinutes,
        props.i18n.language === 'ar' ? 'ar' : 'en'
      )
      : '';

    const visitErrors = tp.form.formState.errors.visits?.[props.index];
    const hasVisitErrors = !!visitErrors && Object.keys(visitErrors).length > 0;
    const teethFieldError = visitErrors?.teethData;
    const teethCount = selectedTeethWithStatus.length;
    const stockItemsCount = watchedStockItems?.length ?? 0;
    const hasBranch = !!props.branchId;
    const canModify = tp.canModifyTreatmentPlan;
    const canSelectStock = hasBranch && props.hasProducts;

    return (
      <div ref={ref} className="scroll-mt-24">
        <AccordionItem
          value={`visit-${props.index}`}
          className={cn(
            'border-b border-border-default/60',
            props.isLast && 'border-b-0'
          )}
        >
          <AccordionTrigger className="px-4 md:px-5 hover:bg-background-surface/30 transition-colors">
            <div className="flex flex-col gap-3 flex-1 min-w-0 py-0.5">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-8 h-8 rounded-lg flex items-center justify-center text-sm font-semibold shrink-0 border',
                    hasVisitErrors
                      ? 'bg-error/8 text-error border-error/10'
                      : 'bg-primary/8 text-primary border-primary/10'
                  )}
                >
                  {props.index + 1}
                </div>
                <TruncateText className="font-medium text-text-primary text-[15px]">
                  {cardTitle}
                </TruncateText>
              </div>
              <div className="flex flex-wrap items-center gap-2 xl:ps-11">
                <VisitMetaBadge
                  icon={<CalendarIcon size={13} weight="fill" />}
                  variant={scheduledDateTime ? 'default' : 'muted'}
                >
                  {scheduledDateTime
                    ? formatDayMonth(props.i18n.language, scheduledDateTime)
                    : props.t('treatmentPlanPage.notScheduled')}
                </VisitMetaBadge>
                {durationDisplay && scheduledDateTime && (
                  <VisitMetaBadge
                    icon={<ClockIcon size={13} weight="fill" />}
                    variant="default"
                  >
                    {durationDisplay}
                  </VisitMetaBadge>
                )}
                {price != null && price > 0 && (
                  <VisitMetaBadge
                    icon={<CoinsIcon size={13} weight="fill" />}
                    variant="default"
                  >
                    ₪{price.toLocaleString()}
                  </VisitMetaBadge>
                )}
                <VisitPaymentBadge
                  visitId={tp.visits[props.index]?.id ?? ''}
                  getPaymentStatus={tp.getVisitPaymentStatus}
                  t={props.t}
                />
                {teethCount > 0 && (
                  <TeethPreview
                    teeth={selectedTeethWithStatus}
                    treatmentCatalogMap={props.treatmentCatalogMap}
                    maxVisible={3}
                  />
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="lightDestructive"
              size="equal"
              className="h-8 w-8 shrink-0"
              title={props.t('treatmentPlanPage.deleteVisit')}
              disabled={!canModify}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                tp.removeVisit?.(props.index);
              }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <TrashIcon size={17} weight="regular" />
            </Button>
          </AccordionTrigger>
          <AccordionPanel className="px-4 md:px-5 pb-5">
            <div className="flex flex-col gap-5 pt-3 xl:ps-11">
              <FormField
                name={`visits.${props.index}.name`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>{props.t('treatmentPlanPage.visitTitle')}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={props.t('treatmentPlanPage.visitTitlePlaceholder')}
                        size="xl"
                        disabled={!canModify}
                        prefixIcon={
                          <TagIcon size={18} weight="duotone" className="text-text-tertiary shrink-0" />
                        }
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  name={`visits.${props.index}.scheduledDateTime`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{props.t('treatmentPlanPage.dateTime')}</FormLabel>
                      <Button
                        ref={dateTimePickerTriggerRef}
                        type="button"
                        variant="outline"
                        className="w-full justify-start text-sm font-normal px-3 gap-2 h-10"
                        disabled={!canModify}
                        onClick={() => setIsDateTimePickerOpen(true)}
                      >
                        <CalendarIcon size={18} weight="regular" className="text-text-tertiary" />
                        {field.value ? (
                          <TruncateText>
                            {formatDateTimeCompact(props.i18n.language, field.value)}
                          </TruncateText>
                        ) : (
                          <span className="text-text-tertiary">
                            {props.t('treatmentPlanPage.selectDateTime')}
                          </span>
                        )}
                      </Button>
                      {field.value && durationDisplay && (
                        <Button
                          type="button"
                          variant="link"
                          size="link"
                          className="text-xs font-medium text-primary"
                          disabled={!canModify}
                          onClick={() => setIsDateTimePickerOpen(true)}
                        >
                          {durationDisplay}
                        </Button>
                      )}
                      <DateTimePicker
                        open={isDateTimePickerOpen}
                        onOpenChange={setIsDateTimePickerOpen}
                        value={field.value}
                        onChange={handleDateTimeChange}
                        duration={durationInMinutes}
                        onDurationChange={handleDurationChange}
                        triggerRef={dateTimePickerTriggerRef}
                        onBeforeApply={handleBeforeApply}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name={`visits.${props.index}.price`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>{props.t('treatmentPlanPage.price')}</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          className="h-10"
                          disabled={!canModify}
                          prefixIcon={
                            <CoinIcon size={18} weight="duotone" className="text-text-tertiary shrink-0" />
                          }
                          {...field}
                          value={field.value ?? ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            field.onChange(value === '' ? null : parseFloat(value));
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              {!tp.isDentistRole && (
                <FormField
                  name={`visits.${props.index}.dentistId`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{props.t('treatmentPlanPage.doctor')}</FormLabel>
                      <FormControl>
                        <Select
                          value={field.value || tp.defaultDentistId}
                          onValueChange={handleDentistChange}
                          disabled={!canModify}
                        >
                          <SelectTrigger className="h-10">
                            <div className="flex items-center gap-2">
                              <UserCircleIcon size={18} className="text-text-tertiary" />
                              <SelectValue
                                placeholder={props.t('treatmentPlanPage.selectDoctor')}
                              />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            {tp.dentists.map((dentist) => (
                              <SelectItem key={dentist.id} value={dentist.id}>
                                {dentist.user?.name ?? props.t('common.unknownDoctor')}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <FormField
                name={`visits.${props.index}.description`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{props.t('treatmentPlanPage.visitDescription')}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={props.t('treatmentPlanPage.visitDescriptionPlaceholder')}
                        className="min-h-20 resize-none"
                        maxLength={1000}
                        disabled={!canModify}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <FormLabel className="mb-3">{props.t('treatmentPlanPage.teeth')}</FormLabel>
                  <button
                    type="button"
                    className={cn(
                      'flex items-center cursor-pointer gap-4 p-4 rounded-xl w-full border transition-colors text-start',
                      teethFieldError
                        ? 'border-error/50 bg-error/4 hover:bg-error/8'
                        : 'border-border-default hover:bg-background-surface/50 hover:border-border-dark/50'
                    )}
                    disabled={!canModify}
                    onClick={() => props.onOpenTeethDialog(props.index)}
                  >
                    <div
                      className={cn(
                        'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border',
                        teethCount > 0
                          ? 'bg-primary/8 border-primary/15 text-primary'
                          : 'bg-background-surface border-border-default text-text-tertiary'
                      )}
                    >
                      <ToothIcon size={22} weight="duotone" />
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-sm font-medium text-text-primary">
                        {teethCount > 0
                          ? props.t('treatmentPlanPage.teethSelected', { count: teethCount })
                          : props.t('treatmentPlanPage.selectTeeth')}
                      </span>
                      <span className="text-xs text-text-tertiary">
                        {props.t('treatmentPlanPage.clickToEditTeeth')}
                      </span>
                    </div>
                    {teethCount > 0 && (
                      <div className="ms-auto">
                        <TeethPreview
                          teeth={selectedTeethWithStatus}
                          treatmentCatalogMap={props.treatmentCatalogMap}
                          maxVisible={3}
                          size="md"
                        />
                      </div>
                    )}
                  </button>
                </div>
                <div>
                  <FormLabel className="mb-3">{props.t('treatmentPlanPage.stockItems')}</FormLabel>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger className="w-full">
                        <span className="w-full" tabIndex={!canSelectStock ? 0 : undefined}>
                          <button
                            type="button"
                            className={cn(
                              'flex items-center gap-4 p-4 cursor-pointer rounded-xl border transition-colors text-start w-full',
                              !canModify || !canSelectStock
                                ? 'border-border-default/50 bg-background-muted/30 cursor-not-allowed opacity-60'
                                : 'border-border-default hover:bg-background-surface/50 hover:border-border-dark/50'
                            )}
                            onClick={() =>
                              canModify &&
                              canSelectStock &&
                              props.onOpenStockDialog(props.index)
                            }
                            disabled={!canModify || !canSelectStock}
                          >
                            <div
                              className={cn(
                                'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border',
                                stockItemsCount > 0
                                  ? 'bg-primary/8 border-primary/15 text-primary'
                                  : 'bg-background-surface border-border-default text-text-tertiary'
                              )}
                            >
                              <PackageIcon size={22} weight="duotone" />
                            </div>
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="text-sm font-medium text-text-primary">
                                {stockItemsCount > 0
                                  ? props.t('treatmentPlanPage.stockItemsAttached', { count: stockItemsCount })
                                  : props.t('treatmentPlanPage.selectStockItems')}
                              </span>
                              <span className="text-xs text-text-tertiary">
                                {props.t('treatmentPlanPage.clickToEditStock')}
                              </span>
                            </div>
                            {stockItemsCount > 0 && (
                              <div className="ms-auto">
                                <span className="text-xs font-medium text-primary bg-primary/8 px-2 py-1 rounded-md">
                                  {stockItemsCount}
                                </span>
                              </div>
                            )}
                          </button>
                        </span>
                      </TooltipTrigger>
                      {!canSelectStock && (
                        <TooltipContent variant="error">
                          {!hasBranch
                            ? props.t('treatmentPlanPage.noBranchSelectedStock')
                            : props.t('treatmentPlanPage.noProductsAvailable')}
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
            </div>
          </AccordionPanel>
        </AccordionItem>
      </div>
    );
  });

interface VisitMetaBadgeProps {
  icon: React.ReactNode;
  children: React.ReactNode;
  variant: 'default' | 'muted';
}

function VisitMetaBadge(props: VisitMetaBadgeProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border',
        props.variant === 'default' && 'bg-background-surface border-border-default/80 text-text-secondary',
        props.variant === 'muted' && 'bg-background-muted/50 border-border-default/50 text-text-tertiary'
      )}
    >
      <span className="opacity-70">{props.icon}</span>
      <span>{props.children}</span>
    </div>
  );
}

interface VisitPaymentBadgeProps {
  visitId: string;
  getPaymentStatus: (visitId: string) => 'paid' | 'partial' | 'unpaid' | null;
  t: ReturnType<typeof useTranslation>['t'];
}

function VisitPaymentBadge(props: VisitPaymentBadgeProps) {
  const status = props.getPaymentStatus(props.visitId);

  if (!status || status === 'unpaid') return null;

  if (status === 'paid') {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border bg-success/10 border-success/20 text-success">
        <CheckCircleIcon size={13} weight="fill" />
        <span>{props.t('treatmentPlanPage.visitPaid')}</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border bg-warning/10 border-warning/20 text-warning">
      <WarningCircleIcon size={13} weight="fill" />
      <span>{props.t('treatmentPlanPage.visitPartiallyPaid')}</span>
    </div>
  );
}

interface TeethPreviewProps {
  teeth: Array<{ toothNumber: number; status?: ToothStatus; treatmentIds?: string[] }>;
  treatmentCatalogMap?: ToothTreatmentCatalogMap;
  maxVisible: number;
  size?: 'sm' | 'md';
}

function TeethPreview(props: TeethPreviewProps) {
  const { t } = useTranslation();
  const visibleTeeth = props.teeth.slice(0, props.maxVisible);
  const remaining = props.teeth.length - props.maxVisible;
  const dimensions = props.size === 'md' ? 'w-7 h-7' : 'w-6 h-6';
  const iconSize = props.size === 'md' ? 16 : 14;

  return (
    <div className="flex items-center gap-1">
      {visibleTeeth.map((tooth) => (
        <div
          key={tooth.toothNumber}
          className={cn(
            'flex items-center justify-center rounded-md border',
            dimensions,
            tooth.status === 'warning' && 'bg-warning/8 border-warning/20',
            tooth.status === 'danger' && 'bg-error/8 border-error/20',
            !tooth.status && 'bg-background-surface border-border-default'
          )}
        >
          <ToothSchema
            tooth={tooth.toothNumber}
            size={iconSize}
            status={tooth.status}
            customColors={resolveToothPaletteFromTreatments(
              { treatmentIds: tooth.treatmentIds },
              props.treatmentCatalogMap
            )}
          />
        </div>
      ))}
      {remaining > 0 && (
        <span className="text-[11px] font-medium text-text-tertiary px-1">
          {t('common.andMore', { count: remaining })}
        </span>
      )}
    </div>
  );
}
