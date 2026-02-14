import type * as React from 'react';
import { cn } from '@/utils/common/cn';

type AlertVariant = 'default' | 'warning' | 'error' | 'success';

interface AlertProps extends React.ComponentProps<'div'> {
  variant?: AlertVariant;
}

const variantClasses: Record<AlertVariant, string> = {
  default: 'bg-background-surface border-border-default text-text-primary',
  warning: 'bg-warning/10 border-warning/30 text-warning',
  error: 'bg-error/10 border-error/30 text-error',
  success: 'bg-success/10 border-success/30 text-success'
};

function Alert(props: AlertProps) {
  const { className, variant = 'default', ...alertProps } = props;

  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-lg border p-4',
        variantClasses[variant],
        className
      )}
      {...alertProps}
    />
  );
}

function AlertTitle(props: React.ComponentProps<'h5'>) {
  const { className, ...titleProps } = props;

  return (
    <h5
      data-slot="alert-title"
      className={cn('font-medium leading-[1.5]', className)}
      {...titleProps}
    />
  );
}

function AlertDescription(props: React.ComponentProps<'div'>) {
  const { className, ...descriptionProps } = props;

  return (
    <div
      data-slot="alert-description"
      className={cn('text-sm opacity-90', className)}
      {...descriptionProps}
    />
  );
}

export { Alert, AlertTitle, AlertDescription };
