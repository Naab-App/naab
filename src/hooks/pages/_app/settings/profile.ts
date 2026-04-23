import { useCallback, useEffect, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useTranslation } from 'react-i18next';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { usePermissions } from '@/hooks/common/permissions';
import { useUserAvatarUpload } from '@/hooks/pages/_app/settings/avatar-upload';
import { useDeleteAccountDialog } from '@/hooks/pages/_app/settings/delete-account-dialog';
import { useEditNameDialog } from '@/hooks/pages/_app/settings/edit-name-dialog';
import { usePasswordDialog } from '@/hooks/pages/_app/settings/password-dialog';
import { useTwoFactorDialog } from '@/hooks/pages/_app/settings/two-factor-dialog';

export type ProfileHook = ReturnType<typeof useProfile>;

export function useProfile() {
  const { t } = useTranslation();
  const [isIdCopied, setIsIdCopied] = useState(false);
  const [isEmailCopied, setIsEmailCopied] = useState(false);
  const copyIdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyEmailTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const currentUser = useConvexQuery(
    convexApi.users.getCurrentUser,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const permissions = usePermissions();
  const listAccounts = useConvexQuery(
    convexApi.users.listCurrentUserAuthAccounts,
    convexAuthedQuerySkip || !currentUser ? 'skip' : {}
  );
  const profileData = {
    id: currentUser?._id ?? '',
    name: currentUser?.name ?? '',
    email: currentUser?.email ?? '',
    image: currentUser?.image ?? null,
    emailVerified: Boolean(currentUser?.emailVerificationTime),
    twoFactorEnabled:
      (currentUser as { twoFactorEnabled?: boolean } | null)
        ?.twoFactorEnabled ?? false,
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
  const isPasswordStatusLoading =
    Boolean(currentUser) && listAccounts === undefined;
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
  const twoFactorDialog = useTwoFactorDialog({
    email: profileData.email,
    isEnabled: profileData.twoFactorEnabled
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
      navigator.clipboard.writeText(profileData.id);
      toast.success(t('settings.profile.idCopied'));
      setIsIdCopied(true);
      if (copyIdTimeoutRef.current) {
        clearTimeout(copyIdTimeoutRef.current);
      }
      copyIdTimeoutRef.current = setTimeout(() => {
        setIsIdCopied(false);
      }, COPY_FEEDBACK_MS);
    }
  }, [profileData.id, t]);

  const handleCopyEmail = useCallback(() => {
    if (profileData.email) {
      navigator.clipboard.writeText(profileData.email);
      toast.success(t('settings.profile.emailCopied'));
      setIsEmailCopied(true);
      if (copyEmailTimeoutRef.current) {
        clearTimeout(copyEmailTimeoutRef.current);
      }
      copyEmailTimeoutRef.current = setTimeout(() => {
        setIsEmailCopied(false);
      }, COPY_FEEDBACK_MS);
    }
  }, [profileData.email, t]);

  const handleOpenPasswordDialog = useCallback(() => {
    if (!profileData.email) {
      return;
    }
    passwordDialog.openDialog();
  }, [profileData.email, passwordDialog]);
  const handleOpenTwoFactorDialog = useCallback(() => {
    if (!hasPassword && !isPasswordStatusLoading) {
      toast.error(t('settings.twoFactor.passwordRequired'));

      return;
    }
    twoFactorDialog.openDialog();
  }, [hasPassword, isPasswordStatusLoading, t, twoFactorDialog]);

  return {
    profileData,
    avatarUpload,
    editNameDialog,
    deleteAccountDialog,
    passwordDialog,
    twoFactorDialog,
    hasPassword,
    isPasswordStatusLoading,
    isIdCopied,
    isEmailCopied,
    handleCopyId,
    handleCopyEmail,
    handleEditName: editNameDialog.openDialog,
    handleDeleteAccount: deleteAccountDialog.openDialog,
    handleOpenPasswordDialog,
    handleOpenTwoFactorDialog
  };
}
