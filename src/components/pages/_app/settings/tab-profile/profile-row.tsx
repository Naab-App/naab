import type { ReactNode } from 'react';

import { Button, type ButtonProps } from '@/components/ui/button';

interface ProfileRowProps {
  label: string;
  value: ReactNode;
  action?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    variant?: ButtonProps['variant'];
  };
}

export function ProfileRow(props: ProfileRowProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-2.5 md:py-4 border-b border-border-default last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-x-8">
        <span className="text-xs md:text-sm text-text-secondary sm:min-w-32">
          {props.label}
        </span>
        <div className="text-xs md:text-sm text-text-primary">{props.value}</div>
      </div>
      {props.action && (
        <Button
          variant={props.action.variant ?? 'outline'}
          size="lg"
          className="h-8 md:h-10 text-xs md:text-sm self-end sm:self-auto"
          onClick={props.action.onClick}
          disabled={props.action.disabled}
        >
          {props.action.label}
        </Button>
      )}
    </div>
  );
}
