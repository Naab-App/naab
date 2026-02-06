import { useMemo, useRef, useState } from 'react';

import {
  ArrowLeftIcon,
  CalendarIcon,
  PlusIcon,
  ToothIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TeethSelectorSheet, VisitsSummaryFooter } from '../shared';
import { DateTimePicker } from '@/components/common/date-time-picker';
import { TruncateText } from '@/components/common';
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
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import { formatDurationHumanReadable } from '@/utils/common';

interface LayoutHProps {
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}

const DURATION_TO_MINUTES_MAP: Record<string, number> = {
  '15m': 15,
  '30m': 30,
  '45m': 45,
  '1h': 60,
  '2h': 120,
  '3h': 180
};

const MINUTES_TO_DURATION_MAP: Record<number, string> = {
  15: '15m',
  30: '30m',
  45: '45m',
  60: '1h',
  120: '2h',
  180: '3h'
};

export function LayoutH(props: LayoutHProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  const [openSections, setOpenSections] = useState<string[]>(['plan-details']);

  return (
    <div className="flex flex-col h-full">
      { }
      <header className="flex items-center gap-4 px-6 py-4 border-b bg-background-base shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={tp.goBack}
          className="shrink-0"
        >
          <ArrowLeftIcon size={20} weight="regular" />
        </Button>
        <div className="flex-1 min-w-0">
          <TruncateText
            as="h1"
            className="text-lg font-semibold text-text-primary"
          >
            {pageTitle}
          </TruncateText>
          <TruncateText
            as="p"
            className="text-sm text-text-secondary"
          >
            {patientName}
          </TruncateText>
        </div>
      </header>

      { }
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto">
          <Accordion
            value={openSections}
            onValueChange={setOpenSections}
            className="flex flex-col gap-3"
          >
            { }
            <AccordionItem
              value="plan-details"
              className="border rounded-lg overflow-hidden"
            >
              <AccordionTrigger className="px-4 py-3 hover:bg-background-surface/50">
                <span className="text-sm font-semibold">
                  {t('treatmentPlanLayouts.accordion.planDetails')}
                </span>
              </AccordionTrigger>
              <AccordionPanel className="px-4 pb-4 pt-2">
                <div className="flex flex-col gap-4">
                  <FormField
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('treatmentPlanPage.planName')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t(
                              'treatmentPlanPage.planNamePlaceholder'
                            )}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('treatmentPlanPage.description')}
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t(
                              'treatmentPlanPage.descriptionPlaceholder'
                            )}
                            className="min-h-20 resize-none"
                            maxLength={200}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    name="branchId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('treatmentPlanPage.branch')}</FormLabel>
                        <Select
                          value={field.value ?? ''}
                          onValueChange={field.onChange}
                          disabled={tp.isSubmitting}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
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
                </div>
              </AccordionPanel>
            </AccordionItem>

            { }
            {tp.visits.map((visit, index) => (
              <VisitAccordion
                key={visit.id}
                index={index}
                treatmentPlan={tp}
                isOpen={openSections.includes(`visit-${index}`)}
              />
            ))}
          </Accordion>

          { }
          <Button
            type="button"
            variant="outline"
            className="w-full mt-4"
            onClick={() => {
              tp.addVisit();
              setOpenSections((prev) => [...prev, `visit-${tp.visits.length}`]);
            }}
          >
            <PlusIcon size={16} weight="bold" className="me-1.5" />
            {t('treatmentPlanPage.addVisit')}
          </Button>
        </div>
      </div>

      { }
      <VisitsSummaryFooter treatmentPlan={tp} isSticky />
    </div>
  );
}

interface VisitAccordionProps {
  index: number;
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
  isOpen: boolean;
}

function VisitAccordion(props: VisitAccordionProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const index = props.index;
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const [isTeethSheetOpen, setIsTeethSheetOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const duration = tp.form.watch(`visits.${index}.duration`);
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const price = tp.form.watch(`visits.${index}.price`);
  const teethDataRaw = tp.form.watch(`visits.${index}.teethData`);

  const selectedToothNumbers = useMemo(() => {
    const teethData = (teethDataRaw ?? {}) as Record<string, { toothNumber: number }>;
    return Object.values(teethData)
      .map((tooth) => tooth.toothNumber)
      .sort((a, b) => a - b);
  }, [teethDataRaw]);

  const durationInMinutes = duration
    ? DURATION_TO_MINUTES_MAP[duration]
    : undefined;

  const handleDateTimeChange = (date: Date | null) => {
    tp.form.setValue(`visits.${index}.scheduledDateTime`, date ?? undefined, {
      shouldDirty: true,
      shouldValidate: true
    });
  };

  const handleDurationChange = (minutes: number) => {
    const key = MINUTES_TO_DURATION_MAP[minutes];
    if (key && (key === '15m' || key === '30m' || key === '45m' || key === '1h' || key === '2h' || key === '3h')) {
      tp.form.setValue(`visits.${index}.duration`, key, {
        shouldDirty: true,
        shouldValidate: true
      });
    }
  };

  const durationDisplay = durationInMinutes
    ? formatDurationHumanReadable(
      durationInMinutes,
      i18n.language === 'ar' ? 'ar' : 'en'
    )
    : '';

  const cardTitle = visitTitle.trim()
    ? `${index + 1}. ${visitTitle}`
    : t('treatmentPlanPage.visitNumber', { number: index + 1 });

  const summaryText = [
    scheduledDateTime
      ? scheduledDateTime.toLocaleDateString(
        i18n.language === 'ar' ? 'ar-SA' : 'en-US',
        {
          month: 'short',
          day: 'numeric'
        }
      )
      : null,
    selectedToothNumbers.length > 0
      ? t('treatmentPlanPage.teeth', { count: selectedToothNumbers.length })
      : null,
    price !== undefined && price !== null && price > 0 ? `₪${price.toLocaleString()}` : null
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <AccordionItem
      value={`visit-${index}`}
      className="border rounded-lg overflow-hidden"
    >
      <AccordionTrigger className="px-4 py-3 hover:bg-background-surface/50">
        <div className="flex items-center justify-between w-full pe-2">
          <span className="text-sm font-semibold">{cardTitle}</span>
          {!props.isOpen && summaryText && (
            <span className="text-xs text-text-secondary">{summaryText}</span>
          )}
        </div>
      </AccordionTrigger>
      <AccordionPanel className="px-4 pb-4 pt-2">
        <div className="flex flex-col gap-4">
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
                    placeholder={t(
                      'treatmentPlanPage.visitDescriptionPlaceholder'
                    )}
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
                    size="lgp"
                    className="w-full justify-start text-sm font-normal px-3 gap-2"
                    onClick={() => setIsDateTimePickerOpen(true)}
                  >
                    <CalendarIcon size={18} weight="regular" />
                    {field.value ? (
                      <TruncateText>
                        {field.value.toLocaleDateString(
                          i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                          { month: 'short', day: 'numeric' }
                        )}
                        {', '}
                        {field.value.toLocaleTimeString(
                          i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                          { hour: 'numeric', minute: '2-digit', hour12: true }
                        )}
                      </TruncateText>
                    ) : (
                      <span className="text-text-tertiary">
                        {t('treatmentPlanPage.selectDateTime')}
                      </span>
                    )}
                  </Button>
                  {field.value && durationDisplay && (
                    <Button
                      type="button"
                      variant="link"
                      size="link"
                      className="text-xs font-medium text-primary ms-1"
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
                      placeholder="0"
                      prefixIcon={
                        <span className="text-text-tertiary text-lg font-medium">
                          ₪
                        </span>
                      }
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(
                          value === '' ? null : parseFloat(value)
                        );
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
                  size="lgp"
                  className="w-full justify-start text-sm font-normal px-3 gap-2"
                  onClick={() => setIsTeethSheetOpen(true)}
                >
                  <ToothIcon size={18} weight="regular" />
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
                      <SelectTrigger className="w-full">
                        <div className="flex items-center gap-2 min-w-0">
                          <UserIcon
                            size={18}
                            weight="regular"
                            className="text-text-tertiary shrink-0"
                          />
                          <SelectValue
                            placeholder={t('treatmentPlanPage.selectDoctor')}
                          />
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
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-error hover:text-error hover:bg-error/10"
              onClick={() => tp.removeVisit(index)}
            >
              {t('common.remove')}
            </Button>
          </div>
        </div>
      </AccordionPanel>
      <TeethSelectorSheet
        open={isTeethSheetOpen}
        onOpenChange={setIsTeethSheetOpen}
        visitIndex={index}
        treatmentPlan={tp}
      />
    </AccordionItem>
  );
}
