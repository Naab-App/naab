import type { ButtonProps } from '@/components/ui/button';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

export interface ProfileRowAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  disabledReason?: string | null;
  variant?: ButtonProps['variant'];
}

interface ProfileRowActionButtonProps {
  action: ProfileRowAction;
}

export function ProfileRowActionButton(props: ProfileRowActionButtonProps) {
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
