import { useEffect } from 'react';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage
} from '@/components/ui/form';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

interface KeyboardOtpInputProps {
  verifyOtp: VerifyOtpHook;
}

export function KeyboardOtpInput(props: KeyboardOtpInputProps) {
  const verifyOtp = props.verifyOtp;

  useEffect(() => {
    if (!canAutoFocus()) {
      return;
    }

    const handleClick = () => {
      if (!verifyOtp.isVerifying) {
        verifyOtp.inputRef.current?.focus();
      }
    };

    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, [verifyOtp.inputRef, verifyOtp.isVerifying]);

  return (
    <FormField
      control={verifyOtp.form.control}
      name="code"
      render={({ field, fieldState }) => (
        <FormItem className="flex w-full flex-col items-center gap-y-3 px-1 py-1">
          <FormControl>
            <div
              data-slot="keyboard-otp-input"
              data-disabled={verifyOtp.isVerifying || undefined}
              data-invalid={fieldState.invalid || undefined}
              className="group/keyboard-otp relative w-full select-none data-[disabled=true]:opacity-70"
            >
              <input
                ref={(element) => {
                  verifyOtp.inputRef.current = element;
                  field.ref(element);
                }}
                name={field.name}
                value={field.value ?? ''}
                onChange={verifyOtp.onOtpInputChange}
                onBlur={field.onBlur}
                type="text"
                maxLength={verifyOtp.otpLength}
                autoFocus
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]*"
                disabled={verifyOtp.isVerifying}
                className="sr-only"
              />
              <div
                dir="ltr"
                className="grid w-full gap-2 sm:gap-3"
                style={{
                  gridTemplateColumns: `repeat(${verifyOtp.otpLength}, minmax(0, 1fr))`
                }}
              >
                {verifyOtp.otpSlots.map((slot, index) => {
                  const isActive = verifyOtp.activeOtpIndex === index;
                  const isReachable = verifyOtp.isOtpSlotReachable(index);

                  return (
                    <button
                      key={index}
                      type="button"
                      data-active={isActive || undefined}
                      data-filled={slot ? true : undefined}
                      data-reachable={isReachable || undefined}
                      disabled={verifyOtp.isVerifying || !isReachable}
                      onClick={() => verifyOtp.onOtpSlotClick(index)}
                      className={cn(
                        'flex aspect-square min-w-0 w-full appearance-none items-center justify-center rounded-lg border border-border-default bg-background-base p-0 text-3xl font-semibold text-text-primary shadow-xs transition-all duration-150 sm:text-4xl',
                        isReachable && !verifyOtp.isVerifying
                          ? 'cursor-pointer'
                          : 'cursor-default',
                        slot && 'border-gray-200 bg-white text-text-primary',
                        !slot && !isActive && 'text-text-tertiary',
                        isActive &&
                          'border-gray-300 bg-gray-100/70 text-text-primary',
                        'group-data-[invalid=true]/keyboard-otp:border-error group-data-[invalid=true]/keyboard-otp:bg-error-bg group-data-[invalid=true]/keyboard-otp:ring-error/10',
                        isActive &&
                          'group-data-[invalid=true]/keyboard-otp:border-error group-data-[invalid=true]/keyboard-otp:bg-error-bg'
                      )}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          </FormControl>
          <FormMessage className="text-center" />
        </FormItem>
      )}
    />
  );
}
