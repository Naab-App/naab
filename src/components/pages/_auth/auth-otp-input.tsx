import { useEffect, type MutableRefObject } from 'react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import {
  type FieldValues,
  type Path,
  type UseFormReturn
} from 'react-hook-form';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage
} from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface AuthOtpInputProps<TFieldValues extends FieldValues> {
  form: UseFormReturn<TFieldValues>;
  inputRef: MutableRefObject<HTMLInputElement | null>;
  otpLength: number;
  onComplete: () => void;
  isSubmitting: boolean;
}

export function AuthOtpInput<TFieldValues extends FieldValues>(
  props: AuthOtpInputProps<TFieldValues>
) {
  useEffect(() => {
    if (!canAutoFocus()) {
      return;
    }

    const handleClick = () => {
      if (!props.isSubmitting) {
        props.inputRef.current?.focus();
      }
    };

    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('click', handleClick);
    };
  }, [props.inputRef, props.isSubmitting]);

  return (
    <FormField
      control={props.form.control}
      name={'code' as Path<TFieldValues>}
      render={({ field }) => (
        <FormItem className="flex w-full flex-col items-center gap-y-3 px-1 py-1">
          <FormControl>
            <InputOTP
              ref={(element) => {
                props.inputRef.current = element;
                field.ref(element);
              }}
              value={(field.value as string | undefined) ?? ''}
              onChange={(value) => {
                field.onChange(value);
              }}
              onComplete={props.onComplete}
              onBlur={field.onBlur}
              maxLength={props.otpLength}
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern={REGEXP_ONLY_DIGITS}
            >
              <InputOTPGroup spacing="roomy">
                {Array.from({ length: props.otpLength }).map((_, index) => (
                  <InputOTPSlot key={index} index={index} size="xl" />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </FormControl>
          <FormMessage className="text-center" />
        </FormItem>
      )}
    />
  );
}
