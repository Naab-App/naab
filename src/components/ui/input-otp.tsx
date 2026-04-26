import * as React from 'react';
import { MinusIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { OTPInput, OTPInputContext } from 'input-otp';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';

const inputOTPContainerVariants = cva(
  'flex w-full items-center justify-center has-disabled:opacity-50',
  {
    variants: {
      spacing: {
        default: 'gap-x-3',
        roomy: 'gap-x-4'
      }
    },
    defaultVariants: {
      spacing: 'default'
    }
  }
);

const inputOTPGroupVariants = cva('flex w-full items-center justify-center', {
  variants: {
    spacing: {
      default: 'gap-x-3',
      roomy: 'gap-x-4'
    },
    width: {
      default: '',
      ninety: 'w-[90%]',
      sm: 'max-w-sm'
    }
  },
  defaultVariants: {
    spacing: 'default',
    width: 'default'
  }
});

const inputOTPSlotVariants = cva(
  'relative flex items-center justify-center border border-border-default text-text-primary outline-none shadow-xs transition-all duration-150 data-[active=true]:border-border-dark data-[active=true]:shadow-[0_0_0_4px_rgba(10,10,10,0.05)] group-[[data-invalid]]:border-error group-[[data-invalid]]:data-[active=true]:shadow-[0_0_0_4px_rgba(239,68,68,0.15)]',
  {
    variants: {
      size: {
        default:
          'h-10 w-10 rounded-lg bg-background-base text-base font-medium',
        lg: 'h-12 w-12 rounded-xl bg-background-surface text-xl font-semibold',
        xl: 'h-14 w-14 rounded-2xl bg-background-surface text-2xl font-semibold'
      }
    },
    defaultVariants: {
      size: 'default'
    }
  }
);

type InputOTPContainerVariantProps = VariantProps<
  typeof inputOTPContainerVariants
>;
type InputOTPGroupVariantProps = VariantProps<typeof inputOTPGroupVariants>;
type InputOTPSlotVariantProps = VariantProps<typeof inputOTPSlotVariants>;

const InputOTP = React.forwardRef<
  React.ComponentRef<typeof OTPInput>,
  React.ComponentPropsWithoutRef<typeof OTPInput> & {
    containerClassName?: string;
    'data-invalid'?: boolean | 'true' | 'false';
  } & InputOTPContainerVariantProps
>((props, ref) => {
  const {
    className,
    containerClassName,
    spacing,
    autoFocus,
    'data-invalid': dataInvalid,
    ...otpProps
  } = props;
  const resolvedAutoFocus = autoFocus && canAutoFocus();

  return (
    <div
      dir="ltr"
      className="group w-full"
      data-invalid={isDataInvalid({ 'data-invalid': dataInvalid }) || undefined}
    >
      <OTPInput
        ref={ref}
        data-slot="input-otp"
        containerClassName={cn(
          inputOTPContainerVariants({ spacing }),
          containerClassName
        )}
        className={cn(
          'text-text-primary disabled:cursor-not-allowed',
          className
        )}
        {...otpProps}
        autoFocus={resolvedAutoFocus}
      />
    </div>
  );
});
InputOTP.displayName = 'InputOTP';

const InputOTPGroup = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & InputOTPGroupVariantProps
>(({ className, spacing, width, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="input-otp-group"
    className={cn(inputOTPGroupVariants({ spacing, width }), className)}
    {...props}
  />
));
InputOTPGroup.displayName = 'InputOTPGroup';

const InputOTPSlot = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'> & {
    index: number;
  } & InputOTPSlotVariantProps
>(({ index, className, size, ...props }, ref) => {
  const inputOTPContext = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {};

  return (
    <div
      ref={ref}
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(inputOTPSlotVariants({ size }), className)}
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
});
InputOTPSlot.displayName = 'InputOTPSlot';

const InputOTPSeparator = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>((props, ref) => (
  <div ref={ref} data-slot="input-otp-separator" role="separator" {...props}>
    <MinusIcon className="text-text-secondary" weight="regular" />
  </div>
));
InputOTPSeparator.displayName = 'InputOTPSeparator';

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
