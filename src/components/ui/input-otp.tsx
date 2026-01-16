import * as React from 'react';

import { MinusIcon } from '@phosphor-icons/react';
import { OTPInput, OTPInputContext } from 'input-otp';

import { cn } from '@/utils/common';

function InputOTP({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<typeof OTPInput> & {
  containerClassName?: string;
}) {
  return (
    <div dir="ltr" className="w-full">
      <OTPInput
        data-slot="input-otp"
        containerClassName={cn(
          'flex items-center gap-x-3 has-disabled:opacity-50',
          containerClassName
        )}
        className={cn('disabled:cursor-not-allowed', className)}
        {...props}
      />
    </div>
  );
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="input-otp-group"
      className={cn('flex items-center justify-between w-full', className)}
      {...props}
    />
  );
}

function InputOTPSlot({
  index,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  index: number;
}) {
  const inputOTPContext = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {};

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(
        'relative flex h-10 w-10 items-center justify-center rounded-lg border border-border-default bg-background-base text-base font-medium text-text-primary transition-all duration-150 outline-none shadow-xs data-[active=true]:border-border-dark data-[active=true]:shadow-[0_0_0_4px_rgba(10,10,10,0.05)] aria-invalid:border-error data-[active=true]:aria-invalid:shadow-[0_0_0_4px_rgba(239,68,68,0.15)]',
        className
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-caret-blink bg-text-primary" />
        </div>
      )}
    </div>
  );
}

function InputOTPSeparator({ ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="input-otp-separator" role="separator" {...props}>
      <MinusIcon className="text-text-secondary" weight="regular" />
    </div>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
