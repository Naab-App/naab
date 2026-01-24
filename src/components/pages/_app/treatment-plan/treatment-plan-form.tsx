import { useMemo, useRef, useState } from 'react';

import {
  ArrowLeftIcon,
  CalendarIcon,
  CaretDownIcon,
  CaretUpIcon,
  PlusIcon,
  ToothIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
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

const DURATION_TO_MINUTES_MAP: Record<string, number> = {
  '15m': 15,
  '30m': 30,
  '45m': 45,
  '1h': 60,
  '2h': 120
};

const MINUTES_TO_DURATION_MAP: Record<number, string> = {
  15: '15m',
  30: '30m',
  45: '45m',
  60: '1h',
  120: '2h'
};

export function TreatmentPlanForm(props: TreatmentPlanFormProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const patientName =
    `${tp.patientData.firstName} ${tp.patientData.lastName}`.trim();
  const pageTitle = tp.isEditMode
    ? t('treatmentPlanPage.editTitle')
    : t('treatmentPlanPage.createTitle');

  return (
    <div className="flex flex-col h-full">
      <header className="flex items-center gap-4 px-6 py-4 border-b bg-background-base">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={tp.goBack}
          className="shrink-0"
        >
          <ArrowLeftIcon size={20} weight="regular" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-semibold text-text-primary truncate">
            {pageTitle}
          </h1>
          <p className="text-sm text-text-secondary truncate">{patientName}</p>
        </div>
        <Button
          type="submit"
          disabled={tp.isSubmitting}
          className="shrink-0"
        >
          {tp.isSubmitting
            ? t('common.loading')
            : tp.isEditMode
              ? t('common.save')
              : t('treatmentPlanPage.create')}
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-4">
              <FormField
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('treatmentPlanPage.planName')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        autoFocus
                        placeholder={t('treatmentPlanPage.planNamePlaceholder')}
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
                    <FormLabel>{t('treatmentPlanPage.description')}</FormLabel>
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
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-text-primary">
                {t('treatmentPlanPage.visits')}
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={tp.addVisit}
              >
                <PlusIcon size={16} weight="bold" className="me-1.5" />
                {t('treatmentPlanPage.addVisit')}
              </Button>
            </div>
            {tp.visits.map((visit, index) => (
              <VisitCard
                key={visit.id}
                index={index}
                treatmentPlan={tp}
                isFirst={index === 0}
                isLast={index === tp.visits.length - 1}
              />
            ))}
          </div>
          {tp.showCreateInvoice && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      {t('treatmentPlanPage.totalCost')}
                    </p>
                    <p className="text-2xl font-bold text-text-primary">
                      ₪{tp.totalCost.toLocaleString()}
                    </p>
                  </div>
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
                        <FormLabel className="mt-0! cursor-pointer text-sm">
                          {t('treatmentPlanPage.createInvoice')}
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

interface VisitCardProps {
  index: number;
  treatmentPlan: UseTreatmentPlanHook;
  isFirst: boolean;
  isLast: boolean;
}

function VisitCard(props: VisitCardProps) {
  const { t, i18n } = useTranslation();
  const tp = props.treatmentPlan;
  const index = props.index;
  const isExpanded = tp.expandedVisitIndex === index;
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const [isTeethSheetOpen, setIsTeethSheetOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const visitTitle = tp.form.watch(`visits.${index}.name`) ?? '';
  const description = tp.form.watch(`visits.${index}.description`) ?? '';
  const duration = tp.form.watch(`visits.${index}.duration`);
  const scheduledDateTime = tp.form.watch(`visits.${index}.scheduledDateTime`);
  const teethData = (tp.form.watch(`visits.${index}.teethData`) ?? {}) as Record<
    string,
    { toothNumber: number; status?: string; comment?: string }
  >;
  const selectedToothNumbers = useMemo(() => {
    return Object.values(teethData)
      .map((tooth) => tooth.toothNumber)
      .sort((a, b) => a - b);
  }, [teethData]);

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
    if (key) {
      // @ts-expect-error - key is a valid duration string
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

  return (
    <Card className={cn('overflow-hidden', isExpanded && 'ring-1 ring-primary/20')}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => tp.toggleVisitExpanded(index)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tp.toggleVisitExpanded(index);
          }
        }}
        className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-background-surface transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="text-sm font-medium text-text-primary truncate">
            {cardTitle}
          </span>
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
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-in-out',
          isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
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
                  <FormLabel>
                    {t('treatmentPlanPage.visitDescription')}
                  </FormLabel>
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
                        className="text-xs font-medium text-primary ms-1 cursor-pointer"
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
                            value === '' ? undefined : parseFloat(value)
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
                            numbers: selectedToothNumbers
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
                          <div className="flex items-center gap-2">
                            <UserIcon
                              size={18}
                              weight="regular"
                              className="text-text-tertiary"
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

interface TeethSelectorSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visitIndex: number;
  treatmentPlan: UseTreatmentPlanHook;
}

type StatusTone = 'warning' | 'error';

interface StatusOption {
  value: ToothStatus;
  tone: StatusTone;
  labelKey: string;
}

const STATUS_OPTIONS: StatusOption[] = [
  {
    value: 'warning',
    tone: 'warning',
    labelKey: 'treatmentPlanPage.teethStatus.warning'
  },
  {
    value: 'danger',
    tone: 'error',
    labelKey: 'treatmentPlanPage.teethStatus.danger'
  }
];

const STATUS_ACTIVE_CLASSES: Record<StatusTone, string> = {
  warning: 'bg-warning text-warning-foreground',
  error: 'bg-error text-error-foreground'
};
const STATUS_INACTIVE_CLASSES: Record<StatusTone, string> = {
  warning:
    'bg-background-base text-text-secondary hover:text-warning hover:bg-warning/10',
  error:
    'bg-background-base text-text-secondary hover:text-error hover:bg-error/10'
};

function TeethSelectorSheet(props: TeethSelectorSheetProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const [focusedTooth, setFocusedTooth] = useState<number | null>(null);

  const teethData = (tp.form.watch(`visits.${props.visitIndex}.teethData`) ??
    {}) as Record<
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
      // Deselect tooth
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
              {STATUS_OPTIONS.map((option, idx) => {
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
                        ? STATUS_ACTIVE_CLASSES[option.tone]
                        : STATUS_INACTIVE_CLASSES[option.tone]
                    )}
                  >
                    {t(option.labelKey)}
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
              disabled={
                !hasFocus ||
                !focusedToothData?.status ||
                focusedToothData.status === 'healthy'
              }
            />
          </div>
          <div className="flex justify-end pt-2">
            <Button
              type="button"
              onClick={() => props.onOpenChange(false)}
            >
              {t('common.save')}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
