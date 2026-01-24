import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  ArrowLeftIcon,
  CalendarCheckIcon,
  CalendarIcon,
  CaretDownIcon,
  ClockIcon,
  CurrencyCircleDollarIcon,
  ListChecksIcon,
  NoteIcon,
  PlusIcon,
  SparkleIcon,
  ToothIcon,
  TrashIcon,
  UserCircleIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';
import { cn, formatDurationHumanReadable } from '@/utils/common';

interface TreatmentPlanFormProps {
  treatmentPlan: UseTreatmentPlanHook;
}

type SectionId = 'details' | 'visits' | 'summary';

const SECTIONS: { id: SectionId; labelKey: string; icon: typeof NoteIcon }[] = [
  { id: 'details', labelKey: 'treatmentPlanPage.sections.details', icon: NoteIcon },
  { id: 'visits', labelKey: 'treatmentPlanPage.sections.visits', icon: CalendarCheckIcon },
  { id: 'summary', labelKey: 'treatmentPlanPage.sections.summary', icon: ListChecksIcon }
];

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

export function TreatmentPlanForm(props: TreatmentPlanFormProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName = `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();

  // Scrollspy state
  const [activeSection, setActiveSection] = useState<SectionId>('details');
  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<SectionId, HTMLDivElement | null>>({
    details: null,
    visits: null,
    summary: null
  });

  // Handle scroll to update active section
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollTop = container.scrollTop;
      const offset = 150; // Account for header and tabs

      for (const section of [...SECTIONS].reverse()) {
        const el = sectionRefs.current[section.id];
        if (el && el.offsetTop - offset <= scrollTop) {
          setActiveSection(section.id);
          break;
        }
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

  return (
    <div className="flex flex-col h-full bg-background-base">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center gap-4 px-6 py-4 border-b bg-background-base/95 backdrop-blur-sm sticky top-0 z-20"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={tp.goBack}
          className="shrink-0 hover:bg-background-surface p-2"
        >
          <ArrowLeftIcon size={20} weight="regular" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-text-primary truncate">
            {pageTitle}
          </h1>
          <p className="text-sm text-text-secondary truncate">
            {patientName}
          </p>
        </div>
        <Button
          type="submit"
          disabled={tp.isSubmitting}
          className="shrink-0 min-w-[120px]"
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
      </motion.header>

      {/* Scrollspy Tabs */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="px-6 py-3 border-b bg-background-surface/50 sticky top-[73px] z-10 backdrop-blur-sm"
      >
        <div className="flex items-center gap-2 max-w-3xl mx-auto">
          {SECTIONS.map((section, index) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <motion.button
                key={section.id}
                type="button"
                onClick={() => scrollToSection(section.id)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-300',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                    : 'bg-background-base text-text-secondary hover:text-text-primary hover:bg-background-base/80'
                )}
              >
                <Icon size={16} weight={isActive ? 'fill' : 'regular'} />
                <span>{t(section.labelKey, { defaultValue: section.id })}</span>
                {section.id === 'visits' && tp.visits.length > 0 && (
                  <span
                    className={cn(
                      'px-1.5 py-0.5 text-xs rounded-full min-w-5 text-center',
                      isActive
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-primary/10 text-primary'
                    )}
                  >
                    {tp.visits.length}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto scroll-smooth"
      >
        <div className="max-w-3xl mx-auto p-6 space-y-8">
          {/* Section: Plan Details */}
          <motion.section
            ref={(el: HTMLDivElement | null) => { sectionRefs.current.details = el; }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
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
              </CardContent>
            </Card>
          </motion.section>

          {/* Section: Visits Timeline */}
          <motion.section
            ref={(el: HTMLDivElement | null) => { sectionRefs.current.visits = el; }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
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
                size="sm"
                onClick={tp.addVisit}
                className="gap-1.5"
              >
                <PlusIcon size={16} weight="bold" />
                {t('treatmentPlanPage.addVisit')}
              </Button>
            </div>

            {/* Timeline */}
            <div className="mt-6 relative">
              {/* Timeline line */}
              <div className="absolute start-5 top-0 bottom-0 w-0.5 bg-linear-to-b from-primary via-primary/50 to-transparent" />

              <AnimatePresence mode="popLayout">
                {tp.visits.map((visit, index) => (
                  <VisitTimelineCard
                    key={visit.id}
                    index={index}
                    treatmentPlan={tp}
                    isLast={index === tp.visits.length - 1}
                  />
                ))}
              </AnimatePresence>

              {/* Add visit button at end of timeline */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative flex items-center gap-4 pt-4"
              >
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
              </motion.div>
            </div>
          </motion.section>

          {/* Section: Summary */}
          <motion.section
            ref={(el: HTMLDivElement | null) => { sectionRefs.current.summary = el; }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="pb-8"
          >
            <SectionHeader
              icon={ListChecksIcon}
              title={t('treatmentPlanPage.sections.summary')}
              subtitle={t('treatmentPlanPage.sections.summarySubtitle')}
            />
            <SummaryCard treatmentPlan={tp} />
          </motion.section>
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
  const [isTeethSheetOpen, setIsTeethSheetOpen] = useState(false);
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const duration = tp.form.watch(`visits.${index}.duration`);
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const price = tp.form.watch(`visits.${index}.price`);
  const teethData = (tp.form.watch(`visits.${index}.teethData`) ?? {}) as Record<
    string,
    { toothNumber: number; status?: string; comment?: string }
  >;

  const selectedToothNumbers = useMemo(() => {
    return Object.values(teethData)
      .map((tooth) => tooth.toothNumber)
      .sort((a, b) => a - b);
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

  const cardTitle = visitTitle.trim()
    ? visitTitle
    : t('treatmentPlanPage.visitNumber', { number: index + 1 });

  const durationDisplay = durationInMinutes
    ? formatDurationHumanReadable(durationInMinutes, i18n.language === 'ar' ? 'ar' : 'en')
    : '';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, transition: { duration: 0.2 } }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="relative flex gap-4 pb-6"
    >
      {/* Timeline dot */}
      <div className="relative z-10 shrink-0">
        <motion.div
          animate={{ scale: isExpanded ? 1.1 : 1 }}
          className={cn(
            'w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300',
            isExpanded
              ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
              : 'bg-background-surface border-2 border-primary/30 text-primary'
          )}
        >
          {index + 1}
        </motion.div>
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
              <p className="text-sm font-medium text-text-primary truncate">
                {cardTitle}
              </p>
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
                {selectedToothNumbers.length > 0 && (
                  <span className="flex items-center gap-1">
                    <ToothIcon size={12} />
                    {selectedToothNumbers.length}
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
              className="p-1.5 h-auto text-error hover:text-error hover:bg-error/10"
              onClick={(e) => {
                e.stopPropagation();
                tp.removeVisit(index);
              }}
            >
              <TrashIcon size={16} weight="regular" />
            </Button>
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <CaretDownIcon size={16} className="text-text-tertiary" />
            </motion.div>
          </div>
        </button>

        {/* Expandable content */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Separator />
              <CardContent className="pt-4 space-y-4">
                <FormField
                  name={`visits.${index}.name`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('treatmentPlanPage.visitTitle')}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t('treatmentPlanPage.visitTitlePlaceholder')}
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
                <FormField
                  name={`visits.${index}.teethData`}
                  render={() => (
                    <FormItem>
                      <FormLabel>{t('treatmentPlanPage.teeth')}</FormLabel>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full justify-start text-sm font-normal px-3 gap-2 h-10"
                        onClick={() => setIsTeethSheetOpen(true)}
                      >
                        <ToothIcon size={16} weight="regular" />
                        <span>
                          {selectedToothNumbers.length > 0
                            ? t('treatmentPlanPage.teethSelected', {
                                count: selectedToothNumbers.length,
                                numbers:
                                  selectedToothNumbers
                                    .slice(0, 5)
                                    .map((n) => `#${n}`)
                                    .join(', ') +
                                  (selectedToothNumbers.length > 5 ? '...' : '')
                              })
                            : t('treatmentPlanPage.selectTeeth')}
                        </span>
                      </Button>
                      <FormMessage />
                    </FormItem>
                  )}
                />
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
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Teeth Sheet */}
      <TeethSelectorSheet
        open={isTeethSheetOpen}
        onOpenChange={setIsTeethSheetOpen}
        visitIndex={index}
        treatmentPlan={tp}
      />
    </motion.div>
  );
}

// Teeth Selector Sheet
interface TeethSelectorSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visitIndex: number;
  treatmentPlan: UseTreatmentPlanHook;
}

function TeethSelectorSheet(props: TeethSelectorSheetProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const [focusedTooth, setFocusedTooth] = useState<number | null>(null);

  const teethData = (tp.form.watch(`visits.${props.visitIndex}.teethData`) ?? {}) as Record<
    string,
    { toothNumber: number; status: ToothStatus; comment?: string }
  >;

  const focusedToothData = focusedTooth !== null ? teethData[focusedTooth] : undefined;
  const hasFocus = focusedTooth !== null;

  const setTeethData = (next: typeof teethData) => {
    tp.form.setValue(`visits.${props.visitIndex}.teethData`, next, {
      shouldDirty: true,
      shouldValidate: true
    });
  };

  const handleToothSelect = (toothNumber: number) => {
    const isAlreadySelected = teethData[toothNumber] !== undefined;
    if (isAlreadySelected) {
      setFocusedTooth(toothNumber);
    } else {
      const next = {
        ...teethData,
        [toothNumber]: { toothNumber, status: 'warning' as ToothStatus }
      };
      setTeethData(next);
      setFocusedTooth(toothNumber);
    }
  };

  const handleStatusClick = (status: ToothStatus) => {
    if (focusedTooth === null) return;
    if (focusedToothData?.status === status) {
      const next = { ...teethData };
      delete next[focusedTooth];
      setTeethData(next);
      const remaining = Object.values(next)
        .map((t) => t.toothNumber)
        .sort((a, b) => a - b);
      setFocusedTooth(remaining.length > 0 ? remaining[0] : null);
    } else {
      const next = {
        ...teethData,
        [focusedTooth]: { ...teethData[focusedTooth], status }
      };
      setTeethData(next);
    }
  };

  const handleCommentChange = (comment: string) => {
    if (focusedTooth === null) return;
    const existing = teethData[focusedTooth] ?? {
      toothNumber: focusedTooth,
      status: 'warning' as ToothStatus
    };
    const next = {
      ...teethData,
      [focusedTooth]: {
        ...existing,
        comment: comment.trim().length > 0 ? comment : undefined
      }
    };
    setTeethData(next);
  };

  const statusOptions = [
    { value: 'warning' as ToothStatus, tone: 'warning' as const, labelKey: 'treatmentPlanPage.teethStatus.warning' },
    { value: 'danger' as ToothStatus, tone: 'error' as const, labelKey: 'treatmentPlanPage.teethStatus.danger' }
  ];

  return (
    <Sheet open={props.open} onOpenChange={props.onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] p-0">
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle>{t('treatmentPlanPage.selectTeethTitle')}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-4 p-6 h-[calc(100%-65px)] overflow-y-auto">
          <div className="flex items-center justify-center flex-1 rounded-xl border border-border-default bg-background-surface px-3 py-4 min-h-[300px]">
            <TeethSchema
              teethData={teethData}
              selectedTooth={focusedTooth}
              onToothSelect={handleToothSelect}
              orientation="horizontal"
            />
          </div>
          <div
            className={cn(
              'flex items-center gap-3 rounded-lg border border-border-default bg-background-surface p-3 transition-opacity',
              !hasFocus && 'opacity-50 pointer-events-none'
            )}
          >
            <div className="flex items-center justify-center min-w-14 h-9 rounded-md border border-border-default bg-background-base px-3">
              <span className="text-sm font-semibold text-text-primary tabular-nums">
                {hasFocus ? `#${focusedTooth}` : '#--'}
              </span>
            </div>
            <div className="flex rounded-md border border-border-default overflow-hidden">
              {statusOptions.map((option, idx) => {
                const isActive = focusedToothData?.status === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleStatusClick(option.value)}
                    className={cn(
                      'h-9 px-3 text-xs font-medium cursor-pointer transition-colors',
                      idx === 0 && 'border-e border-border-default',
                      isActive
                        ? option.tone === 'warning'
                          ? 'bg-warning text-warning-foreground'
                          : 'bg-error text-error-foreground'
                        : option.tone === 'warning'
                          ? 'bg-background-base text-text-secondary hover:text-warning hover:bg-warning/10'
                          : 'bg-background-base text-text-secondary hover:text-error hover:bg-error/10'
                    )}
                  >
                    {t(option.labelKey as 'treatmentPlanPage.teethStatus.warning' | 'treatmentPlanPage.teethStatus.danger')}
                  </button>
                );
              })}
            </div>
            <Input
              value={focusedToothData?.comment ?? ''}
              onChange={(e) => handleCommentChange(e.target.value)}
              placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
              maxLength={200}
              className="flex-1 h-9 text-sm bg-background-base"
              disabled={!hasFocus || !focusedToothData?.status}
            />
          </div>
          <div className="flex justify-end pt-2">
            <Button type="button" onClick={() => props.onOpenChange(false)}>
              {t('common.done')}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Summary Card
function SummaryCard(props: { treatmentPlan: UseTreatmentPlanHook }) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;

  // Calculate total duration
  const totalMinutes = useMemo(() => {
    return tp.visits.reduce((sum, _, index) => {
      const duration = tp.form.watch(`visits.${index}.duration`);
      return sum + (DURATION_TO_MINUTES[duration] ?? 30);
    }, 0);
  }, [tp.visits, tp.form]);

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  // Get unique doctors
  const uniqueDoctors = useMemo(() => {
    const doctorIds = new Set<string>();
    tp.visits.forEach((_, index) => {
      const dentistId = tp.form.watch(`visits.${index}.dentistId`) || tp.defaultDentistId;
      if (dentistId) doctorIds.add(dentistId);
    });
    return tp.dentists.filter((d) => doctorIds.has(d.id));
  }, [tp.visits, tp.form, tp.defaultDentistId, tp.dentists]);

  // Get visits by status (scheduled vs unscheduled)
  const visitStats = useMemo(() => {
    let scheduled = 0;
    let unscheduled = 0;
    tp.visits.forEach((_, index) => {
      const dateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
      if (dateTime) scheduled++;
      else unscheduled++;
    });
    return { scheduled, unscheduled, total: tp.visits.length };
  }, [tp.visits, tp.form]);

  const planName = tp.form.watch('name') || t('treatmentPlanPage.untitledPlan');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 space-y-4"
    >
      {/* Main Summary Card */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {/* Header */}
          <div className="p-5 bg-linear-to-br from-primary/5 to-primary/10">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-text-secondary font-medium uppercase tracking-wide">
                  {t('treatmentPlanPage.summary.treatmentPlan')}
                </p>
                <h3 className="text-lg font-semibold text-text-primary mt-1">
                  {planName}
                </h3>
                <p className="text-sm text-text-secondary mt-0.5">
                  {tp.patientData.firstName} {tp.patientData.lastName}
                </p>
              </div>
              <div className="text-end">
                <p className="text-xs text-text-secondary">
                  {t('treatmentPlanPage.summary.totalCost')}
                </p>
                <p className="text-2xl font-bold text-primary">
                  ₪{tp.totalCost.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Stats Grid */}
          <div className="grid grid-cols-3 divide-x">
            <div className="p-4 text-center">
              <div className="w-10 h-10 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <CalendarCheckIcon size={20} className="text-primary" weight="duotone" />
              </div>
              <p className="text-2xl font-bold text-text-primary">
                {visitStats.total}
              </p>
              <p className="text-xs text-text-secondary mt-0.5">
                {t('treatmentPlanPage.summary.visits')}
              </p>
            </div>
            <div className="p-4 text-center">
              <div className="w-10 h-10 mx-auto rounded-full bg-info/10 flex items-center justify-center mb-2">
                <ClockIcon size={20} className="text-info" weight="duotone" />
              </div>
              <p className="text-2xl font-bold text-text-primary">
                {totalHours > 0 ? `${totalHours}h` : ''}{remainingMinutes > 0 ? ` ${remainingMinutes}m` : totalHours === 0 ? '0m' : ''}
              </p>
              <p className="text-xs text-text-secondary mt-0.5">
                {t('treatmentPlanPage.summary.totalTime')}
              </p>
            </div>
            <div className="p-4 text-center">
              <div className="w-10 h-10 mx-auto rounded-full bg-success/10 flex items-center justify-center mb-2">
                <UsersIcon size={20} className="text-success" weight="duotone" />
              </div>
              <p className="text-2xl font-bold text-text-primary">
                {uniqueDoctors.length}
              </p>
              <p className="text-xs text-text-secondary mt-0.5">
                {t('treatmentPlanPage.summary.doctors')}
              </p>
            </div>
          </div>

          <Separator />

          {/* Visits Breakdown */}
          <div className="p-4">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
              {t('treatmentPlanPage.summary.visitsBreakdown')}
            </p>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex-1 h-2 bg-background-surface rounded-full overflow-hidden">
                {visitStats.total > 0 && (
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${(visitStats.scheduled / visitStats.total) * 100}%`
                    }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="h-full bg-linear-to-r from-success to-success/70 rounded-full"
                  />
                )}
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-success" />
                <span className="text-text-secondary">
                  {t('treatmentPlanPage.summary.scheduled')}
                </span>
                <span className="font-medium text-text-primary">
                  {visitStats.scheduled}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-background-surface border" />
                <span className="text-text-secondary">
                  {t('treatmentPlanPage.summary.unscheduled')}
                </span>
                <span className="font-medium text-text-primary">
                  {visitStats.unscheduled}
                </span>
              </div>
            </div>
          </div>

          {/* Doctors */}
          {uniqueDoctors.length > 0 && (
            <>
              <Separator />
              <div className="p-4">
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
                  {t('treatmentPlanPage.summary.participatingDoctors')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {uniqueDoctors.map((doctor) => (
                    <div
                      key={doctor.id}
                      className="flex items-center gap-2 px-3 py-1.5 bg-background-surface rounded-full"
                    >
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                        <UserCircleIcon size={14} className="text-primary" weight="fill" />
                      </div>
                      <span className="text-sm text-text-primary">
                        {doctor.user?.name ?? t('common.unknownDoctor')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Invoice Option */}
      {tp.showCreateInvoice && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardContent className="p-4">
              <FormField
                name="createInvoice"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="flex-1">
                      <FormLabel className="cursor-pointer text-sm font-medium">
                        {t('treatmentPlanPage.createInvoice')}
                      </FormLabel>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {t('treatmentPlanPage.createInvoiceDescription')}
                      </p>
                    </div>
                    <CurrencyCircleDollarIcon
                      size={24}
                      weight="duotone"
                      className="text-success"
                    />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
