import type { ReactNode } from 'react';

import { TruncateText } from '@/components/common';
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
    <div className="flex items-center justify-between gap-3 py-3 md:py-4 border-b border-border-default last:border-b-0">
      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
        <span className="text-xs md:text-sm text-text-secondary">
          {props.label}
        </span>
        {typeof props.value === 'string' || typeof props.value === 'number' ? (
          <TruncateText className="text-sm md:text-base text-text-primary w-fit">
            {String(props.value)}
          </TruncateText>
        ) : (
          <div className="text-sm md:text-base text-text-primary w-fit">
            {props.value}
          </div>
        )}
      </div>
      {props.action && (
        <Button
          variant={props.action.variant ?? 'outline'}
          size="sm"
          className="h-9 md:h-10 text-sm shrink-0 px-3 md:px-6"
          onClick={props.action.onClick}
          disabled={props.action.disabled}
        >
          {props.action.label}
        </Button>
      )}
    </div>
  );
}
