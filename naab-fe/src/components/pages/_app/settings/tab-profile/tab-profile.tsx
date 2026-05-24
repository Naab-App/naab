import { useTranslation } from 'react-i18next';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { ProfileAvatar } from '@/components/pages/_app/settings/tab-profile/profile-avatar';
import { ProfileRow } from '@/components/pages/_app/settings/tab-profile/profile-row';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';

interface TabProfileProps {
  profile: ProfileHook;
}

export function TabProfile(props: TabProfileProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col">
      <ProfileAvatar profile={props.profile} />
      <ProfileRow
        label={t('settings.profile.fullName')}
        value={props.profile.profileData.name || '-'}
        action={{
          label: t('settings.profile.change'),
          onClick: props.profile.handleEditName
        }}
      />
      <ProfileRow
        label={t('settings.profile.userId')}
        value={
          <span className="font-mono text-xs bg-background-surface px-2 py-1 rounded">
            {props.profile.userIdDisplay}
          </span>
        }
        action={props.profile.copyIdAction}
      />
      <ProfileRow
        label={t('settings.profile.email')}
        value={props.profile.profileData.email || '-'}
        action={props.profile.copyEmailAction}
      />
      <ProfileRow
        label={t('settings.profile.backendVersion')}
        value={props.profile.appVersionsDisplayValue}
        action={props.profile.copyBackendVersionAction}
      />
      <ProfileRow
        label={t('settings.profile.role')}
        value={
          <span className="capitalize">{props.profile.roleLabel}</span>
        }
      />
      <SettingsDescriptionRow
        title={t('settings.password.label')}
        description={t('settings.password.description')}
        bordered
        action={{
          label: props.profile.passwordActionLabel,
          onClick: props.profile.handleOpenPasswordDialog,
          disabled: props.profile.isPasswordStatusLoading,
          variant: props.profile.hasPassword ? 'outline' : 'primary'
        }}
      />
    </div>
  );
}
