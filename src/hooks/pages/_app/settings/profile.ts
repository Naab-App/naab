import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { useUserAvatarUpload } from '@/hooks/pages/_app/settings/avatar-upload';
import { useDeleteAccountDialog } from '@/hooks/pages/_app/settings/delete-account-dialog';
import { useEditNameDialog } from '@/hooks/pages/_app/settings/edit-name-dialog';
import { usePasswordDialog } from '@/hooks/pages/_app/settings/password-dialog';
import { useTwoFactorDialog } from '@/hooks/pages/_app/settings/two-factor-dialog';

export type ProfileHook = ReturnType<typeof useProfile>;

export function useProfile() {
  const { t } = useTranslation();
  const [isIdCopied, setIsIdCopied] = useState(false);
  const [isCodeCopied, setIsCodeCopied] = useState(false);
  const copyIdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyCodeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionQuery = useQuery(api.auth.queryOptions.session());
  const memberRoleQuery = api.clinics.hooks.useGetActiveClinicMemberRole();
  const user = sessionQuery.data?.data?.user;
  const listAccountsQuery = api.auth.hooks.useListAccounts({
    enabled: Boolean(user?.id)
  });
  const memberRole = memberRoleQuery.data?.role;
  const profileData = {
    id: user?.id ?? '',
    name: user?.name ?? '',
    email: user?.email ?? '',
    image: user?.image ?? null,
    emailVerified: user?.emailVerified ?? false,
    twoFactorEnabled:
      (user as { twoFactorEnabled?: boolean })?.twoFactorEnabled ?? false,
    invitationCode: (user as { invitationCode?: string })?.invitationCode ?? '',
    role: memberRole ?? 'member',
    createdAt: user?.createdAt ?? null
  };
  const hasPassword = listAccountsQuery.data
    ? listAccountsQuery.data.some(
        (account) => account.providerId === 'credential'
      )
    : true;
  const isPasswordStatusLoading =
    Boolean(user?.id) && listAccountsQuery.isPending;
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
      if (copyCodeTimeoutRef.current) {
        clearTimeout(copyCodeTimeoutRef.current);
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

  const handleCopyCode = useCallback(() => {
    if (profileData.invitationCode) {
      navigator.clipboard.writeText(profileData.invitationCode);
      toast.success(t('settings.profile.codeCopied'));
      setIsCodeCopied(true);
      if (copyCodeTimeoutRef.current) {
        clearTimeout(copyCodeTimeoutRef.current);
      }
      copyCodeTimeoutRef.current = setTimeout(() => {
        setIsCodeCopied(false);
      }, COPY_FEEDBACK_MS);
    }
  }, [profileData.invitationCode, t]);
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
    isCodeCopied,
    handleCopyId,
    handleCopyCode,
    handleEditName: editNameDialog.openDialog,
    handleDeleteAccount: deleteAccountDialog.openDialog,
    handleOpenPasswordDialog,
    handleOpenTwoFactorDialog
  };
}
