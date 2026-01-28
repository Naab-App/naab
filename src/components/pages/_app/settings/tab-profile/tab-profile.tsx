import {
  CheckCircleIcon,
  IdentificationBadgeIcon,
  LockKeyIcon,
  ShieldCheckIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DeleteAccountDialog } from './delete-account-dialog';
import { EditNameDialog } from './edit-name-dialog';
import { ProfileAvatar } from './profile-avatar';
import { ProfileRow } from './profile-row';
import { TwoFactorDialog } from './two-factor-dialog';
import { useProfile } from '@/hooks/pages/_app/settings/profile';

export function TabProfile() {
  const { t } = useTranslation();
  const profile = useProfile();
  const formatRole = (role: string) => {
    return t(`settings.profile.roles.${role}` as never, { defaultValue: role });
  };
  return (
    <div className="flex flex-col">
      <ProfileAvatar
        image={profile.profileData.image}
        name={profile.profileData.name}
        avatarUpload={profile.avatarUpload}
      />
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
          <div className="flex items-center gap-x-2">
            <IdentificationBadgeIcon
              className="size-4 text-primary"
              weight="duotone"
            />
            <span className="font-mono text-xs bg-background-surface px-2 py-1 rounded tracking-wider">
              {profile.profileData.invitationCode || '-'}
            </span>
          </div>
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
        value={
          <div className="flex items-center gap-x-2">
            <span>{profile.profileData.email}</span>
            {profile.profileData.emailVerified && (
              <CheckCircleIcon className="size-4 text-success" weight="fill" />
            )}
          </div>
        }
      />
      <ProfileRow
        label={t('settings.profile.role')}
        value={
          <div className="flex items-center gap-x-2">
            <ShieldCheckIcon className="size-4 text-primary" weight="duotone" />
            <span className="capitalize">
              {formatRole(profile.profileData.role)}
            </span>
          </div>
        }
      />
      <ProfileRow
        label={t('settings.twoFactor.label')}
        value={
          <div className="flex items-center gap-x-2">
            <LockKeyIcon
              className={`size-4 ${profile.profileData.twoFactorEnabled ? 'text-success' : 'text-text-tertiary'}`}
              weight="duotone"
            />
            <span className="text-sm">
              {profile.profileData.twoFactorEnabled
                ? t('settings.twoFactor.enabled')
                : t('settings.twoFactor.disabled')}
            </span>
          </div>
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
      <TwoFactorDialog
        isOpen={profile.isTwoFactorDialogOpen}
        onClose={profile.handleCloseTwoFactorDialog}
        email={profile.profileData.email}
        isEnabled={profile.profileData.twoFactorEnabled}
      />
    </div>
  );
}
