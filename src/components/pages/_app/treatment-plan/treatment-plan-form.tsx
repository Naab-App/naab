import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarCheckIcon,
  CalendarIcon,
  CaretDownIcon,
  CheckCircleIcon,
  NoteIcon,
  PlusIcon,
  SealWarningIcon,
  TrashIcon,
  UserCircleIcon,
  WarningCircleIcon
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
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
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
import { Textarea } from '@/components/ui/textarea';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';
import { cn, formatDurationHumanReadable } from '@/utils/common';

interface TreatmentPlanFormProps {
  treatmentPlan: UseTreatmentPlanHook;
}

type SectionId = 'details' | 'visits';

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

export function TreatmentPlanForm(props: TreatmentPlanFormProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;

  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<SectionId, HTMLDivElement | null>>({
    details: null,
    visits: null
  });
  const visitCardRefs = useRef<Map<number, HTMLDivElement | null>>(new Map());

  const scrollToSection = useCallback((sectionId: SectionId) => {
    const section = sectionRefs.current[sectionId];
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Auto-scroll to the new visit card when a visit is added
  useEffect(() => {
    if (tp.shouldScrollToNewVisit && tp.highlightedVisitIndex !== null) {
      const timeoutId = setTimeout(() => {
        const visitCard = visitCardRefs.current.get(tp.highlightedVisitIndex!);
        if (visitCard) {
          visitCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          window.scrollTo({
            top: document.body.scrollHeight,
            behavior: 'smooth'
          });
        }
        tp.setShouldScrollToNewVisit(false);
        setTimeout(() => {
          tp.setHighlightedVisitIndex(null);
        }, 2000);
      }, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [
    tp.shouldScrollToNewVisit,
    tp.highlightedVisitIndex,
    tp.setShouldScrollToNewVisit,
    tp.setHighlightedVisitIndex
  ]);

  // Auto-scroll to visit when navigating from appointment
  useEffect(() => {
    if (tp.scrollToVisitIndex !== null) {
      const timeoutId = setTimeout(() => {
        scrollToSection('visits');
        tp.setScrollToVisitIndex(null);
      }, 150);
      return () => clearTimeout(timeoutId);
    }
  }, [tp.scrollToVisitIndex, tp.setScrollToVisitIndex, scrollToSection]);

  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const actionLabel = tp.isEditMode
    ? t('common.save')
    : t('treatmentPlanPage.create');

  // RTL-aware back icon
  const BackIcon = i18n.dir() === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  return (
    <div className="flex flex-col h-full bg-background-base">
      {/* Header */}
      <header className="flex items-center gap-2 px-6 py-3 border-b bg-background-base/95 backdrop-blur-sm sticky top-0 z-20">
        <Button
          type="button"
          variant="ghost"
          size="equal"
          onClick={tp.goBack}
          className="shrink-0"
        >
          <BackIcon size={20} weight="regular" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-text-primary truncate">
            {pageTitle}
          </h1>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={tp.isSubmitting}
          disabled={!tp.hasChanges}
          className="shrink-0 min-w-[140px]"
        >
          {actionLabel}
        </Button>
      </header>
      {/* Content */}
      <div ref={containerRef} className="flex-1">
        <div className="max-w-5xl mx-auto p-6 space-y-8">
          {/* Section: Plan Details */}
          <section
            ref={(el: HTMLDivElement | null) => {
              sectionRefs.current.details = el;
            }}
          >
            <SectionHeader
              icon={NoteIcon}
              title={t('treatmentPlanPage.sections.details')}
              subtitle={t('treatmentPlanPage.sections.detailsSubtitle')}
            />
            <Card className="mt-4 overflow-hidden">
              <CardContent className="pt-6 space-y-5">
                <FormField
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        {t('treatmentPlanPage.planName')}
                      </FormLabel>
                      <FormControl>
                        <Input
                          autoFocus
                          placeholder={t(
                            'treatmentPlanPage.planNamePlaceholder'
                          )}
                          className="h-11"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="description"
                  render={({ field }) => {
                    const charCount = (field.value ?? '').length;
                    return (
                      <FormItem>
                        <div className="flex items-center justify-between">
                          <FormLabel className="text-sm font-medium">
                            {t('treatmentPlanPage.description')}
                          </FormLabel>
                          <span className="text-xs text-text-tertiary">
                            {charCount}/200
                          </span>
                        </div>
                        <FormControl>
                          <Textarea
                            placeholder={t(
                              'treatmentPlanPage.descriptionPlaceholder'
                            )}
                            className="min-h-24 resize-none"
                            maxLength={200}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
                <FormField
                  name="branchId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        {t('treatmentPlanPage.branch')}
                      </FormLabel>
                      <Select
                        value={field.value ?? ''}
                        onValueChange={field.onChange}
                        disabled={tp.isSubmitting}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11">
                            <SelectValue
                              placeholder={t(
                                'treatmentPlanPage.branchPlaceholder'
                              )}
                            />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {tp.branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.id}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          </section>

          {/* Section: Visits Timeline */}
          <section
            ref={(el: HTMLDivElement | null) => {
              sectionRefs.current.visits = el;
            }}
            className="pb-8"
          >
            <div className="flex items-center justify-between">
              <SectionHeader
                icon={CalendarCheckIcon}
                title={t('treatmentPlanPage.sections.visits')}
                subtitle={t('treatmentPlanPage.sections.visitsSubtitle')}
              />
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={tp.addVisit}
                className="gap-2"
              >
                <PlusIcon size={18} weight="bold" />
                {t('treatmentPlanPage.addVisit')}
              </Button>
            </div>

            {/* Timeline or Empty State */}
            {tp.visits.length === 0 ? (
              <Empty className="mt-6 border border-dashed min-h-[280px]">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarCheckIcon size={20} weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {t('treatmentPlanPage.emptyVisits.title')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {t('treatmentPlanPage.emptyVisits.description')}
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={tp.addVisit}
                    className="gap-2"
                  >
                    <PlusIcon size={18} weight="bold" />
                    {t('treatmentPlanPage.addVisit')}
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <div className="mt-6 relative">
                {/* Timeline line */}
                <div className="absolute start-5 top-0 bottom-0 w-0.5 bg-linear-to-b from-primary via-primary/50 to-transparent" />
                {tp.visits.map((visit, index) => (
                  <VisitTimelineCard
                    key={visit.id}
                    index={index}
                    treatmentPlan={tp}
                    isLast={index === tp.visits.length - 1}
                    isHighlighted={tp.highlightedVisitIndex === index}
                    ref={(el) => {
                      visitCardRefs.current.set(index, el);
                    }}
                  />
                ))}
                {/* Add visit button at end of timeline */}
                <div className="relative flex items-center gap-4 pt-4">
                  <button
                    type="button"
                    onClick={tp.addVisit}
                    className="relative z-10 w-10 h-10 rounded-full bg-background-surface border-2 border-dashed border-border-default text-text-tertiary hover:border-primary hover:text-primary hover:bg-primary/5 transition-all duration-300 flex items-center justify-center cursor-pointer"
                  >
                    <PlusIcon size={18} weight="bold" />
                  </button>
                  <span className="text-sm text-text-secondary">
                    {t('treatmentPlanPage.addAnotherVisit')}
                  </span>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// Section Header Component
function SectionHeader(props: {
  icon: typeof NoteIcon;
  title: string;
  subtitle?: string;
}) {
  const Icon = props.icon;
  return (
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
        <Icon size={20} weight="duotone" className="text-primary" />
      </div>
      <div>
        <h2 className="text-base font-semibold text-text-primary">
          {props.title}
        </h2>
        {props.subtitle && (
          <p className="text-sm text-text-secondary mt-0.5">{props.subtitle}</p>
        )}
      </div>
    </div>
  );
}

// Visit Timeline Card
interface VisitTimelineCardProps {
  index: number;
  treatmentPlan: UseTreatmentPlanHook;
  isLast: boolean;
  isHighlighted?: boolean;
}

const VisitTimelineCard = forwardRef<HTMLDivElement, VisitTimelineCardProps>(
  function VisitTimelineCard(props, ref) {
    const { t, i18n } = useTranslation();
    const tp = props.treatmentPlan;
    const index = props.index;
    const isHighlighted = props.isHighlighted ?? false;
    const [isExpanded, setIsExpanded] = useState(
      tp.expandedVisitIndex === index || index === 0
    );

    // Update expanded state when a new visit is added and becomes the expanded one
    useEffect(() => {
      if (tp.expandedVisitIndex === index) {
        setIsExpanded(true);
      }
    }, [tp.expandedVisitIndex, index]);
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
      // @ts-expect-error - scheduledDateTime can be undefined for unscheduled visits
      tp.form.setValue(`visits.${index}.scheduledDateTime`, date ?? undefined, {
        shouldDirty: true,
        shouldValidate: true
      });
    };

    const handleDurationChange = (minutes: number) => {
      const key = MINUTES_TO_DURATION[minutes];
      if (key) {
        // @ts-expect-error - key is a valid duration string
        tp.form.setValue(`visits.${index}.duration`, key, {
          shouldDirty: true,
          shouldValidate: true
        });
      }
    };

    // Teeth management functions
    const setTeethData = (next: typeof rawTeethData) => {
      // @ts-expect-error - Form schema expects strict TeethData but we handle defaults in normalization
      tp.form.setValue(`visits.${index}.teethData`, next, {
        shouldDirty: true,
        shouldValidate: true
      });
    };

    const handleToothSelect = (toothNumber: number) => {
      // Always open popover when clicking a tooth
      setPopoverTooth(toothNumber);
    };

    const handleStatusChange = (toothNumber: number, status: ToothStatus) => {
      if (status === 'healthy') {
        // Remove the tooth when set to healthy (default state)
        handleRemoveTooth(toothNumber);
        return;
      }

      // Add or update the tooth with the new status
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

    return (
      <div ref={ref} className="relative flex gap-4 pb-6">
        {/* Timeline dot */}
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

        {/* Card */}
        <Card
          className={cn(
            'flex-1 overflow-hidden transition-all duration-300',
            isExpanded
              ? 'ring-2 ring-primary/20 shadow-lg gap-0 py-3 md:py-4 px-3 md:px-5'
              : 'gap-0 py-0 px-0 border-0 shadow-none bg-transparent',
            isHighlighted &&
              'animate-highlight-pulse ring-2 ring-primary shadow-xl shadow-primary/20'
          )}
        >
          {/* Header */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className={cn(
              'w-full flex flex-col gap-3 px-5 hover:bg-background-surface/50 transition-colors text-start cursor-pointer',
              isExpanded ? 'py-3' : 'py-4'
            )}
          >
            {/* Top row: Title + Actions */}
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

            {/* Bottom row: Metadata badges + Teeth (only when collapsed) */}
            {!isExpanded && (
              <div className="flex flex-wrap items-center gap-2">
                {/* Date & Time badge */}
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

                {/* Duration badge */}
                {durationDisplay && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background-surface border border-border-default text-text-secondary text-sm">
                    <span>{durationDisplay}</span>
                  </div>
                )}

                {/* Price badge */}
                {price !== undefined && price > 0 && (
                  <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-success/10 text-success text-sm font-semibold">
                    <span>₪{price.toLocaleString()}</span>
                  </div>
                )}

                {/* Teeth section - separate visual group */}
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

          {/* Expandable content with animation */}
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
                <CardContent className="pt-4">
                  {/* Two column layout: Form fields + Teeth Schema */}
                  <div className="flex gap-6">
                    {/* Left column: Form fields */}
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
                      {/* Description moved to last and fills remaining space */}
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
                                className="flex-1 min-h-16 resize-none"
                                maxLength={200}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    {/* Right column: Inline Teeth Schema with per-tooth Popover */}
                    <div className="space-y-3">
                      <FormLabel>{t('treatmentPlanPage.teeth')}</FormLabel>
                      <Popover
                        open={popoverTooth !== null}
                        onOpenChange={(open) => {
                          if (!open) setPopoverTooth(null);
                        }}
                      >
                        <div className="rounded-xl bg-background-surface border border-border-default p-4 flex items-center justify-center min-h-[280px]">
                          <TeethSchema
                            teethData={teethData}
                            selectedTooth={popoverTooth}
                            onToothSelect={handleToothSelect}
                            orientation="vertical"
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
                              onClose={() => setPopoverTooth(null)}
                            />
                          )}
                        </PopoverContent>
                      </Popover>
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

// Tooth Popover Content Component
interface ToothPopoverProps {
  toothNumber: number;
  status: ToothStatus;
  comment: string;
  onStatusChange: (status: ToothStatus) => void;
  onCommentChange: (comment: string) => void;
  onClose: () => void;
}

function ToothPopover(props: ToothPopoverProps) {
  const { t } = useTranslation();

  const statusConfig = [
    {
      value: 'healthy' as ToothStatus,
      icon: CheckCircleIcon,
      activeClass:
        'bg-emerald-500 text-white border-emerald-500 shadow-lg shadow-emerald-500/25',
      hoverClass: 'hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600',
      ringClass: 'ring-emerald-500/20'
    },
    {
      value: 'warning' as ToothStatus,
      icon: WarningCircleIcon,
      activeClass:
        'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/25',
      hoverClass: 'hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600',
      ringClass: 'ring-amber-500/20'
    },
    {
      value: 'danger' as ToothStatus,
      icon: SealWarningIcon,
      activeClass:
        'bg-rose-500 text-white border-rose-500 shadow-lg shadow-rose-500/25',
      hoverClass: 'hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600',
      ringClass: 'ring-rose-500/20'
    }
  ];

  return (
    <div className="p-4">
      {/* Header with tooth info and status icons */}
      <div className="flex items-center justify-between mb-4">
        {/* Tooth visual */}
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg tabular-nums transition-all duration-200',
              props.status === 'healthy' &&
                'bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
              props.status === 'warning' &&
                'bg-gradient-to-br from-amber-50 to-amber-100 text-amber-700 ring-1 ring-amber-200',
              props.status === 'danger' &&
                'bg-gradient-to-br from-rose-50 to-rose-100 text-rose-700 ring-1 ring-rose-200'
            )}
          >
            <ToothSchema
              tooth={props.toothNumber}
              size={28}
              status={props.status}
            />
          </div>
          <div>
            <span className="text-sm font-semibold text-text-primary">
              {t('treatmentPlanPage.toothTitle', {
                number: props.toothNumber
              })}
            </span>
            <p className="text-xs text-text-tertiary mt-0.5">
              {t(`treatmentPlanPage.teethStatus.${props.status}`)}
            </p>
          </div>
        </div>

        {/* Status icon buttons */}
        <div className="flex items-center gap-1.5">
          {statusConfig.map((config) => {
            const Icon = config.icon;
            const isActive = props.status === config.value;

            return (
              <button
                key={config.value}
                type="button"
                onClick={() => props.onStatusChange(config.value)}
                className={cn(
                  'w-9 h-9 rounded-lg border-2 flex items-center justify-center transition-all duration-200',
                  isActive
                    ? cn(config.activeClass, 'ring-2', config.ringClass)
                    : cn(
                        'border-border-default bg-background-surface text-text-tertiary',
                        config.hoverClass
                      )
                )}
                title={t(`treatmentPlanPage.teethStatus.${config.value}`)}
              >
                <Icon size={18} weight={isActive ? 'fill' : 'regular'} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes textarea - always visible */}
      <div className="relative">
        <Textarea
          value={props.comment}
          onChange={(e) => props.onCommentChange(e.target.value)}
          placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
          className={cn(
            'min-h-[80px] resize-none text-sm transition-all duration-200',
            'focus:ring-2 focus:ring-offset-0',
            props.status === 'healthy' && 'focus:ring-emerald-500/20 focus:border-emerald-300',
            props.status === 'warning' && 'focus:ring-amber-500/20 focus:border-amber-300',
            props.status === 'danger' && 'focus:ring-rose-500/20 focus:border-rose-300'
          )}
        />
        {props.comment.length > 0 && (
          <span className="absolute bottom-2 end-2 text-[10px] text-text-quaternary">
            {props.comment.length}/200
          </span>
        )}
      </div>
    </div>
  );
}
