import { useCallback } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { queries as settingsQueries } from '@/lib/convex/data/settings';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useCopyToClipboardFeedback } from '@/hooks/common/copy-to-clipboard-feedback';
import { usePermissions } from '@/hooks/common/permissions';
import { useEditNameDialog } from '@/hooks/pages/_app/settings/edit-name-dialog';
import { usePasswordDialog } from '@/hooks/pages/_app/settings/password-dialog';
import {
  resolveBackendVersionStatus,
  resolveHasPasswordAccount
} from '@/hooks/pages/_app/settings/profile.logic';
import { useUserAvatarUpload } from '@/hooks/pages/_app/settings/avatar-upload';
import { CURRENT_APP_VERSION } from '@/utils/core/loaders/app-version';

export type ProfileHook = ReturnType<typeof useProfile>;

const FRONTEND_VERSION_DISPLAY = `fe-${CURRENT_APP_VERSION}`;

export function useProfile() {
  const { t } = useTranslation();
  const copyId = useCopyToClipboardFeedback(t('settings.profile.idCopied'));
  const copyEmail = useCopyToClipboardFeedback(t('settings.profile.emailCopied'));
  const copyBackendVersion = useCopyToClipboardFeedback(
    t('settings.profile.backendVersionCopied')
  );
  const currentUserQuery = authHooks.useGetCurrentUser();
  const currentUser = currentUserQuery.data;
  const backendVersion = useQuery({
    ...settingsQueries.backendVersion(undefined, !!currentUser)
  });
  const backendVersionStatus = resolveBackendVersionStatus({
    currentUser,
    backendVersionQuery: backendVersion
  });
  const permissions = usePermissions();
  const listAccountsQuery = authHooks.useGetCurrentUserAuthAccounts({
    enabled: !!currentUser
  });
  const listAccounts = listAccountsQuery.data;
  const profileData = {
    id: currentUser?._id ?? '',
    name: currentUser?.name ?? '',
    email: currentUser?.email ?? '',
    image: currentUser?.image ?? null,
    emailVerified: !!currentUser?.emailVerificationTime,
    role: permissions.role || 'member',
    createdAt: currentUser?._creationTime
      ? new Date(currentUser._creationTime).toISOString()
      : null
  };
  const hasPassword = resolveHasPasswordAccount(listAccounts);
  const isPasswordStatusLoading = !!currentUser && listAccountsQuery.isPending;
  const avatarUpload = useUserAvatarUpload({
    userId: profileData.id
  });
  const editNameDialog = useEditNameDialog({
    currentName: profileData.name
  });
  const passwordDialog = usePasswordDialog({
    email: profileData.email,
    hasPassword
  });

  const backendVersionStr = backendVersion.data?.version ?? null;
  const appVersionsStr = backendVersionStr
    ? `${FRONTEND_VERSION_DISPLAY}|${backendVersionStr}`
    : FRONTEND_VERSION_DISPLAY;

  const handleCopyId = useCallback(() => {
    copyId.copy(profileData.id);
  }, [copyId, profileData.id]);

  const handleCopyEmail = useCallback(() => {
    copyEmail.copy(profileData.email);
  }, [copyEmail, profileData.email]);

  const handleCopyBackendVersion = useCallback(() => {
    copyBackendVersion.copy(appVersionsStr);
  }, [appVersionsStr, copyBackendVersion]);

  const handleOpenPasswordDialog = useCallback(() => {
    if (!profileData.email) {
      return;
    }
    passwordDialog.openDialog();
  }, [profileData.email, passwordDialog]);

  return {
    profileData,
    avatarUpload,
    editNameDialog,
    passwordDialog,
    frontendVersion: FRONTEND_VERSION_DISPLAY,
    backendVersion: backendVersionStr,
    backendVersionStatus,
    isBackendVersionLoading: !!currentUser && backendVersion.isPending,
    hasPassword,
    isPasswordStatusLoading,
    isIdCopied: copyId.isCopied,
    isEmailCopied: copyEmail.isCopied,
    isBackendVersionCopied: copyBackendVersion.isCopied,
    handleCopyId,
    handleCopyEmail,
    handleCopyBackendVersion,
    handleEditName: editNameDialog.openDialog,
    handleOpenPasswordDialog
  };
}
