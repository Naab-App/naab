import { forwardRef, useMemo, useRef, useState } from 'react';

import {
  CalendarIcon,
  CaretDownIcon,
  TrashIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { DateTimePicker } from '@/components/common/date-time-picker';
import {
  type TeethData,
  TeethSchema,
  ToothSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverAnchor,
  PopoverContent
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useBreakpoint } from '@/hooks/common';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';
import { cn, formatDurationHumanReadable } from '@/utils/common';

import { ToothPopover } from './tooth-popover';

interface VisitTimelineCardProps {
  index: number;
  treatmentPlan: UseTreatmentPlanHook;
  isLast: boolean;
  isHighlighted?: boolean;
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

export const VisitTimelineCard = forwardRef<HTMLDivElement, VisitTimelineCardProps>(
  function VisitTimelineCard(props, ref) {
    const { t, i18n } = useTranslation();
    const { isMobile, isBelow } = useBreakpoint();
    const isBelowXl = isBelow('xl');
    const tp = props.treatmentPlan;
    const index = props.index;
    const isHighlighted = props.isHighlighted ?? false;
    const shouldStartExpanded = tp.expandedVisitIndex === index || index === 0;
    const [isExpanded, setIsExpanded] = useState(shouldStartExpanded);
    const [hasAutoExpanded, setHasAutoExpanded] = useState(false);

    if (tp.expandedVisitIndex === index && !hasAutoExpanded) {
      setIsExpanded(true);
      setHasAutoExpanded(true);
    }
    const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
    const [popoverTooth, setPopoverTooth] = useState<number | null>(null);
    const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

    const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
    const duration = tp.form.watch(`visits.${index}.duration`);
    const scheduledDateTime = tp.form.watch(
      `visits.${index}.scheduledDateTime`
    );
    const price = tp.form.watch(`visits.${index}.price`);
    const watchedTeethData = tp.form.watch(`visits.${index}.teethData`);
    const rawTeethData = useMemo(() => {
      return (watchedTeethData ?? {}) as Record<
        string,
        { toothNumber: number; status?: ToothStatus; comment?: string }
      >;
    }, [watchedTeethData]);

    const teethData: TeethData = useMemo(() => {
      const normalized: TeethData = {};
      for (const [key, value] of Object.entries(rawTeethData)) {
        normalized[Number(key)] = {
          toothNumber: value.toothNumber,
          status: value.status ?? 'warning',
          comment: value.comment
        };
      }
      return normalized;
    }, [rawTeethData]);

    const selectedTeethWithStatus = useMemo(() => {
      return Object.values(teethData)
        .map((tooth) => ({
          toothNumber: tooth.toothNumber,
          status: tooth.status
        }))
        .sort((a, b) => a.toothNumber - b.toothNumber);
    }, [teethData]);

    const durationInMinutes = duration ? DURATION_TO_MINUTES[duration] : 30;

    const handleDateTimeChange = (date: Date | null) => {
      tp.form.setValue(`visits.${index}.scheduledDateTime`, date ?? undefined, {
        shouldDirty: true,
        shouldValidate: true
      });
    };

    const handleDurationChange = (minutes: number) => {
      const key = MINUTES_TO_DURATION[minutes];
      if (key) {
        tp.form.setValue(`visits.${index}.duration`, key as '15m' | '30m' | '45m' | '1h' | '2h' | '3h', {
          shouldDirty: true,
          shouldValidate: true
        });
      }
    };

    const setTeethData = (next: typeof rawTeethData) => {
      // @ts-expect-error - Form schema expects strict TeethData but we handle defaults in normalization
      tp.form.setValue(`visits.${index}.teethData`, next, {
        shouldDirty: true,
        shouldValidate: true
      });
    };

    const handleToothSelect = (toothNumber: number) => {
      setPopoverTooth(toothNumber);
    };

    const handleStatusChange = (toothNumber: number, status: ToothStatus) => {
      if (status === 'healthy') {
        handleRemoveTooth(toothNumber);
        return;
      }
      const existing = rawTeethData[toothNumber];
      const next = {
        ...rawTeethData,
        [toothNumber]: {
          toothNumber,
          status,
          comment: existing?.comment
        }
      };
      setTeethData(next);
    };

    const handleCommentChange = (toothNumber: number, comment: string) => {
      const existing = rawTeethData[toothNumber];
      if (existing) {
        const next = {
          ...rawTeethData,
          [toothNumber]: {
            ...existing,
            comment: comment.trim().length > 0 ? comment : undefined
          }
        };
        setTeethData(next);
      }
    };

    const handleRemoveTooth = (toothNumber: number) => {
      const next = { ...rawTeethData };
      delete next[toothNumber];
      setTeethData(next);
      setPopoverTooth(null);
    };

    const cardTitle = visitTitle.trim()
      ? visitTitle
      : t('treatmentPlanPage.visitNumber', { number: index + 1 });

    const durationDisplay = durationInMinutes
      ? formatDurationHumanReadable(
        durationInMinutes,
        i18n.language === 'ar' ? 'ar' : 'en'
      )
      : '';

    const teethFieldError = tp.form.formState.errors.visits?.[index]?.teethData;

    return (
      <div ref={ref} className="relative flex gap-4 pb-6">
        <div className="relative z-10 shrink-0">
          <div
            className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300',
              isExpanded
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                : 'bg-background-surface border-2 border-primary/30 text-primary'
            )}
          >
            {index + 1}
          </div>
        </div>
        <Card
          className={cn(
            'flex-1 overflow-hidden transition-all duration-300 gap-0 py-0 px-0',
            isExpanded
              ? 'ring-2 ring-primary/20 shadow-lg'
              : 'shadow-sm hover:shadow-md',
            isHighlighted &&
            'animate-highlight-pulse ring-2 ring-primary shadow-xl shadow-primary/20'
          )}
        >
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full flex flex-col gap-3 rounded-t-xl transition-colors text-start cursor-pointer px-4 md:px-5 py-4"
          >
            <div className="flex items-center justify-between gap-3 w-full">
              <h3
                className={cn(
                  'font-semibold text-text-primary truncate flex-1',
                  isExpanded ? 'text-base' : 'text-lg'
                )}
              >
                {cardTitle}
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  className="h-8 w-8 p-0 flex items-center justify-center rounded-md text-error hover:text-error hover:bg-error/10 transition-colors"
                  title={t('treatmentPlanPage.deleteVisit')}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    tp.removeVisit(index);
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <TrashIcon size={18} weight="regular" />
                </button>
                <motion.div
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <CaretDownIcon size={18} className="text-text-tertiary" />
                </motion.div>
              </div>
            </div>
            {!isExpanded && (
              <div className="flex flex-wrap items-center gap-2">
                {scheduledDateTime ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium">
                    <CalendarIcon size={14} weight="fill" />
                    <span>
                      {scheduledDateTime.toLocaleDateString(
                        i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                        { weekday: 'short', month: 'short', day: 'numeric' }
                      )}
                    </span>
                    <span className="text-primary/60">•</span>
                    <span>
                      {scheduledDateTime.toLocaleTimeString(
                        i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                        { hour: 'numeric', minute: '2-digit', hour12: true }
                      )}
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning/10 text-warning text-sm font-medium">
                    <CalendarIcon size={14} weight="regular" />
                    <span>{t('treatmentPlanPage.notScheduled')}</span>
                  </div>
                )}
                {durationDisplay && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background-surface border border-border-default text-text-secondary text-sm">
                    <span>{durationDisplay}</span>
                  </div>
                )}
                {price !== undefined && price > 0 && (
                  <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-success/10 text-success text-sm font-semibold">
                    <span>₪{price.toLocaleString()}</span>
                  </div>
                )}
                {selectedTeethWithStatus.length > 0 && (
                  <div className="flex items-center gap-2 ms-auto">
                    <span className="text-xs font-medium text-text-tertiary uppercase tracking-wide">
                      {t('treatmentPlanPage.teeth')}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {selectedTeethWithStatus.slice(0, 5).map((tooth) => (
                        <div
                          key={tooth.toothNumber}
                          className={cn(
                            'flex items-center justify-center w-8 h-8 rounded-lg transition-all',
                            tooth.status === 'warning' &&
                            'bg-warning/10 border border-warning/20',
                            tooth.status === 'danger' &&
                            'bg-error/10 border border-error/20'
                          )}
                          title={`${t('treatmentPlanPage.toothTitle', { number: tooth.toothNumber })}`}
                        >
                          <ToothSchema
                            tooth={tooth.toothNumber}
                            size={20}
                            status={tooth.status}
                          />
                        </div>
                      ))}
                      {selectedTeethWithStatus.length > 5 && (
                        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-background-muted border border-border-default text-xs font-semibold text-text-secondary">
                          +{selectedTeethWithStatus.length - 5}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </button>
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.div
                key="content"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{
                  height: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
                  opacity: { duration: 0.2, ease: 'easeInOut' }
                }}
                className="overflow-hidden"
              >
                <Separator />
                <CardContent className="p-4 md:p-5">
                  <div className="flex flex-col xl:flex-row gap-6">
                    <div className="space-y-4 flex-1 flex flex-col">
                      <FormField
                        name={`visits.${index}.name`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {t('treatmentPlanPage.visitTitle')}
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder={t(
                                  'treatmentPlanPage.visitTitlePlaceholder'
                                )}
                                className="h-10"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          name={`visits.${index}.scheduledDateTime`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {t('treatmentPlanPage.dateTime')}
                              </FormLabel>
                              <Button
                                ref={dateTimePickerTriggerRef}
                                type="button"
                                variant="outline"
                                className="w-full justify-start text-sm font-normal px-3 gap-2 h-10"
                                onClick={() => setIsDateTimePickerOpen(true)}
                              >
                                <CalendarIcon size={16} weight="regular" />
                                {field.value ? (
                                  <span className="truncate">
                                    {field.value.toLocaleDateString(
                                      i18n.language === 'ar'
                                        ? 'ar-SA'
                                        : 'en-US',
                                      { month: 'short', day: 'numeric' }
                                    )}
                                    {', '}
                                    {field.value.toLocaleTimeString(
                                      i18n.language === 'ar'
                                        ? 'ar-SA'
                                        : 'en-US',
                                      {
                                        hour: 'numeric',
                                        minute: '2-digit',
                                        hour12: true
                                      }
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-text-tertiary">
                                    {t('treatmentPlanPage.selectDateTime')}
                                  </span>
                                )}
                              </Button>
                              {field.value && durationDisplay && (
                                <button
                                  type="button"
                                  onClick={() => setIsDateTimePickerOpen(true)}
                                  className="text-xs font-medium text-primary cursor-pointer text-start"
                                >
                                  {durationDisplay}
                                </button>
                              )}
                              <DateTimePicker
                                open={isDateTimePickerOpen}
                                onOpenChange={setIsDateTimePickerOpen}
                                value={field.value}
                                onChange={handleDateTimeChange}
                                duration={durationInMinutes}
                                onDurationChange={handleDurationChange}
                                triggerRef={dateTimePickerTriggerRef}
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          name={`visits.${index}.price`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {t('treatmentPlanPage.price')}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min={0}
                                  placeholder="0"
                                  className="h-10"
                                  prefixIcon={
                                    <span className="text-text-tertiary text-base font-medium w-4 flex items-center justify-center shrink-0">
                                      ₪
                                    </span>
                                  }
                                  {...field}
                                  value={field.value ?? ''}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.onChange(
                                      value === ''
                                        ? undefined
                                        : parseFloat(value)
                                    );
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
                          name={`visits.${index}.dentistId`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {t('treatmentPlanPage.doctor')}
                              </FormLabel>
                              <FormControl>
                                <Select
                                  value={field.value || tp.defaultDentistId}
                                  onValueChange={field.onChange}
                                >
                                  <SelectTrigger className="h-10">
                                    <div className="flex items-center gap-2">
                                      <UserCircleIcon
                                        size={16}
                                        className="text-text-tertiary"
                                      />
                                      <SelectValue
                                        placeholder={t(
                                          'treatmentPlanPage.selectDoctor'
                                        )}
                                      />
                                    </div>
                                  </SelectTrigger>
                                  <SelectContent>
                                    {tp.dentists.map((dentist) => (
                                      <SelectItem
                                        key={dentist.id}
                                        value={dentist.id}
                                      >
                                        {dentist.user?.name ??
                                          t('common.unknownDoctor')}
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
                        name={`visits.${index}.description`}
                        render={({ field }) => (
                          <FormItem className="flex-1 flex flex-col">
                            <FormLabel>
                              {t('treatmentPlanPage.visitDescription')}
                            </FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder={t(
                                  'treatmentPlanPage.visitDescriptionPlaceholder'
                                )}
                                className="flex-1 min-h-12 xl:min-h-16 resize-none"
                                maxLength={1000}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <FormLabel>{t('treatmentPlanPage.teeth')}</FormLabel>
                        {teethFieldError && (
                          <span className="text-sm text-error">
                            {teethFieldError.message}
                          </span>
                        )}
                      </div>
                      {isMobile ? (
                        <>
                          <div
                            className={cn(
                              'rounded-xl bg-background-surface border p-4 flex items-center justify-center min-h-[200px]',
                              teethFieldError
                                ? 'border-error bg-error/5'
                                : 'border-border-default'
                            )}
                          >
                            <TeethSchema
                              teethData={teethData}
                              selectedTooth={popoverTooth}
                              onToothSelect={handleToothSelect}
                              orientation="horizontal"
                            />
                          </div>
                          <Sheet
                            open={popoverTooth !== null}
                            onOpenChange={(open) => {
                              if (!open) setPopoverTooth(null);
                            }}
                          >
                            <SheetContent
                              side="bottom"
                              className="p-0 rounded-t-2xl"
                              showCloseButton={false}
                            >
                              <SheetHeader className="px-4 py-3 border-b border-border-default">
                                <SheetTitle className="text-base">
                                  {popoverTooth !== null &&
                                    t('treatmentPlanPage.toothTitle', {
                                      number: popoverTooth
                                    })}
                                </SheetTitle>
                              </SheetHeader>
                              {popoverTooth !== null && (
                                <ToothPopover
                                  toothNumber={popoverTooth}
                                  status={
                                    teethData[popoverTooth]?.status ?? 'healthy'
                                  }
                                  comment={teethData[popoverTooth]?.comment ?? ''}
                                  onStatusChange={(status) =>
                                    handleStatusChange(popoverTooth, status)
                                  }
                                  onCommentChange={(comment) =>
                                    handleCommentChange(popoverTooth, comment)
                                  }
                                />
                              )}
                            </SheetContent>
                          </Sheet>
                        </>
                      ) : (
                        <Popover
                          open={popoverTooth !== null}
                          onOpenChange={(open) => {
                            if (!open) setPopoverTooth(null);
                          }}
                        >
                          <div
                            className={cn(
                              'rounded-xl bg-background-surface border p-4 flex items-center justify-center min-h-[200px] xl:min-h-[280px]',
                              teethFieldError
                                ? 'border-error bg-error/5'
                                : 'border-border-default'
                            )}
                          >
                            <TeethSchema
                              teethData={teethData}
                              selectedTooth={popoverTooth}
                              onToothSelect={handleToothSelect}
                              orientation={isBelowXl ? 'horizontal' : 'vertical'}
                              renderToothWrapper={(toothNumber, toothElement) =>
                                toothNumber === popoverTooth ? (
                                  <PopoverAnchor key={toothNumber} asChild>
                                    {toothElement}
                                  </PopoverAnchor>
                                ) : (
                                  toothElement
                                )
                              }
                            />
                          </div>
                          <PopoverContent
                            side="top"
                            align="center"
                            className="w-[340px] p-0 overflow-hidden"
                            onOpenAutoFocus={(e) => e.preventDefault()}
                          >
                            {popoverTooth !== null && (
                              <ToothPopover
                                toothNumber={popoverTooth}
                                status={
                                  teethData[popoverTooth]?.status ?? 'healthy'
                                }
                                comment={teethData[popoverTooth]?.comment ?? ''}
                                onStatusChange={(status) =>
                                  handleStatusChange(popoverTooth, status)
                                }
                                onCommentChange={(comment) =>
                                  handleCommentChange(popoverTooth, comment)
                                }
                              />
                            )}
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>
                  </div>
                </CardContent>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>
    );
  }
);
