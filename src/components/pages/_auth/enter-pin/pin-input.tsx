import { REGEXP_ONLY_DIGITS } from 'input-otp';

import { FormControl, FormField, FormItem } from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';
import type { EnterPinHook } from '@/hooks/pages/_auth';

interface PinInputProps {
  enterPin: EnterPinHook;
}

export function PinInput(props: PinInputProps) {
  return (
    <FormField
      control={props.enterPin.form.control}
      name="pin"
      render={({ field }) => (
        <FormItem className="flex w-full flex-col items-center gap-y-4 rounded-3xl border border-border-subtle bg-background-surface px-6 py-8 shadow-sm">
          <FormControl>
            <InputOTP
              ref={(element) => {
                props.enterPin.inputRef.current = element;
                field.ref(element);
              }}
              value={field.value ?? ''}
              onChange={(value) => {
                field.onChange(value);
              }}
              onBlur={field.onBlur}
              maxLength={props.enterPin.pinLength}
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern={REGEXP_ONLY_DIGITS}
              containerClassName="flex w-full justify-center"
              className="text-text-primary"
            >
              <InputOTPGroup className="flex gap-x-3">
                {Array.from({ length: props.enterPin.pinLength }).map(
                  (_, index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border-default bg-background-base text-2xl font-semibold text-text-primary shadow-xs transition-all duration-150 data-[active=true]:border-border-dark data-[active=true]:bg-background-surface data-[active=true]:shadow-[0_0_0_4px_rgba(10,10,10,0.05)]"
                    />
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
