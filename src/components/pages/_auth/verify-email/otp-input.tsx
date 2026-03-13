import { useEffect } from 'react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { FormControl, FormField, FormItem } from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';
import type { VerifyEmailHook } from '@/hooks/pages/_auth/verify-email';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface OtpInputProps {
  verifyEmail: VerifyEmailHook;
}

export function OtpInput(props: OtpInputProps) {
  const verifyEmail = props.verifyEmail;
  useEffect(() => {
    if (!canAutoFocus()) {
      return;
    }

    const handleClick = () => {
      if (!verifyEmail.isVerifying) {
        verifyEmail.inputRef.current?.focus();
      }
    };
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, [verifyEmail.isVerifying, verifyEmail.inputRef]);

  return (
    <FormField
      control={verifyEmail.form.control}
      name="code"
      render={({ field }) => (
        <FormItem className="flex w-full flex-col items-center gap-y-3 py-1 px-1">
          <FormControl>
            <InputOTP
              ref={(element) => {
                verifyEmail.inputRef.current = element;
                field.ref(element);
              }}
              value={field.value ?? ''}
              onChange={(value) => {
                field.onChange(value);
              }}
              onComplete={() => {
                verifyEmail.onSubmit();
              }}
              onBlur={field.onBlur}
              maxLength={verifyEmail.otpLength}
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern={REGEXP_ONLY_DIGITS}
            >
              <InputOTPGroup spacing="roomy">
                {Array.from({ length: verifyEmail.otpLength }).map(
                  (_, index) => (
                    <InputOTPSlot key={index} index={index} size="xl" />
                  )
                )}
              </InputOTPGroup>
            </InputOTP>
          </FormControl>
        </FormItem>
      )}
    />
  );
}
