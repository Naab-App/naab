import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarCheckIcon,
  CalendarIcon,
  CaretDownIcon,
  NoteIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { Tabs } from '@/components/common/custom-tabs';
import { DateTimePicker } from '@/components/common/date-time-picker';
import {
  TeethSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
  '2h': 120
};

const MINUTES_TO_DURATION: Record<number, string> = {
  15: '15m',
  30: '30m',
  45: '45m',
  60: '1h',
  120: '2h'
};

const SECTION_TABS = [
  { label: 'treatmentPlanPage.sections.details', value: 'details' },
  { label: 'treatmentPlanPage.sections.visits', value: 'visits' }
];

export function TreatmentPlanForm(props: TreatmentPlanFormProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;

  // Scrollspy state
  const [activeSection, setActiveSection] = useState<SectionId>('details');
  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<SectionId, HTMLDivElement | null>>({
    details: null,
    visits: null
  });

  // Handle scroll to update active section
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollTop = container.scrollTop;
      const offset = 150;

      // Check visits first, then details (reverse order)
      const visitsEl = sectionRefs.current.visits;
      const detailsEl = sectionRefs.current.details;

      if (visitsEl && visitsEl.offsetTop - offset <= scrollTop) {
        setActiveSection('visits');
      } else if (detailsEl) {
        setActiveSection('details');
      }
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Scroll to section
  const scrollToSection = useCallback((sectionId: SectionId) => {
    const el = sectionRefs.current[sectionId];
    const container = containerRef.current;
    if (el && container) {
      const offset = 120;
      container.scrollTo({
        top: el.offsetTop - offset,
        behavior: 'smooth'
      });
    }
  }, []);

  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const actionLabel = tp.isEditMode
    ? t('common.save')
    : t('treatmentPlanPage.create');

  // RTL-aware back icon
  const BackIcon = i18n.dir() === 'rtl' ? ArrowRightIcon : ArrowLeftIcon;

  // Tabs with translated labels
  const tabs = SECTION_TABS.map((tab) => ({
    label: t(tab.label as 'treatmentPlanPage.sections.details' | 'treatmentPlanPage.sections.visits'),
    value: tab.value
  }));

  return (
    <div className="flex flex-col h-full bg-background-base">
      {/* Header */}
      <header className="flex items-center gap-4 px-6 py-4 border-b bg-background-base/95 backdrop-blur-sm sticky top-0 z-20">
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
          disabled={tp.isSubmitting}
          className="shrink-0 min-w-[140px]"
        >
          {tp.isSubmitting ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            >
              <SparkleIcon size={18} weight="fill" />
            </motion.div>
          ) : (
            actionLabel
          )}
        </Button>
      </header>

      {/* Scrollspy Tabs */}
      <div className="px-6 bg-background-surface/50 sticky top-[73px] z-10 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto">
          <Tabs
            tabs={tabs}
            activeTab={activeSection}
            onTabChange={(value) => scrollToSection(value as SectionId)}
          />
        </div>
      </div>

      {/* Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto scroll-smooth"
      >
        <div className="max-w-5xl mx-auto p-6 space-y-8">
          {/* Section: Plan Details */}
          <section
            ref={(el: HTMLDivElement | null) => { sectionRefs.current.details = el; }}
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
                          placeholder={t('treatmentPlanPage.planNamePlaceholder')}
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
                            placeholder={t('treatmentPlanPage.descriptionPlaceholder')}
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
                              placeholder={t('treatmentPlanPage.branchPlaceholder')}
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
                {/* Invoice option - moved from summary */}
                {tp.showCreateInvoice && (
                  <FormField
                    name="createInvoice"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-3 pt-2">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormLabel className="text-sm cursor-pointer">
                          {t('treatmentPlanPage.createInvoice')}
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                )}
              </CardContent>
            </Card>
          </section>

          {/* Section: Visits Timeline */}
          <section
            ref={(el: HTMLDivElement | null) => { sectionRefs.current.visits = el; }}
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

            {/* Timeline */}
            <div className="mt-6 relative">
              {/* Timeline line */}
              <div className="absolute start-5 top-0 bottom-0 w-0.5 bg-linear-to-b from-primary via-primary/50 to-transparent" />

              {tp.visits.map((visit, index) => (
                <VisitTimelineCard
                  key={visit.id}
                  index={index}
                  treatmentPlan={tp}
                  isLast={index === tp.visits.length - 1}
                />
              ))}

              {/* Add visit button at end of timeline */}
              <div className="relative flex items-center gap-4 pt-4">
                <button
                  type="button"
                  onClick={tp.addVisit}
                  className="relative z-10 w-10 h-10 rounded-full bg-background-surface border-2 border-dashed border-border-default text-text-tertiary hover:border-primary hover:text-primary hover:bg-primary/5 transition-all duration-300 flex items-center justify-center"
                >
                  <PlusIcon size={18} weight="bold" />
                </button>
                <span className="text-sm text-text-secondary">
                  {t('treatmentPlanPage.addAnotherVisit')}
                </span>
              </div>
            </div>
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
          <p className="text-sm text-text-secondary mt-0.5">
            {props.subtitle}
          </p>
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
}

function VisitTimelineCard(props: VisitTimelineCardProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const index = props.index;
  const [isExpanded, setIsExpanded] = useState(index === 0);
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const [popoverTooth, setPopoverTooth] = useState<number | null>(null);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const duration = tp.form.watch(`visits.${index}.duration`);
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const price = tp.form.watch(`visits.${index}.price`);
  const teethData = (tp.form.watch(`visits.${index}.teethData`) ?? {}) as Record<
    string,
    { toothNumber: number; status?: ToothStatus; comment?: string }
  >;

  const selectedTeethWithStatus = useMemo(() => {
    return Object.values(teethData)
      .map((tooth) => ({
        toothNumber: tooth.toothNumber,
        status: tooth.status ?? 'warning'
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
  const setTeethData = (next: typeof teethData) => {
    tp.form.setValue(`visits.${index}.teethData`, next, {
      shouldDirty: true,
      shouldValidate: true
    });
  };

  const handleToothSelect = (toothNumber: number) => {
    const isAlreadySelected = teethData[toothNumber] !== undefined;
    if (isAlreadySelected) {
      setPopoverTooth(toothNumber);
    } else {
      const next = {
        ...teethData,
        [toothNumber]: { toothNumber, status: 'warning' as ToothStatus }
      };
      setTeethData(next);
      setPopoverTooth(toothNumber);
    }
  };

  const handleStatusChange = (toothNumber: number, status: ToothStatus) => {
    const existing = teethData[toothNumber];
    if (existing) {
      const next = {
        ...teethData,
        [toothNumber]: { ...existing, status }
      };
      setTeethData(next);
    }
  };

  const handleCommentChange = (toothNumber: number, comment: string) => {
    const existing = teethData[toothNumber];
    if (existing) {
      const next = {
        ...teethData,
        [toothNumber]: {
          ...existing,
          comment: comment.trim().length > 0 ? comment : undefined
        }
      };
      setTeethData(next);
    }
  };

  const handleRemoveTooth = (toothNumber: number) => {
    const next = { ...teethData };
    delete next[toothNumber];
    setTeethData(next);
    setPopoverTooth(null);
  };

  const cardTitle = visitTitle.trim()
    ? visitTitle
    : t('treatmentPlanPage.visitNumber', { number: index + 1 });

  const durationDisplay = durationInMinutes
    ? formatDurationHumanReadable(durationInMinutes, i18n.language === 'ar' ? 'ar' : 'en')
    : '';

  return (
    <div className="relative flex gap-4 pb-6">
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
          isExpanded && 'ring-2 ring-primary/20 shadow-lg'
        )}
      >
        {/* Header */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-background-surface/50 transition-colors text-start"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-medium text-text-primary truncate">
                  {cardTitle}
                </p>
                {/* Selected teeth badges */}
                {!isExpanded && selectedTeethWithStatus.length > 0 && (
                  <div className="flex items-center gap-1">
                    {selectedTeethWithStatus.slice(0, 5).map((tooth) => (
                      <div
                        key={tooth.toothNumber}
                        className={cn(
                          'flex items-center justify-center w-6 h-6 rounded text-xs font-medium',
                          tooth.status === 'warning' && 'bg-warning/10 text-warning border border-warning/30',
                          tooth.status === 'danger' && 'bg-error/10 text-error border border-error/30'
                        )}
                      >
                        {tooth.toothNumber}
                      </div>
                    ))}
                    {selectedTeethWithStatus.length > 5 && (
                      <span className="text-xs text-text-secondary">
                        +{selectedTeethWithStatus.length - 5}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-text-secondary">
                {scheduledDateTime && (
                  <span className="flex items-center gap-1">
                    <CalendarIcon size={12} />
                    {scheduledDateTime.toLocaleDateString(
                      i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                      { month: 'short', day: 'numeric' }
                    )}
                  </span>
                )}
                {price !== undefined && price > 0 && (
                  <span className="font-medium text-primary">
                    ₪{price.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-error hover:text-error hover:bg-error/10"
              onClick={(e) => {
                e.stopPropagation();
                tp.removeVisit(index);
              }}
            >
              <TrashIcon size={18} weight="regular" />
            </Button>
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <CaretDownIcon size={16} className="text-text-tertiary" />
            </motion.div>
          </div>
        </button>

        {/* Expandable content with CSS grid transition */}
        <div
          className={cn(
            'grid transition-all duration-200 ease-out',
            isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          )}
        >
          <div className="overflow-hidden">
            <Separator />
            <CardContent className="pt-4">
              {/* Two column layout: Form fields + Teeth Schema */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left column: Form fields */}
                <div className="space-y-4">
                  <FormField
                    name={`visits.${index}.name`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('treatmentPlanPage.visitTitle')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('treatmentPlanPage.visitTitlePlaceholder')}
                            className="h-10"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    name={`visits.${index}.description`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('treatmentPlanPage.visitDescription')}</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t('treatmentPlanPage.visitDescriptionPlaceholder')}
                            className="min-h-16 resize-none"
                            maxLength={200}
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
                          <FormLabel>{t('treatmentPlanPage.dateTime')}</FormLabel>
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
                                  i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                                  { month: 'short', day: 'numeric' }
                                )}
                                {', '}
                                {field.value.toLocaleTimeString(
                                  i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                                  { hour: 'numeric', minute: '2-digit', hour12: true }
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
                              className="text-xs font-medium text-primary cursor-pointer"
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
                          <FormLabel>{t('treatmentPlanPage.price')}</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              placeholder="0"
                              className="h-10"
                              prefixIcon={
                                <span className="text-text-tertiary text-base font-medium">
                                  ₪
                                </span>
                              }
                              {...field}
                              value={field.value ?? ''}
                              onChange={(e) => {
                                const value = e.target.value;
                                field.onChange(value === '' ? undefined : parseFloat(value));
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
                          <FormLabel>{t('treatmentPlanPage.doctor')}</FormLabel>
                          <FormControl>
                            <Select
                              value={field.value || tp.defaultDentistId}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="h-10">
                                <div className="flex items-center gap-2">
                                  <UserCircleIcon size={16} className="text-text-tertiary" />
                                  <SelectValue placeholder={t('treatmentPlanPage.selectDoctor')} />
                                </div>
                              </SelectTrigger>
                              <SelectContent>
                                {tp.dentists.map((dentist) => (
                                  <SelectItem key={dentist.id} value={dentist.id}>
                                    {dentist.user?.name ?? t('common.unknownDoctor')}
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
                </div>

                {/* Right column: Inline Teeth Schema with Popover */}
                <div className="space-y-3">
                  <FormLabel>{t('treatmentPlanPage.teeth')}</FormLabel>
                  <Popover
                    open={popoverTooth !== null}
                    onOpenChange={(open) => {
                      if (!open) setPopoverTooth(null);
                    }}
                  >
                    <PopoverAnchor asChild>
                      <div className="rounded-xl bg-background-surface border border-border-default p-4 flex items-center justify-center min-h-[280px]">
                        <TeethSchema
                          teethData={teethData}
                          selectedTooth={popoverTooth}
                          onToothSelect={handleToothSelect}
                          orientation="vertical"
                        />
                      </div>
                    </PopoverAnchor>
                    <PopoverContent
                      side="top"
                      align="center"
                      className="w-72 p-0"
                      onOpenAutoFocus={(e) => e.preventDefault()}
                    >
                      {popoverTooth !== null && teethData[popoverTooth] && (
                        <ToothPopover
                          toothNumber={popoverTooth}
                          status={teethData[popoverTooth].status ?? 'warning'}
                          comment={teethData[popoverTooth].comment ?? ''}
                          onStatusChange={(status) => handleStatusChange(popoverTooth, status)}
                          onCommentChange={(comment) => handleCommentChange(popoverTooth, comment)}
                          onRemove={() => handleRemoveTooth(popoverTooth)}
                        />
                      )}
                    </PopoverContent>
                  </Popover>
                  {/* Selected teeth summary */}
                  {selectedTeethWithStatus.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedTeethWithStatus.map((tooth) => (
                        <button
                          key={tooth.toothNumber}
                          type="button"
                          onClick={() => setPopoverTooth(tooth.toothNumber)}
                          className={cn(
                            'flex items-center justify-center w-8 h-8 rounded-lg text-xs font-semibold transition-all hover:scale-105',
                            tooth.status === 'warning' && 'bg-warning/15 text-warning border border-warning/40',
                            tooth.status === 'danger' && 'bg-error/15 text-error border border-error/40'
                          )}
                        >
                          {tooth.toothNumber}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </div>
        </div>
      </Card>
    </div>
  );
}

// Tooth Popover Content Component
interface ToothPopoverProps {
  toothNumber: number;
  status: ToothStatus;
  comment: string;
  onStatusChange: (status: ToothStatus) => void;
  onCommentChange: (comment: string) => void;
  onRemove: () => void;
}

function ToothPopover(props: ToothPopoverProps) {
  const { t } = useTranslation();

  return (
    <div className="p-4 space-y-4">
      {/* Header with tooth number and remove button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <span className="text-base font-bold text-primary tabular-nums">
              {props.toothNumber}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">
              {t('treatmentPlanPage.toothTitle', { number: props.toothNumber })}
            </p>
            <p className="text-xs text-text-secondary">
              {t('treatmentPlanPage.selectToothStatus')}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-error hover:text-error hover:bg-error/10"
          onClick={props.onRemove}
        >
          <TrashIcon size={16} weight="regular" />
        </Button>
      </div>

      {/* Status selection */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => props.onStatusChange('warning')}
          className={cn(
            'flex-1 h-10 rounded-lg text-sm font-medium cursor-pointer transition-all',
            props.status === 'warning'
              ? 'bg-warning text-warning-foreground ring-2 ring-warning ring-offset-2'
              : 'bg-warning/10 text-warning hover:bg-warning/20 border border-warning/30'
          )}
        >
          {t('treatmentPlanPage.teethStatus.warning')}
        </button>
        <button
          type="button"
          onClick={() => props.onStatusChange('danger')}
          className={cn(
            'flex-1 h-10 rounded-lg text-sm font-medium cursor-pointer transition-all',
            props.status === 'danger'
              ? 'bg-error text-error-foreground ring-2 ring-error ring-offset-2'
              : 'bg-error/10 text-error hover:bg-error/20 border border-error/30'
          )}
        >
          {t('treatmentPlanPage.teethStatus.danger')}
        </button>
      </div>

      {/* Comment input */}
      <div>
        <Textarea
          value={props.comment}
          onChange={(e) => props.onCommentChange(e.target.value)}
          placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
          maxLength={200}
          className="min-h-20 resize-none text-sm"
        />
        <p className="text-xs text-text-tertiary mt-1 text-end">
          {props.comment.length}/200
        </p>
      </div>
    </div>
  );
}

