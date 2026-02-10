import { useEffect } from 'react';

import { REGEXP_ONLY_DIGITS } from 'input-otp';

import { FormControl, FormItem } from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';
import type { VerifyEmailHook } from '@/hooks/pages/_auth';

interface OtpInputProps {
  verifyEmail: VerifyEmailHook;
}

export function OtpInput(props: OtpInputProps) {
  const verifyEmail = props.verifyEmail;
  useEffect(() => {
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
    <verifyEmail.form.Field name="code">
      {(field) => (
        <FormItem
          className="flex w-full flex-col items-center gap-y-3 py-1 px-1"
          errors={field.state.meta.errors}
        >
          <FormControl>
            <InputOTP
              ref={(element) => {
                verifyEmail.inputRef.current = element;
              }}
              value={(field.state.value as string) ?? ''}
              onChange={(value) => {
                field.handleChange(value);
              }}
              onComplete={() => {
                verifyEmail.form.handleSubmit();
              }}
              onBlur={field.handleBlur}
              maxLength={verifyEmail.otpLength}
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern={REGEXP_ONLY_DIGITS}
              containerClassName="flex w-full justify-center"
              className="text-text-primary"
            >
              <InputOTPGroup className="flex gap-x-4 !justify-center">
                {Array.from({ length: verifyEmail.otpLength }).map(
                  (_, index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border-default bg-background-surface text-2xl font-semibold text-text-primary shadow-xs transition-all duration-150 data-[active=true]:border-border-dark data-[active=true]:bg-background-base data-[active=true]:shadow-[0_0_0_4px_rgba(10,10,10,0.05)]"
                    />
                  )
                )}
              </InputOTPGroup>
            </InputOTP>
          </FormControl>
        </FormItem>
      )}
    </verifyEmail.form.Field>
  );
}
