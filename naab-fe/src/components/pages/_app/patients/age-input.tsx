import { Fragment, forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AgeInputSegment } from '@/components/pages/_app/patients/age-input-segment';
import { useAgeInput } from '@/hooks/pages/_app/patients/age-input';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';

interface AgeInputProps {
  value?: string | null;
  onChange?: (value: string | null) => void;
  onBlur?: () => void;
  disabled?: boolean;
  className?: string;
  name?: string;
  'data-invalid'?: boolean | 'true' | 'false';
}

const AGE_INPUT_SEGMENT_CONFIG = [
  {
    key: 'day',
    maxLength: 2,
    placeholderKey: 'patients.patientDialog.dateOfBirthDayPlaceholder',
    carriesFieldName: true
  },
  {
    key: 'month',
    maxLength: 2,
    placeholderKey: 'patients.patientDialog.dateOfBirthMonthPlaceholder',
    carriesFieldName: false
  },
  {
    key: 'year',
    maxLength: 4,
    placeholderKey: 'patients.patientDialog.dateOfBirthYearPlaceholder',
    carriesFieldName: false
  }
] as const;

export const AgeInput = forwardRef<HTMLInputElement, AgeInputProps>(
  function AgeInput(props, ref) {
    const { t } = useTranslation();
    const ageInput = useAgeInput({
      value: props.value,
      onChange: props.onChange,
      onBlur: props.onBlur,
      externalRef: ref,
      disabled: props.disabled
    });

    const isInvalid = isDataInvalid(props);

    return (
      <div
        ref={ageInput.containerRef}
        data-slot="age-input"
        data-invalid={isInvalid || undefined}
        data-disabled={props.disabled || undefined}
        onBlur={ageInput.handleContainerBlur}
        onClick={ageInput.handleContainerClick}
        className={cn(
          'flex h-10 cursor-text items-center justify-start gap-1.5 rounded-lg border border-border-default bg-background-base px-3 transition-colors duration-150 placeholder:text-text-tertiary',
          'hover:border-primary hover:bg-secondary-hover',
          'focus-within:border-primary focus-within:hover:bg-background-base',
          'data-[invalid=true]:border-error/90 data-[invalid=true]:hover:border-error data-[invalid=true]:focus-within:border-error',
          'data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60',
          props.className
        )}
      >
        {AGE_INPUT_SEGMENT_CONFIG.map((segment, index) => (
          <Fragment key={segment.key}>
            {index > 0 ? (
              <span className="select-none text-text-tertiary">/</span>
            ) : null}
            <AgeInputSegment
              segmentRef={ageInput.segmentRefs[segment.key]}
              name={segment.carriesFieldName ? props.name : undefined}
              value={ageInput.segments[segment.key]}
              onChange={ageInput.handleSegmentChange(segment.key)}
              onKeyDown={ageInput.handleSegmentKeyDown(segment.key)}
              disabled={props.disabled}
              maxLength={segment.maxLength}
              placeholder={t(segment.placeholderKey)}
            />
          </Fragment>
        ))}
      </div>
    );
  }
);

AgeInput.displayName = 'AgeInput';
