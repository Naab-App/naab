import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useAgeInput } from '@/hooks/pages/_app/patients/age-input';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';
import { shouldSkipInputContainerFocus } from '@/utils/common/input-adornment';

interface AgeInputProps {
  value?: string | null;
  onChange?: (value: string | null) => void;
  onBlur?: () => void;
  disabled?: boolean;
  className?: string;
  name?: string;
  'data-invalid'?: boolean | 'true' | 'false';
}

const segmentInputClassName =
  'flex-1 min-w-0 bg-transparent text-center text-text-primary outline-none placeholder:text-text-tertiary disabled:cursor-not-allowed';

export const AgeInput = React.forwardRef<HTMLInputElement, AgeInputProps>(
  function AgeInput(props, ref) {
    const { t } = useTranslation();
    const ageInput = useAgeInput({
      value: props.value,
      onChange: props.onChange,
      onBlur: props.onBlur,
      externalRef: ref
    });

    const isInvalid = isDataInvalid(props);

    return (
      <div
        ref={ageInput.containerRef}
        data-slot="age-input"
        data-invalid={isInvalid || undefined}
        data-disabled={props.disabled || undefined}
        onBlur={ageInput.handleContainerBlur}
        onClick={(event) => {
          if (props.disabled) return;
          if (shouldSkipInputContainerFocus(event.target)) return;
          ageInput.focusFirstSegment();
        }}
        className={cn(
          'flex h-10 cursor-text items-center justify-start gap-1.5 rounded-lg border border-border-default bg-background-base px-3 transition-colors duration-150 placeholder:text-text-tertiary',
          'hover:border-primary hover:bg-secondary-hover',
          'focus-within:border-primary focus-within:hover:bg-background-base',
          'data-[invalid=true]:border-error/90 data-[invalid=true]:hover:border-error data-[invalid=true]:focus-within:border-error',
          'data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60',
          props.className
        )}
      >
        <input
          ref={ageInput.setDayRef}
          name={props.name}
          value={ageInput.segments.day}
          onChange={ageInput.handleSegmentChange('day')}
          onKeyDown={ageInput.handleSegmentKeyDown('day')}
          disabled={props.disabled}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          placeholder={t(
            'patients.patientDialog.dateOfBirthDayPlaceholder'
          )}
          className={segmentInputClassName}
        />
        <span className="select-none text-text-tertiary">/</span>
        <input
          ref={ageInput.monthRef}
          value={ageInput.segments.month}
          onChange={ageInput.handleSegmentChange('month')}
          onKeyDown={ageInput.handleSegmentKeyDown('month')}
          disabled={props.disabled}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          placeholder={t(
            'patients.patientDialog.dateOfBirthMonthPlaceholder'
          )}
          className={segmentInputClassName}
        />
        <span className="select-none text-text-tertiary">/</span>
        <input
          ref={ageInput.yearRef}
          value={ageInput.segments.year}
          onChange={ageInput.handleSegmentChange('year')}
          onKeyDown={ageInput.handleSegmentKeyDown('year')}
          disabled={props.disabled}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder={t(
            'patients.patientDialog.dateOfBirthYearPlaceholder'
          )}
          className={segmentInputClassName}
        />
      </div>
    );
  }
);

AgeInput.displayName = 'AgeInput';
