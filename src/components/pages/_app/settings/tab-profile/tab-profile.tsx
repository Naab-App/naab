import {
  CheckCircleIcon,
  ClockIcon,
  ShieldCheckIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DeleteAccountDialog } from './delete-account-dialog';
import { EditNameDialog } from './edit-name-dialog';
import { ProfileAvatar } from './profile-avatar';
import { ProfileRow } from './profile-row';
import { Badge } from '@/components/ui/badge';
import { useProfile } from '@/hooks/pages/_app/settings/profile';

export function TabProfile() {
  const { t } = useTranslation();
  const profile = useProfile();
  const profileAvatarProps = {
    image: profile.profileData.image,
    name: profile.profileData.name,
    avatarUpload: profile.avatarUpload
  };

  const formatRole = (role: string) => {
    return t(`settings.profile.roles.${role}`, { defaultValue: role });
  };

  return (
    <div className="flex flex-col py-2 px-3 md:px-4">
      <ProfileAvatar props={profileAvatarProps} />
      <ProfileRow
        props={{
          label: t('settings.profile.fullName'),
          value: profile.profileData.name || '-',
          action: {
            label: t('settings.profile.change'),
            onClick: profile.handleEditName
          }
        }}
      />
      <ProfileRow
        props={{
          label: t('settings.profile.userId'),
          value: (
            <span className="font-mono text-xs bg-background-surface px-2 py-1 rounded">
              {profile.profileData.id.slice(0, 8)}...
              {profile.profileData.id.slice(-4)}
            </span>
          ),
          action: {
            label: t('settings.profile.copy'),
            onClick: profile.handleCopyId
          }
        }}
      />
      <ProfileRow
        props={{
          label: t('settings.profile.email'),
          value: (
            <div className="flex items-center gap-x-2">
              <span>{profile.profileData.email}</span>
              {profile.profileData.emailVerified && (
                <CheckCircleIcon
                  className="size-4 text-success"
                  weight="fill"
                />
              )}
            </div>
          )
        }}
      />
      <ProfileRow
        props={{
          label: t('settings.profile.role'),
          value: (
            <div className="flex items-center gap-x-2">
              <ShieldCheckIcon
                className="size-4 text-primary"
                weight="duotone"
              />
              <span className="capitalize">
                {formatRole(profile.profileData.role)}
              </span>
            </div>
          )
        }}
      />
      <EditNameDialog
        props={{
          isOpen: profile.isEditingName,
          onClose: profile.handleCloseEditName,
          currentName: profile.profileData.name
        }}
      />

      {/* <ProfileRow
        props={{
          label: t('settings.deleteAccount.label'),
          value: profile.hasPendingDeletion ? (
            <div className="flex flex-col gap-y-1">
              <div className="flex items-center gap-x-2">
                <Badge
                  variant="outline"
                  className="text-warning border-warning"
                >
                  <ClockIcon className="size-3 me-1" weight="fill" />
                  {t('settings.deleteAccount.pending.status')}
                </Badge>
              </div>
              <span className="text-text-tertiary text-xs">
                {t('settings.deleteAccount.pending.transferTo', {
                  email: profile.pendingDeletion?.newOwnerEmail
                })}
              </span>
            </div>
          ) : (
            <span className="text-text-secondary text-sm">
              {t('settings.deleteAccount.description')}
            </span>
          ),
          action: profile.hasPendingDeletion
            ? {
                label: t('settings.deleteAccount.pending.cancelAction'),
                onClick: profile.handleCancelPendingDeletion,
                disabled: profile.isCancellingDeletion
              }
            : {
                label: t('settings.deleteAccount.action'),
                onClick: profile.handleDeleteAccount
              }
        }}
      /> */}

      <DeleteAccountDialog
        props={{
          isOpen: profile.isDeletingAccount,
          onClose: profile.handleCloseDeleteAccount
        }}
      />
    </div>
  );
}
