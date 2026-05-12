import type { ProfileRowAction } from '@/@types/pages/_app/settings/tab-profile/profile-row-action-button';
import { LimitedButton } from '@/components/common/limited-button';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

export type { ProfileRowAction } from '@/@types/pages/_app/settings/tab-profile/profile-row-action-button';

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
      <TruncateText className="text-inherit">{props.action.label}</TruncateText>
    </LimitedButton>
  );
}
