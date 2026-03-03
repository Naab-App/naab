import type { ReactNode } from 'react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  type ProfileRowAction,
  ProfileRowActionButton
} from '@/components/pages/_app/settings/tab-profile/profile-row-action-button';

interface ProfileRowProps {
  label: string;
  value: ReactNode;
  action?: ProfileRowAction;
}

export function ProfileRow(props: ProfileRowProps) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 py-3 md:py-4 border-b border-border-default last:border-b-0 overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
        <span className="shrink-0 text-xs md:text-sm text-text-secondary">
          {props.label}
        </span>
        {typeof props.value === 'string' || typeof props.value === 'number' ? (
          <TruncateText className="w-full min-w-0 max-w-full text-sm md:text-base text-text-primary">
            {String(props.value)}
          </TruncateText>
        ) : (
          <div className="min-w-0 overflow-hidden text-sm md:text-base text-text-primary">
            {props.value}
          </div>
        )}
      </div>
      {props.action && <ProfileRowActionButton action={props.action} />}
    </div>
  );
}
