import { LimitedButton } from '@/components/common/limited-button';
import type { ButtonProps } from '@/components/ui/button';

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
  return (
    <LimitedButton
      variant={props.action.variant ?? 'outline'}
      size="sm"
      className="h-9 md:h-10 text-sm shrink-0 px-3 md:px-6"
      onClick={props.action.onClick}
      disabled={props.action.disabled}
      loading={props.action.loading}
      disabledReason={props.action.disabledReason}
    >
      {props.action.label}
    </LimitedButton>
  );
}
