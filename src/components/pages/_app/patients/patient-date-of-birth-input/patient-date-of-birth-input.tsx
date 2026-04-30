import { CalendarBlankIcon, CalendarDotsIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AgePickerDesktopContent } from '@/components/common/age-picker/age-picker-desktop-content';
import { YearPickerDesktopContent } from '@/components/common/age-picker/year-picker-desktop-content';
import {
  usePatientDateOfBirthInput
} from '@/hooks/pages/_app/patients/patient-date-of-birth-input';
import type { PatientFormSchema } from '@/schemas/pages/_app/patients/patient-dialog';
import type { UseFormReturn } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { IconButton } from '@/components/ui/icon-button';

interface PatientDateOfBirthInputProps {
  patientForm: UseFormReturn<PatientFormSchema>;
  monthDayPlaceholder: string;
  yearPlaceholder: string;
  disabled?: boolean;
  error?: boolean;
  forceTextStart?: boolean;
}

export function PatientDateOfBirthInput(props: PatientDateOfBirthInputProps) {
  const { t } = useTranslation();
  const dob = usePatientDateOfBirthInput({
    form: props.patientForm,
    error: props.error,
    disabled: props.disabled,
    forceTextStart: props.forceTextStart
  });

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
        <div ref={dob.monthDayTriggerRef} className="min-w-0">
          <Input
            className="min-w-0"
            placeholder={props.monthDayPlaceholder}
            preferredDir={props.forceTextStart ? 'ltr' : undefined}
            suffixIcon={
              <IconButton
                type="button"
                variant="ghost"
                size="iconXs"
                icon={CalendarBlankIcon}
                iconProps={{
                  className: 'size-4 text-text-tertiary',
                  weight: 'regular'
                }}
                tooltip={t('common.agePicker.openMonthDayPicker')}
                disabled={props.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  dob.openMonthDayPicker();
                }}
              />
            }
            {...dob.monthDayInputProps}
          />
        </div>
        <div ref={dob.yearTriggerRef} className="min-w-0">
          <Input
            className="min-w-0"
            placeholder={props.yearPlaceholder}
            preferredDir={props.forceTextStart ? 'ltr' : undefined}
            suffixIcon={
              <IconButton
                type="button"
                variant="ghost"
                size="iconXs"
                icon={CalendarDotsIcon}
                iconProps={{
                  className: 'size-4 text-text-tertiary',
                  weight: 'regular'
                }}
                tooltip={t('common.agePicker.openYearPicker')}
                disabled={props.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  dob.openYearPicker();
                }}
              />
            }
            {...dob.yearInputProps}
          />
        </div>
      </div>
      {dob.monthDayOverlay.isVisible && (
        <AgePickerDesktopContent
          open={dob.monthDayOpen}
          shouldAnimate={dob.monthDayOverlay.shouldAnimate}
          position={dob.monthDayOverlay.position}
          direction={dob.directionMonth}
          agePicker={dob.agePicker}
          pickerRef={dob.monthDayOverlay.pickerRef}
          handleBackdropClick={dob.handleCancelPicker}
          handleCancel={dob.handleCancelPicker}
          handleApply={dob.handleApplyMonthOverlay}
          handleAnimationEnd={dob.monthDayOverlay.handleAnimationEnd}
        />
      )}
      {dob.yearOverlay.isVisible && (
        <YearPickerDesktopContent
          open={dob.yearOpen}
          shouldAnimate={dob.yearOverlay.shouldAnimate}
          position={dob.yearOverlay.position}
          direction={dob.directionYear}
          agePicker={dob.agePicker}
          pickerRef={dob.yearOverlay.pickerRef}
          handleBackdropClick={dob.handleCancelPicker}
          handleCancel={dob.handleCancelPicker}
          handleApply={dob.handleApplyYearOverlay}
          handleAnimationEnd={dob.yearOverlay.handleAnimationEnd}
        />
      )}
    </>
  );
}
