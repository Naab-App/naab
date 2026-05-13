import type { MutableRefObject } from 'react';
import { useOtpInputField } from '@/hooks/common/otp-input-field';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';

interface OtpInputFieldProps {
  field: {
    value?: string;
    name: string;
    onChange: (value: string) => void;
    onBlur: () => void;
  };
  fieldRef: (element: HTMLInputElement | null) => void;
  inputRef: MutableRefObject<HTMLInputElement | null>;
  otpLength: number;
  onComplete: () => void;
  isVerifying: boolean;
  otpGroupWidth?: 'full' | 'sm' | 'ninety';
  size?: 'lg' | 'xl';
  autoFocus?: boolean;
  className?: string;
  gridClassName?: string;
  slotClassName?: string;
  'data-invalid'?: boolean | 'true' | 'false';
}

const otpGroupWidthClassNames = {
  full: 'mx-auto max-w-sm',
  sm: 'mx-auto max-w-sm',
  ninety: 'mx-auto w-11/12 max-w-sm'
};

const otpSlotSizeClassNames = {
  lg: 'text-xl sm:text-2xl',
  xl: 'text-2xl sm:text-3xl'
};

export function OtpInputField(props: OtpInputFieldProps) {
  const resolvedAutoFocus = resolveAutoFocus(props.autoFocus ?? true);
  const otpInputField = useOtpInputField({
    field: props.field,
    fieldRef: props.fieldRef,
    inputRef: props.inputRef,
    otpLength: props.otpLength,
    onComplete: props.onComplete,
    disabled: props.isVerifying,
    autoFocus: resolvedAutoFocus
  });
  const otpGroupWidth = props.otpGroupWidth ?? 'full';
  const size = props.size ?? 'lg';

  return (
    <div
      data-slot="otp-input-field"
      data-disabled={props.isVerifying || undefined}
      data-invalid={isDataInvalid(props) || undefined}
      className={cn(
        'group/otp-input relative w-full data-[disabled=true]:opacity-70',
        props.className
      )}
    >
      <input
        ref={otpInputField.setInputRef}
        name={props.field.name}
        value={otpInputField.code}
        onBeforeInput={otpInputField.onInputBeforeInput}
        onChange={otpInputField.onInputChange}
        onBlur={props.field.onBlur}
        type="text"
        maxLength={props.otpLength}
        autoFocus={resolvedAutoFocus}
        autoComplete="one-time-code"
        inputMode="numeric"
        pattern="[0-9]*"
        disabled={props.isVerifying}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
      <div
        dir="ltr"
        className={cn(
          'grid w-full gap-3 sm:gap-4',
          otpGroupWidthClassNames[otpGroupWidth],
          props.gridClassName
        )}
        style={{
          gridTemplateColumns: `repeat(${props.otpLength}, minmax(0, 1fr))`
        }}
      >
        {otpInputField.otpSlots.map((slot, index) => {
          const isActive = otpInputField.activeOtpIndex === index;
          const isReachable = otpInputField.isSlotReachable(index);

          return (
            <button
              key={index}
              type="button"
              data-active={isActive || undefined}
              data-filled={slot ? true : undefined}
              data-reachable={isReachable || undefined}
              disabled={props.isVerifying || !isReachable}
              onPointerDown={(event) =>
                otpInputField.onSlotPointerDown(event, index)
              }
              onClick={() => otpInputField.onSlotClick(index)}
              className={cn(
                'flex aspect-square min-w-0 w-full appearance-none items-center justify-center rounded-lg border border-border-default bg-background-base p-0 font-semibold text-text-primary shadow-xs transition-all duration-150',
                otpSlotSizeClassNames[size],
                isReachable && !props.isVerifying
                  ? 'cursor-pointer'
                  : 'cursor-default',
                slot && 'border-gray-200 bg-white text-text-primary',
                !slot && !isActive && 'text-text-tertiary',
                isActive && 'border-gray-300 bg-gray-100/70 text-text-primary',
                'group-data-[invalid=true]/otp-input:border-error group-data-[invalid=true]/otp-input:bg-error-bg group-data-[invalid=true]/otp-input:ring-error/10',
                isActive &&
                  'group-data-[invalid=true]/otp-input:border-error group-data-[invalid=true]/otp-input:bg-error-bg',
                props.slotClassName
              )}
            >
              {slot}
            </button>
          );
        })}
      </div>
    </div>
  );
}
