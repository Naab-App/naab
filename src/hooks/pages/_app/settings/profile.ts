import { useCallback, useEffect, useRef, useState } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { usePermissions } from '@/hooks/common/permissions';
import { useUserAvatarUpload } from '@/hooks/pages/_app/settings/avatar-upload';
import { useDeleteAccountDialog } from '@/hooks/pages/_app/settings/delete-account-dialog';
import { useEditNameDialog } from '@/hooks/pages/_app/settings/edit-name-dialog';
import { usePasswordDialog } from '@/hooks/pages/_app/settings/password-dialog';
import { writeClipboardText } from '@/utils/common/clipboard';

export type ProfileHook = ReturnType<typeof useProfile>;

export function useProfile() {
  const { t } = useTranslation();
  const [isIdCopied, setIsIdCopied] = useState(false);
  const [isEmailCopied, setIsEmailCopied] = useState(false);
  const copyIdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyEmailTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const currentUserQuery = authHooks.useGetCurrentUser();
  const currentUser = currentUserQuery.data;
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
  const deleteAccountDialog = useDeleteAccountDialog();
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
    deleteAccountDialog,
    passwordDialog,
    hasPassword,
    isPasswordStatusLoading,
    isIdCopied,
    isEmailCopied,
    handleCopyId,
    handleCopyEmail,
    handleEditName: editNameDialog.openDialog,
    handleDeleteAccount: deleteAccountDialog.openDialog,
    handleOpenPasswordDialog
  };
}
