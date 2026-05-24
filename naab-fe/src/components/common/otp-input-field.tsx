import type { MutableRefObject } from 'react';
import { useOtpInputField } from '@/hooks/common/otp-input-field';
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
  otpGroupWidth?: 'full' | 'sm';
  size?: 'lg' | 'xl';
  autoFocus?: boolean;
  className?: string;
  gridClassName?: string;
  slotClassName?: string;
  'data-invalid'?: boolean | 'true' | 'false';
}

const OTP_GROUP_WIDTH_CLASS_NAMES = {
  full: 'mx-auto max-w-sm',
  sm: 'mx-auto max-w-sm'
} as const;

const OTP_SLOT_SIZE_CLASS_NAMES = {
  lg: 'text-xl sm:text-2xl',
  xl: 'text-2xl sm:text-3xl'
} as const;

function isOtpSlotReachable(index: number, otpSlots: string[]): boolean {
  const firstEmptyIndex = otpSlots.findIndex((slot) => !slot);

  return firstEmptyIndex === -1 || index <= firstEmptyIndex;
}

export function OtpInputField(props: OtpInputFieldProps) {
  const otp = useOtpInputField({
    field: props.field,
    fieldRef: props.fieldRef,
    inputRef: props.inputRef,
    otpLength: props.otpLength,
    onComplete: props.onComplete,
    disabled: props.isVerifying,
    autoFocus: props.autoFocus ?? true
  });
  const disabled = props.isVerifying;
  const otpGroupWidth = props.otpGroupWidth ?? 'full';
  const size = props.size ?? 'lg';

  return (
    <div
      data-slot="otp-input-field"
      data-disabled={disabled || undefined}
      data-invalid={isDataInvalid(props) || undefined}
      className={cn(
        'group/otp-input relative w-full data-[disabled=true]:opacity-70',
        props.className
      )}
    >
      <input
        ref={otp.setInputRef}
        name={props.field.name}
        value={otp.code}
        onBeforeInput={otp.onInputBeforeInput}
        onChange={otp.onInputChange}
        onKeyDown={otp.onInputKeyDown}
        onBlur={props.field.onBlur}
        type="text"
        maxLength={props.otpLength}
        autoComplete="one-time-code"
        inputMode="numeric"
        pattern="[0-9]*"
        disabled={disabled}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
      <div
        dir="ltr"
        className={cn(
          'grid w-full gap-3 sm:gap-4',
          OTP_GROUP_WIDTH_CLASS_NAMES[otpGroupWidth],
          props.gridClassName
        )}
        style={{
          gridTemplateColumns: `repeat(${props.otpLength}, minmax(0, 1fr))`
        }}
      >
        {otp.otpSlots.map((slot, index) => {
          const isActive = otp.activeOtpIndex === index;
          const isReachable = isOtpSlotReachable(index, otp.otpSlots);

          return (
            <button
              key={index}
              type="button"
              data-active={isActive || undefined}
              data-filled={slot ? true : undefined}
              data-reachable={isReachable || undefined}
              disabled={disabled || !isReachable}
              onPointerDown={(event) => otp.onSlotPointerDown(event, index)}
              className={cn(
                'flex aspect-square min-w-0 w-full appearance-none items-center justify-center rounded-lg border border-border-default bg-background-base p-0 font-semibold text-text-primary shadow-xs transition-all duration-150',
                OTP_SLOT_SIZE_CLASS_NAMES[size],
                isReachable && !disabled
                  ? 'cursor-pointer'
                  : 'cursor-default',
                slot
                  ? 'border-gray-200 bg-white'
                  : isActive
                    ? 'border-gray-300 bg-gray-100/70'
                    : 'text-text-tertiary',
                'group-data-[invalid=true]/otp-input:border-error group-data-[invalid=true]/otp-input:bg-error-bg group-data-[invalid=true]/otp-input:ring-error/10',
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
