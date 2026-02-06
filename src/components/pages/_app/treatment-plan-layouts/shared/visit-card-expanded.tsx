import { useMemo, useRef, useState } from 'react';

import {
  CalendarIcon,
  CaretDownIcon,
  CaretUpIcon,
  ToothIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TeethSelectorSheet } from './teeth-selector-sheet';
import { DateTimePicker } from '@/components/common/date-time-picker';
import { TruncateText } from '@/components/common';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import { cn, formatDurationHumanReadable } from '@/utils/common';

interface VisitCardExpandedProps {
  index: number;
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
  isFirst: boolean;
  isLast: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  showHeader?: boolean;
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

export function VisitCardExpanded(props: VisitCardExpandedProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const index = props.index;
  const isExpanded = props.isExpanded ?? true;
  const showHeader = props.showHeader ?? true;
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const [isTeethSheetOpen, setIsTeethSheetOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const duration = tp.form.watch(`visits.${index}.duration`);
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const teethDataRaw = tp.form.watch(`visits.${index}.teethData`);

  const selectedToothNumbers = useMemo(() => {
    const teethData = (teethDataRaw ?? {}) as Record<
      string,
      { toothNumber: number; status?: string; comment?: string }
    >;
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

  const headerContent = showHeader && (
    <div
      role="button"
      tabIndex={0}
      onClick={props.onToggleExpand}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          props.onToggleExpand?.();
        }
      }}
      className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-background-surface transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <TruncateText className="text-sm font-medium text-text-primary">
          {cardTitle}
        </TruncateText>
        {!isExpanded && scheduledDateTime && (
          <span className="text-xs text-text-tertiary bg-background-surface px-2 py-0.5 rounded">
            {scheduledDateTime.toLocaleDateString(
              i18n.language === 'ar' ? 'ar-SA' : 'en-US',
              { month: 'short', day: 'numeric' }
            )}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="p-1.5"
          disabled={props.isFirst}
          onClick={(e) => {
            e.stopPropagation();
            tp.moveVisit(index, index - 1);
          }}
        >
          <CaretUpIcon size={16} weight="bold" className="text-text-tertiary" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="p-1.5"
          disabled={props.isLast}
          onClick={(e) => {
            e.stopPropagation();
            tp.moveVisit(index, index + 1);
          }}
        >
          <CaretDownIcon
            size={16}
            weight="bold"
            className="text-text-tertiary"
          />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="p-1.5 text-error hover:text-error hover:bg-error/10"
          onClick={(e) => {
            e.stopPropagation();
            tp.removeVisit(index);
          }}
        >
          <TrashIcon size={16} weight="regular" />
        </Button>
      </div>
    </div>
  );

  const formContent = (
    <CardContent className={cn('flex flex-col gap-4 pt-4', !showHeader && 'pt-0')}>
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
    </CardContent>
  );

  if (!showHeader) {
    return (
      <>
        {formContent}
        <TeethSelectorSheet
          open={isTeethSheetOpen}
          onOpenChange={setIsTeethSheetOpen}
          visitIndex={index}
          treatmentPlan={tp}
        />
      </>
    );
  }

  return (
    <Card
      className={cn('overflow-hidden', isExpanded && 'ring-1 ring-primary/20')}
    >
      {headerContent}
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-in-out',
          isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          <Separator />
          {formContent}
        </div>
      </div>
      <TeethSelectorSheet
        open={isTeethSheetOpen}
        onOpenChange={setIsTeethSheetOpen}
        visitIndex={index}
        treatmentPlan={tp}
      />
    </Card>
  );
}
