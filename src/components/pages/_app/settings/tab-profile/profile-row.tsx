import type { ReactNode } from 'react';
import { SettingsValueRow } from '@/components/pages/_app/settings/settings-row';
import type { ProfileRowAction } from '@/components/pages/_app/settings/tab-profile/profile-row-action-button';

interface ProfileRowProps {
  label: string;
  value: ReactNode;
  action?: ProfileRowAction;
}

export function ProfileRow(props: ProfileRowProps) {
  return (
    <SettingsValueRow
      label={props.label}
      value={props.value}
      action={props.action}
    />
  );
}
