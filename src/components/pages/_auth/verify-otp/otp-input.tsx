import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { FormControl, FormField, FormItem } from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';

interface OtpInputProps {
  verifyOtp: VerifyOtpHook;
}

export function OtpInput(props: OtpInputProps) {
  const verifyOtp = props.verifyOtp;

  return (
    <FormField
      control={verifyOtp.form.control}
      name="code"
      render={({ field }) => (
        <FormItem className="flex w-full flex-col items-center gap-y-3 py-1 px-1">
          <FormControl>
            <InputOTP
              ref={(element) => {
                verifyOtp.inputRef.current = element;
                field.ref(element);
              }}
              value={field.value ?? ''}
              onChange={(value) => {
                field.onChange(value);
              }}
              onComplete={() => {
                verifyOtp.onSubmit();
              }}
              onBlur={field.onBlur}
              maxLength={verifyOtp.otpLength}
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern={REGEXP_ONLY_DIGITS}
            >
              <InputOTPGroup spacing="roomy">
                {Array.from({ length: verifyOtp.otpLength }).map((_, index) => (
                  <InputOTPSlot key={index} index={index} size="xl" />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </FormControl>
        </FormItem>
      )}
    />
  );
}
