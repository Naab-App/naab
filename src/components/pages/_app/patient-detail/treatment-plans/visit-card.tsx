import { useMemo, useRef, useState } from 'react';

import {
  CalendarIcon,
  CaretDownIcon,
  CaretUpIcon,
  ToothIcon,
  UserIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DateTimePicker } from '@/components/common/date-time-picker';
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
  TooltipTrigger
} from '@/components/ui/tooltip';
import { DialogStackNext } from '@/components/vendor/kibo-ui/dialog-stack';
import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import {
  cn,
  formatDurationHumanReadable,
  isTextTruncated
} from '@/utils/common';

const CARD_TITLE_MAX_WIDTH_COLLAPSED = 250;
const CARD_TITLE_MAX_WIDTH_EXPANDED = 250;
const CARD_TITLE_BASE_CLASSES = 'text-base font-medium text-text-primary';

type DentistOption = {
  id: string;
  userId: string;
  user?: { id: string; name: string } | null;
};

interface VisitCardProps {
  index: number;
  form: UseAddTreatmentPlanDialogHook['form'];
  onOpenTeethDialog: (visitIndex: number) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
  isNew?: boolean;
  dentists: DentistOption[];
  defaultDentistId: string;
  isDentistRole?: boolean;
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

export function VisitCard(props: VisitCardProps) {
  const { t, i18n } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDateTimePickerOpen, setIsDateTimePickerOpen] = useState(false);
  const dateTimePickerTriggerRef = useRef<HTMLButtonElement>(null);

  const visitTitle = props.form.watch(`visits.${props.index}.name`) ?? '';
  const description =
    props.form.watch(`visits.${props.index}.description`) ?? '';
  const duration = props.form.watch(`visits.${props.index}.duration`);
  const charCount = description.length;
  const teethData = (props.form.watch(`visits.${props.index}.teethData`) ??
    {}) as unknown as Record<
    string,
    { toothNumber: number; status?: string; comment?: string }
  >;
  const selectedTooth = useMemo(() => {
    const entries = Object.values(teethData);
    if (entries.length === 0) return null;
    return {
      number: entries[0].toothNumber,
      status: entries[0].status,
      comment: entries[0].comment
    };
  }, [teethData]);

  const durationInMinutes = duration
    ? DURATION_TO_MINUTES_MAP[duration]
    : undefined;

  const handleDateTimeChange = (date: Date | null) => {
    props.form.setValue(
      `visits.${props.index}.scheduledDateTime`,
      date ?? undefined,
      { shouldDirty: true }
    );
  };

  const handleDurationChange = (minutes: number) => {
    const key = MINUTES_TO_DURATION_MAP[minutes];
    if (key) {
      // @ts-expect-error - key is a valid duration string
      props.form.setValue(`visits.${props.index}.duration`, key, {
        shouldDirty: true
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
    ? t('patientDetail.treatmentPlanDialog.visitWithTitle', {
        number: props.index + 1,
        title: visitTitle
      })
    : t('patientDetail.treatmentPlanDialog.scheduledVisit', {
        number: props.index + 1
      });

  const currentMaxWidth = isCollapsed
    ? CARD_TITLE_MAX_WIDTH_COLLAPSED
    : CARD_TITLE_MAX_WIDTH_EXPANDED;

  const isTitleTruncated = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return isTextTruncated(cardTitle, CARD_TITLE_BASE_CLASSES, currentMaxWidth);
  }, [cardTitle, currentMaxWidth]);

  const handleHeaderClick = () => {
    setIsCollapsed((prev) => !prev);
  };

  const handleButtonClick = (e: React.MouseEvent, callback: () => void) => {
    e.stopPropagation();
    callback();
  };

  return (
    <div className="relative bg-background-base border rounded-xl shadow-xs w-full overflow-hidden">
      <div
        role="button"
        tabIndex={0}
        onClick={handleHeaderClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleHeaderClick();
          }
        }}
        className={cn(
          'flex items-center justify-between pe-3 ps-4 py-2.5 bg-background-table-header border-b border-b-border-subtle rounded-t-xl transition-colors duration-200 w-full overflow-hidden cursor-pointer select-none',
          props.isNew && 'bg-secondary-hover/60',
          isCollapsed && 'rounded-b-xl border-b-transparent'
        )}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          {isTitleTruncated ? (
            <Tooltip>
              <TooltipTrigger
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  CARD_TITLE_BASE_CLASSES,
                  'truncate block cursor-default max-w-[250px]'
                )}
              >
                {cardTitle}
              </TooltipTrigger>
              <TooltipContent>{cardTitle}</TooltipContent>
            </Tooltip>
          ) : (
            <span
              className={cn(
                CARD_TITLE_BASE_CLASSES,
                'truncate block max-w-[250px]'
              )}
            >
              {cardTitle}
            </span>
          )}
          {/* {durationLabel && (
            <span
              className={cn(
                'flex items-center gap-[3px] shrink-0 text-sm text-text-tertiary bg-background-base px-1.5 py-0.5 rounded-md border transition-opacity duration-300 ease-in-out',
                isCollapsed ? 'opacity-100' : 'opacity-0 pointer-events-none'
              )}
            >
              <ClockIcon size={14} weight="regular" />
              <span className="relative">{durationLabel}</span>
            </span>
          )} */}
        </div>
        <div className="flex items-center gap-x-2 shrink-0">
          <div className="flex gap-x-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="p-1 text-text-primary hover:bg-transparent active:bg-transparent"
              disabled={props.isFirst}
              onClick={(e) => handleButtonClick(e, props.onMoveUp)}
            >
              <CaretUpIcon
                size={16}
                weight="bold"
                className="text-text-tertiary"
              />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="p-1 text-text-primary hover:bg-transparent active:bg-transparent"
              disabled={props.isLast}
              onClick={(e) => handleButtonClick(e, props.onMoveDown)}
            >
              <CaretDownIcon
                size={16}
                weight="bold"
                className="text-text-tertiary"
              />
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="p-1 text-text-primary hover:bg-transparent active:bg-transparent"
            onClick={(e) => handleButtonClick(e, props.onRemove)}
          >
            <XIcon size={16} weight="regular" />
          </Button>
        </div>
      </div>
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-300 ease-in-out',
          isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
        )}
      >
        <div className="overflow-hidden">
          <div className="space-y-4 p-4">
            <FormField
              name={`visits.${props.index}.name`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('patientDetail.treatmentPlanDialog.visitTitle')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t(
                        'patientDetail.treatmentPlanDialog.visitTitlePlaceholder'
                      )}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name={`visits.${props.index}.description`}
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>
                      {t('patientDetail.treatmentPlanDialog.visitDescription')}
                    </FormLabel>
                    <span className="text-xs text-text-tertiary">
                      {charCount}/200
                    </span>
                  </div>
                  <FormControl>
                    <Textarea
                      placeholder={t(
                        'patientDetail.treatmentPlanDialog.visitDescriptionPlaceholder'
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
              name={`visits.${props.index}.scheduledDateTime`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('patientDetail.treatmentPlanDialog.visitDateTime')}
                  </FormLabel>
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
                      <span>
                        {field.value.toLocaleDateString(
                          i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                          {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                          }
                        )}
                        {', '}
                        {i18n.language === 'ar' ? 'الساعة' : 'at'}{' '}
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
                        {t(
                          'patientDetail.treatmentPlanDialog.visitDateTimePlaceholder'
                        )}
                      </span>
                    )}
                  </Button>
                  {field.value && durationDisplay && (
                    <button
                      type="button"
                      onClick={() => setIsDateTimePickerOpen(true)}
                      className="text-xs flex justify-start items-start font-semibold text-primary ms-2 -mt-1 cursor-pointer"
                    >
                      {i18n.language === 'ar' ? 'لمدة' : 'Duration:'}{' '}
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
                </FormItem>
              )}
            />
            <div className="flex flex-col gap-1">
              <DialogStackNext asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="lgp"
                  className="w-full justify-start text-sm font-normal px-3 gap-2"
                  onClick={() => props.onOpenTeethDialog(props.index)}
                >
                  <ToothIcon size={18} weight="regular" />
                  <span>
                    {selectedTooth !== null
                      ? t('patientDetail.treatmentPlanDialog.toothSelected', {
                          number: selectedTooth.number
                        })
                      : t('patientDetail.treatmentPlanDialog.noTeethMarked')}
                  </span>
                  {selectedTooth?.status && selectedTooth.status !== 'healthy' && (
                    <span
                      className={cn(
                        'text-xs px-1.5 py-0.5 rounded',
                        selectedTooth.status === 'warning' &&
                          'bg-warning/10 text-warning',
                        selectedTooth.status === 'danger' &&
                          'bg-error/10 text-error'
                      )}
                    >
                      {t(
                        `patientDetail.teethSchema.status.${selectedTooth.status}`
                      )}
                    </span>
                  )}
                </Button>
              </DialogStackNext>
              {selectedTooth?.comment && (
                <p className="text-xs text-text-tertiary truncate ps-1">
                  {selectedTooth.comment}
                </p>
              )}
            </div>
            <FormField
              name={`visits.${props.index}.price`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('patientDetail.treatmentPlanDialog.visitPrice')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      placeholder={t(
                        'patientDetail.treatmentPlanDialog.visitPricePlaceholder'
                      )}
                      prefixIcon={
                        <span className="text-text-tertiary text-[20px] leading-none font-medium">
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
            {!props.isDentistRole && (
              <FormField
                name={`visits.${props.index}.dentistId`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {t('patientDetail.treatmentPlanDialog.visitDoctor')}
                    </FormLabel>
                    <FormControl>
                      <Select
                        value={field.value || props.defaultDentistId}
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
                              placeholder={t(
                                'patientDetail.treatmentPlanDialog.visitDoctorPlaceholder'
                              )}
                            />
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          {props.dentists.map((dentist) => (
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
        </div>
      </div>
    </div>
  );
}
