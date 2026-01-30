import { useMemo, useRef, useState } from 'react';

import {
  CalendarIcon,
  TeethIcon,
  TrashIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DateTimePicker } from '@/components/common/date-time-picker';
import { type TeethData, ToothSchema, type ToothStatus } from '@/components/common/teeth-schema';
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';
import { cn, formatDurationHumanReadable } from '@/utils/common';

interface VisitsAccordionProps {
  treatmentPlan: UseTreatmentPlanHook;
  onOpenTeethDialog: (visitIndex: number) => void;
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

export function VisitsAccordion({ treatmentPlan: tp, onOpenTeethDialog }: VisitsAccordionProps) {
  const { t, i18n } = useTranslation();

  return (
    <Card className="overflow-hidden py-0 px-0">
      <Accordion>
        {tp.visits.map((visit, index) => (
          <VisitAccordionItem
            key={visit.id}
            index={index}
            treatmentPlan={tp}
            onOpenTeethDialog={onOpenTeethDialog}
            t={t}
            i18n={i18n}
          />
        ))}
      </Accordion>
    </Card>
  );
}

interface VisitAccordionItemProps {
  index: number;
  treatmentPlan: UseTreatmentPlanHook;
  onOpenTeethDialog: (visitIndex: number) => void;
  t: ReturnType<typeof useTranslation>['t'];
  i18n: ReturnType<typeof useTranslation>['i18n'];
}

function VisitAccordionItem({
  index,
  treatmentPlan: tp,
  onOpenTeethDialog,
  t,
  i18n
}: VisitAccordionItemProps) {
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const duration = tp.form.watch(`visits.${index}.duration`);
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const price = tp.form.watch(`visits.${index}.price`);
  const watchedTeethData = tp.form.watch(`visits.${index}.teethData`);

  const teethData: TeethData = useMemo(() => {
    const raw = (watchedTeethData ?? {}) as Record<
      string,
      { toothNumber: number; status?: ToothStatus; comment?: string }
    >;
    const normalized: TeethData = {};
    for (const [key, value] of Object.entries(raw)) {
      normalized[Number(key)] = {
        toothNumber: value.toothNumber,
        status: value.status ?? 'warning',
        comment: value.comment
      };
    }
    return normalized;
  }, [watchedTeethData]);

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
      tp.form.setValue(
        `visits.${index}.duration`,
        key as '15m' | '30m' | '45m' | '1h' | '2h' | '3h',
        {
          shouldDirty: true,
          shouldValidate: true
        }
      );
    }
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
  const teethCount = selectedTeethWithStatus.length;

  return (
    <AccordionItem value={`visit-${index}`} className="border-b-0 last:border-b-0">
      <AccordionTrigger className="px-4 md:px-5 hover:bg-background-surface/50">
        <div className="flex flex-col gap-2 flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold shrink-0">
              {index + 1}
            </div>
            <span className="font-semibold text-text-primary truncate">
              {cardTitle}
            </span>
            <button
              type="button"
              className="h-7 w-7 p-0 flex items-center justify-center rounded-md text-error hover:text-error hover:bg-error/10 transition-colors ms-auto"
              title={t('treatmentPlanPage.deleteVisit')}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                tp.removeVisit(index);
              }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <TrashIcon size={16} weight="regular" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 ps-10">
            {scheduledDateTime ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                <CalendarIcon size={12} weight="fill" />
                <span>
                  {scheduledDateTime.toLocaleDateString(
                    i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                    { month: 'short', day: 'numeric' }
                  )}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning/10 text-warning text-xs font-medium">
                <CalendarIcon size={12} weight="regular" />
                <span>{t('treatmentPlanPage.notScheduled')}</span>
              </div>
            )}
            {durationDisplay && (
              <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-background-muted text-text-secondary text-xs">
                {durationDisplay}
              </div>
            )}
            {price !== undefined && price > 0 && (
              <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-success/10 text-success text-xs font-semibold">
                ₪{price.toLocaleString()}
              </div>
            )}
            {teethCount > 0 && (
              <div className="flex items-center gap-1.5 ms-auto">
                <div className="flex items-center gap-0.5">
                  {selectedTeethWithStatus.slice(0, 4).map((tooth) => (
                    <div
                      key={tooth.toothNumber}
                      className={cn(
                        'flex items-center justify-center w-6 h-6 rounded-md',
                        tooth.status === 'warning' &&
                          'bg-warning/10 border border-warning/20',
                        tooth.status === 'danger' &&
                          'bg-error/10 border border-error/20'
                      )}
                    >
                      <ToothSchema
                        tooth={tooth.toothNumber}
                        size={14}
                        status={tooth.status}
                      />
                    </div>
                  ))}
                  {teethCount > 4 && (
                    <div className="flex items-center justify-center w-6 h-6 rounded-md bg-background-muted text-[10px] font-semibold text-text-secondary">
                      +{teethCount - 4}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </AccordionTrigger>
      <AccordionPanel className="px-4 md:px-5 pb-5">
        <div className="space-y-4 pt-2">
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
                  <FormLabel>{t('treatmentPlanPage.price')}</FormLabel>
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

          <FormField
            name={`visits.${index}.description`}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('treatmentPlanPage.visitDescription')}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t('treatmentPlanPage.visitDescriptionPlaceholder')}
                    className="min-h-20 resize-none"
                    maxLength={1000}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <FormLabel className="mb-0">{t('treatmentPlanPage.teeth')}</FormLabel>
              {teethFieldError && (
                <span className="text-sm text-error">{teethFieldError.message}</span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              className={cn(
                'w-full h-auto min-h-[56px] justify-start gap-3 px-4',
                teethFieldError && 'border-error bg-error/5 hover:bg-error/10'
              )}
              onClick={() => onOpenTeethDialog(index)}
            >
              <div
                className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                  teethCount > 0
                    ? 'bg-primary/10 text-primary'
                    : 'bg-background-muted text-text-tertiary'
                )}
              >
                <TeethIcon size={20} weight="duotone" />
              </div>
              <div className="flex flex-col items-start gap-0.5 text-start">
                <span className="text-sm font-medium text-text-primary">
                  {teethCount > 0
                    ? t('treatmentPlanPage.teethSelected', { count: teethCount })
                    : t('treatmentPlanPage.selectTeeth')}
                </span>
                <span className="text-xs text-text-tertiary">
                  {t('treatmentPlanPage.clickToEditTeeth')}
                </span>
              </div>
              {teethCount > 0 && (
                <div className="flex items-center gap-1 ms-auto">
                  {selectedTeethWithStatus.slice(0, 3).map((tooth) => (
                    <div
                      key={tooth.toothNumber}
                      className={cn(
                        'flex items-center justify-center w-7 h-7 rounded-md',
                        tooth.status === 'warning' &&
                          'bg-warning/10 border border-warning/20',
                        tooth.status === 'danger' &&
                          'bg-error/10 border border-error/20'
                      )}
                    >
                      <ToothSchema
                        tooth={tooth.toothNumber}
                        size={16}
                        status={tooth.status}
                      />
                    </div>
                  ))}
                  {teethCount > 3 && (
                    <div className="flex items-center justify-center w-7 h-7 rounded-md bg-background-muted text-xs font-semibold text-text-secondary">
                      +{teethCount - 3}
                    </div>
                  )}
                </div>
              )}
            </Button>
          </div>
        </div>
      </AccordionPanel>
    </AccordionItem>
  );
}
