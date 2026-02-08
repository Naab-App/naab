import type { ReactNode } from 'react';

import { TruncateText } from '@/components/common';
import { Button, type ButtonProps, buttonVariants } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

interface ProfileRowAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  disabledReason?: string | null;
  variant?: ButtonProps['variant'];
}

interface ProfileRowProps {
  label: string;
  value: ReactNode;
  action?: ProfileRowAction;
}

function ActionButton(props: { action: ProfileRowAction }) {
  const isDisabledWithReason =
    props.action.disabled && !!props.action.disabledReason;

  if (isDisabledWithReason) {
    return (
      <Tooltip>
        <TooltipTrigger
          className={cn(
            buttonVariants({
              variant: props.action.variant ?? 'outline',
              size: 'sm',
              disabled: true
            }),
            'h-9 md:h-10 text-sm shrink-0 px-3 md:px-6 cursor-not-allowed pointer-events-auto'
          )}
        >
          {props.action.label}
        </TooltipTrigger>
        <TooltipContent variant="error" className="max-w-xs">
          {props.action.disabledReason}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      variant={props.action.variant ?? 'outline'}
      size="sm"
      className="h-9 md:h-10 text-sm shrink-0 px-3 md:px-6"
      onClick={props.action.onClick}
      disabled={props.action.disabled}
      loading={props.action.loading}
    >
      {props.action.label}
    </Button>
  );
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
      {props.action && <ActionButton action={props.action} />}
    </div>
  );
}
