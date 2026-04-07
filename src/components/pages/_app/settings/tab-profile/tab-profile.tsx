import { useTranslation } from 'react-i18next';
import { DeleteAccountDialog } from '@/components/dialogts/pages/_app/settings/tab-profile/delete-account-dialog';
import { EditNameDialog } from '@/components/dialogts/pages/_app/settings/tab-profile/edit-name-dialog';
import { PasswordDialog } from '@/components/dialogts/pages/_app/settings/tab-profile/password-dialog';
// import { TwoFactorDialog } from '@/components/dialogts/pages/_app/settings/tab-profile/two-factor-dialog';
import { ProfileAvatar } from '@/components/pages/_app/settings/tab-profile/profile-avatar';
import { ProfileRow } from '@/components/pages/_app/settings/tab-profile/profile-row';
import { COPY_CONTROL_TRANSITION_CLASSNAME } from '@/constants/common/copy-control';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useAppUpdateStore } from '@/stores/app-update';

export function TabProfile() {
  const { t } = useTranslation();
  const profile = useProfile();
  const updateAvailable = useAppUpdateStore((s) => s.updateAvailable);
  const formatRole = (role: string) => {
    return t(`settings.profile.roles.${role}` as never);
  };
  const passwordActionLabel = profile.isPasswordStatusLoading
    ? t('settings.password.checking')
    : profile.hasPassword
      ? t('settings.password.changeAction')
      : t('settings.password.setAction');
  const passwordStatus = profile.isPasswordStatusLoading
    ? t('settings.password.checking')
    : profile.hasPassword
      ? t('settings.password.statusSet')
      : t('settings.password.statusNotSet');

  return (
    <div className="flex flex-col">
      <ProfileAvatar profile={profile} />
      {updateAvailable && (
        <ProfileRow
          label={t('settings.profile.appUpdate')}
          value={t('common.newVersionAvailable')}
          action={{
            label: t('common.refresh'),
            onClick: () => window.location.reload(),
            variant: 'primary'
          }}
        />
      )}
      <ProfileRow
        label={t('settings.profile.fullName')}
        value={profile.profileData.name || '-'}
        action={{
          label: t('settings.profile.change'),
          onClick: profile.handleEditName
        }}
      />
      <ProfileRow
        label={t('settings.profile.userId')}
        value={
          <span className="font-mono text-xs bg-background-surface px-2 py-1 rounded">
            {profile.profileData.id.slice(0, 8)}...
            {profile.profileData.id.slice(-4)}
          </span>
        }
        action={{
          label: t('settings.profile.copy'),
          onClick: profile.handleCopyId,
          variant: profile.isIdCopied ? 'success' : 'outline',
          className: COPY_CONTROL_TRANSITION_CLASSNAME
        }}
      />
      <ProfileRow
        label={t('settings.profile.invitationCode')}
        value={
          <span className="font-mono text-xs bg-background-surface px-2 py-1 rounded tracking-wider">
            {profile.profileData.invitationCode || '-'}
          </span>
        }
        action={
          profile.profileData.invitationCode
            ? {
                label: t('settings.profile.copy'),
                onClick: profile.handleCopyCode,
                variant: profile.isCodeCopied ? 'success' : 'outline',
                className: COPY_CONTROL_TRANSITION_CLASSNAME
              }
            : undefined
        }
      />
      <ProfileRow
        label={t('settings.profile.email')}
        value={profile.profileData.email}
      />
      <ProfileRow
        label={t('settings.profile.role')}
        value={
          <span className="capitalize">
            {formatRole(profile.profileData.role)}
          </span>
        }
      />
      <ProfileRow
        label={t('settings.password.label')}
        value={passwordStatus}
        action={{
          label: passwordActionLabel,
          onClick: profile.handleOpenPasswordDialog,
          disabled: profile.isPasswordStatusLoading,
          variant: profile.hasPassword ? 'outline' : 'primary'
        }}
      />
      {/* <ProfileRow
        label={t('settings.twoFactor.label')}
        value={
          profile.profileData.twoFactorEnabled
            ? t('settings.twoFactor.enabled')
            : t('settings.twoFactor.disabled')
        }
        action={{
          label: profile.profileData.twoFactorEnabled
            ? t('settings.twoFactor.disable')
            : t('settings.twoFactor.enable'),
          onClick: profile.handleOpenTwoFactorDialog,
          variant: profile.profileData.twoFactorEnabled ? 'outline' : 'primary'
        }}
      /> */}
      <ProfileRow
        label={t('settings.deleteAccount.label')}
        value={
          <span className="text-text-secondary text-sm">
            {t('settings.deleteAccount.description')}
          </span>
        }
        action={{
          label: t('settings.deleteAccount.action'),
          onClick: profile.handleDeleteAccount,
          variant: 'destructive'
        }}
      />
      <EditNameDialog profile={profile} />
      <DeleteAccountDialog profile={profile} />
      <PasswordDialog profile={profile} />
      {/* <TwoFactorDialog profile={profile} /> */}
    </div>
  );
}
