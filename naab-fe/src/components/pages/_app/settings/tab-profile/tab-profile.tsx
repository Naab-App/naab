import { useTranslation } from 'react-i18next';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { ProfileAvatar } from '@/components/pages/_app/settings/tab-profile/profile-avatar';
import { ProfileRow } from '@/components/pages/_app/settings/tab-profile/profile-row';
import { COPY_CONTROL_TRANSITION_CLASSNAME } from '@/constants/common/copy-control';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import { useAppUpdateStore } from '@/stores/app-update';
import {
  isAppCacheResetEnabled,
  resetAppCacheAndReload
} from '@/utils/core/app-cache-reset';
import { reloadAppToLatestVersion } from '@/utils/core/app-version';

interface TabProfileProps {
  profile: ProfileHook;
}

export function TabProfile(props: TabProfileProps) {
  const { t } = useTranslation();
  const updateAvailable = useAppUpdateStore((s) => s.updateAvailable);
  const isReloading = useAppUpdateStore((s) => s.isReloading);
  const showCacheResetRow = isAppCacheResetEnabled();
  const formatRole = (role: string) => {
    return t(`settings.profile.roles.${role}` as never);
  };
  const passwordActionLabel = props.profile.isPasswordStatusLoading
    ? t('settings.password.checking')
    : props.profile.hasPassword
      ? t('settings.password.changeAction')
      : t('settings.password.setAction');
  const backendVersionValue =
    props.profile.backendVersionStatus === 'ready' &&
    props.profile.backendVersion
      ? props.profile.backendVersion
      : props.profile.backendVersionStatus === 'loading'
        ? t('settings.profile.backendVersionLoading')
        : props.profile.backendVersionStatus === 'error'
          ? t('settings.profile.backendVersionError')
          : t('settings.profile.backendVersionUnavailable');
  const appVersionsValue = `${props.profile.frontendVersion}|${backendVersionValue}`;
  const canCopyBackendVersion =
    props.profile.backendVersionStatus === 'ready' &&
    !!props.profile.backendVersion;

  return (
    <div className="flex flex-col">
      <ProfileAvatar profile={props.profile} />
      {updateAvailable && (
        <ProfileRow
          label={t('settings.profile.appUpdate')}
          value={t('common.newVersionAvailable')}
          action={{
            label: t('common.refresh'),
            onClick: () => void reloadAppToLatestVersion(),
            variant: 'primary'
          }}
        />
      )}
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
            {props.profile.profileData.id.slice(0, 8)}...
            {props.profile.profileData.id.slice(-4)}
          </span>
        }
        action={{
          label: t('settings.profile.copy'),
          onClick: props.profile.handleCopyId,
          variant: props.profile.isIdCopied ? 'success' : 'outline',
          className: COPY_CONTROL_TRANSITION_CLASSNAME
        }}
      />
      <ProfileRow
        label={t('settings.profile.email')}
        value={props.profile.profileData.email || '-'}
        action={
          props.profile.profileData.email
            ? {
                label: t('settings.profile.copy'),
                onClick: props.profile.handleCopyEmail,
                variant: props.profile.isEmailCopied ? 'success' : 'outline',
                className: COPY_CONTROL_TRANSITION_CLASSNAME
              }
            : undefined
        }
      />
      <ProfileRow
        label={t('settings.profile.backendVersion')}
        value={appVersionsValue}
        action={
          canCopyBackendVersion
            ? {
                label: t('settings.profile.copy'),
                onClick: props.profile.handleCopyBackendVersion,
                variant: props.profile.isBackendVersionCopied
                  ? 'success'
                  : 'outline',
                className: COPY_CONTROL_TRANSITION_CLASSNAME
              }
            : undefined
        }
      />
      {showCacheResetRow && (
        <SettingsDescriptionRow
          title={t('settings.profile.cacheReset.label')}
          description={t('settings.profile.cacheReset.description')}
          bordered
          action={{
            label: isReloading
              ? t('settings.profile.cacheReset.reloading')
              : t('settings.profile.cacheReset.action'),
            onClick: () => void resetAppCacheAndReload(),
            disabled: isReloading,
            loading: isReloading,
            variant: 'outline'
          }}
        />
      )}
      <ProfileRow
        label={t('settings.profile.role')}
        value={
          <span className="capitalize">
            {formatRole(props.profile.profileData.role)}
          </span>
        }
      />
      <SettingsDescriptionRow
        title={t('settings.password.label')}
        description={t('settings.password.description')}
        bordered
        action={{
          label: passwordActionLabel,
          onClick: props.profile.handleOpenPasswordDialog,
          disabled: props.profile.isPasswordStatusLoading,
          variant: props.profile.hasPassword ? 'outline' : 'primary'
        }}
      />
      {/* <SettingsDescriptionRow
        title={t('settings.deleteAccount.label')}
        description={t('settings.deleteAccount.description')}
        bordered
        action={{
          label: t('settings.deleteAccount.action'),
          onClick: props.profile.handleDeleteAccount,
          variant: 'destructive'
        }}
      /> */}
    </div>
  );
}
