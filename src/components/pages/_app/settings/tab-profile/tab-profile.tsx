import { useTranslation } from 'react-i18next';

import { DeleteAccountDialog } from './delete-account-dialog';
import { EditNameDialog } from './edit-name-dialog';
import { PasswordDialog } from './password-dialog';
import { ProfileAvatar } from './profile-avatar';
import { ProfileRow } from './profile-row';
import { TwoFactorDialog } from './two-factor-dialog';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useAppUpdateStore } from '@/stores/app-update';

export function TabProfile() {
  const { t } = useTranslation();
  const profile = useProfile();
  const updateAvailable = useAppUpdateStore((s) => s.updateAvailable);
  const formatRole = (role: string) => {
    return t(`settings.profile.roles.${role}` as never, { defaultValue: role });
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
      <ProfileAvatar
        image={profile.profileData.image}
        name={profile.profileData.name}
        avatarUpload={profile.avatarUpload}
      />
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
          label: profile.isIdCopied
            ? t('settings.profile.copied')
            : t('settings.profile.copy'),
          onClick: profile.handleCopyId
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
                label: profile.isCodeCopied
                  ? t('settings.profile.copied')
                  : t('settings.profile.copy'),
                onClick: profile.handleCopyCode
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
          loading: profile.isSendingPasswordOtp,
          variant: profile.hasPassword ? 'outline' : 'primary'
        }}
      />
      <ProfileRow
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
      />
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
      <EditNameDialog
        isOpen={profile.isEditingName}
        onClose={profile.handleCloseEditName}
        currentName={profile.profileData.name}
      />
      <DeleteAccountDialog
        isOpen={profile.isDeletingAccount}
        onClose={profile.handleCloseDeleteAccount}
      />
      <PasswordDialog
        isOpen={profile.isPasswordDialogOpen}
        onClose={profile.handleClosePasswordDialog}
        email={profile.profileData.email}
        hasPassword={profile.hasPassword}
        skipInitialOtp
      />
      <TwoFactorDialog
        isOpen={profile.isTwoFactorDialogOpen}
        onClose={profile.handleCloseTwoFactorDialog}
        email={profile.profileData.email}
        isEnabled={profile.profileData.twoFactorEnabled}
      />
    </div>
  );
}
