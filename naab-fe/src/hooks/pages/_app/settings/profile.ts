import { useCallback, useEffect, useRef, useState } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { queries as settingsQueries } from '@/lib/convex/data/settings';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { usePermissions } from '@/hooks/common/permissions';
import { useUserAvatarUpload } from '@/hooks/pages/_app/settings/avatar-upload';
import { useEditNameDialog } from '@/hooks/pages/_app/settings/edit-name-dialog';
import { usePasswordDialog } from '@/hooks/pages/_app/settings/password-dialog';
import {
  buildProfileCopyAction,
  canCopyProfileBackendVersion,
  formatProfileUserIdDisplay,
  resolveAppVersionsDisplayValue,
  resolveBackendVersionDisplayValue,
  resolvePasswordActionLabel
} from '@/hooks/pages/_app/settings/profile.logic';
import { writeClipboardText } from '@/utils/common/clipboard';
import { CURRENT_APP_VERSION } from '@/utils/core/loaders/app-version';

export type ProfileHook = ReturnType<typeof useProfile>;

const FRONTEND_VERSION_DISPLAY = `fe-${CURRENT_APP_VERSION}`;

export function useProfile() {
  const { t } = useTranslation();
  const [isIdCopied, setIsIdCopied] = useState(false);
  const [isEmailCopied, setIsEmailCopied] = useState(false);
  const [isBackendVersionCopied, setIsBackendVersionCopied] = useState(false);
  const copyIdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyEmailTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const copyBackendVersionTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const currentUserQuery = authHooks.useGetCurrentUser();
  const currentUser = currentUserQuery.data;
  const backendVersion = useQuery({
    ...settingsQueries.backendVersion(undefined, !!currentUser)
  });
  const backendVersionStatus = !currentUser
    ? 'waiting-for-user'
    : backendVersion.isPending
      ? 'loading'
      : backendVersion.isError
        ? 'error'
        : backendVersion.data?.version
          ? 'ready'
          : 'missing';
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
  const hasPassword = listAccounts
    ? listAccounts.some(
        (account) =>
          account.providerId === 'password' ||
          account.providerId === 'credential'
      )
    : true;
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

  useEffect(() => {
    return () => {
      if (copyIdTimeoutRef.current) {
        clearTimeout(copyIdTimeoutRef.current);
      }
      if (copyEmailTimeoutRef.current) {
        clearTimeout(copyEmailTimeoutRef.current);
      }
      if (copyBackendVersionTimeoutRef.current) {
        clearTimeout(copyBackendVersionTimeoutRef.current);
      }
    };
  }, []);

  const handleCopyId = useCallback(() => {
    if (profileData.id) {
      void writeClipboardText(profileData.id).then((didCopy) => {
        if (!didCopy) return;
        toast.success(t('settings.profile.idCopied'));
        setIsIdCopied(true);
        if (copyIdTimeoutRef.current) {
          clearTimeout(copyIdTimeoutRef.current);
        }
        copyIdTimeoutRef.current = setTimeout(() => {
          setIsIdCopied(false);
        }, COPY_FEEDBACK_MS);
      });
    }
  }, [profileData.id, t]);

  const handleCopyEmail = useCallback(() => {
    if (profileData.email) {
      void writeClipboardText(profileData.email).then((didCopy) => {
        if (!didCopy) return;
        toast.success(t('settings.profile.emailCopied'));
        setIsEmailCopied(true);
        if (copyEmailTimeoutRef.current) {
          clearTimeout(copyEmailTimeoutRef.current);
        }
        copyEmailTimeoutRef.current = setTimeout(() => {
          setIsEmailCopied(false);
        }, COPY_FEEDBACK_MS);
      });
    }
  }, [profileData.email, t]);

  const backendVersionStr = backendVersion.data?.version ?? null;
  const appVersionsStr = backendVersionStr
    ? `${FRONTEND_VERSION_DISPLAY}|${backendVersionStr}`
    : FRONTEND_VERSION_DISPLAY;
  const handleCopyBackendVersion = useCallback(() => {
    if (appVersionsStr) {
      void writeClipboardText(appVersionsStr).then((didCopy) => {
        if (!didCopy) return;
        toast.success(t('settings.profile.backendVersionCopied'));
        setIsBackendVersionCopied(true);
        if (copyBackendVersionTimeoutRef.current) {
          clearTimeout(copyBackendVersionTimeoutRef.current);
        }
        copyBackendVersionTimeoutRef.current = setTimeout(() => {
          setIsBackendVersionCopied(false);
        }, COPY_FEEDBACK_MS);
      });
    }
  }, [appVersionsStr, t]);

  const handleOpenPasswordDialog = useCallback(() => {
    if (!profileData.email) {
      return;
    }
    passwordDialog.openDialog();
  }, [profileData.email, passwordDialog]);

  const backendVersionDisplayValue = resolveBackendVersionDisplayValue(
    backendVersionStatus,
    backendVersionStr,
    t
  );
  const appVersionsDisplayValue = resolveAppVersionsDisplayValue(
    FRONTEND_VERSION_DISPLAY,
    backendVersionDisplayValue
  );
  const passwordActionLabel = resolvePasswordActionLabel(
    isPasswordStatusLoading,
    hasPassword,
    t
  );
  const roleLabel = t(
    `settings.profile.roles.${profileData.role}` as never
  );
  const userIdDisplay = formatProfileUserIdDisplay(profileData.id);
  const copyLabel = t('settings.profile.copy');
  const copyIdAction = buildProfileCopyAction({
    label: copyLabel,
    onClick: handleCopyId,
    isCopied: isIdCopied
  });
  const copyEmailAction = profileData.email
    ? buildProfileCopyAction({
        label: copyLabel,
        onClick: handleCopyEmail,
        isCopied: isEmailCopied
      })
    : undefined;
  const copyBackendVersionAction = canCopyProfileBackendVersion(
    backendVersionStatus,
    backendVersionStr
  )
    ? buildProfileCopyAction({
        label: copyLabel,
        onClick: handleCopyBackendVersion,
        isCopied: isBackendVersionCopied
      })
    : undefined;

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
    isIdCopied,
    isEmailCopied,
    isBackendVersionCopied,
    handleCopyId,
    handleCopyEmail,
    handleCopyBackendVersion,
    handleEditName: editNameDialog.openDialog,
    handleOpenPasswordDialog,
    roleLabel,
    userIdDisplay,
    appVersionsDisplayValue,
    passwordActionLabel,
    copyIdAction,
    copyEmailAction,
    copyBackendVersionAction
  };
}
