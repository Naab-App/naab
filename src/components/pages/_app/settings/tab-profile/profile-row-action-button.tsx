import { LimitedButton } from '@/components/common/limited-button';
import type { ButtonProps } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';

export interface ProfileRowAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  disabledReason?: string | null;
  variant?: ButtonProps['variant'];
  className?: string;
}

interface ProfileRowActionButtonProps {
  action: ProfileRowAction;
}

export function ProfileRowActionButton(props: ProfileRowActionButtonProps) {
  return (
    <LimitedButton
      variant={props.action.variant ?? 'outline'}
      size="sm"
      className={cn(
        'h-9 md:h-10 text-sm shrink-0 px-3 md:px-6',
        props.action.className
      )}
      onClick={props.action.onClick}
      disabled={props.action.disabled}
      loading={props.action.loading}
      disabledReason={props.action.disabledReason}
    >
      {props.action.label}
    </LimitedButton>
  );
}
