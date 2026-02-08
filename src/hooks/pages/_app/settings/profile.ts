import { useCallback, useEffect, useRef, useState } from 'react';

import { api } from '@/api';
import { authClient } from '@/lib/auth-client';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { handleApiError } from '@/utils/common/handle-api-error';

import { useUserAvatarUpload } from './avatar-upload';

export type ProfileHook = ReturnType<typeof useProfile>;

export function useProfile() {
  const { t } = useTranslation();
  const [isEditingName, setIsEditingName] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isTwoFactorDialogOpen, setIsTwoFactorDialogOpen] = useState(false);
  const [isSendingPasswordOtp, setIsSendingPasswordOtp] = useState(false);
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
      }, 2000);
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
      }, 2000);
    }
  }, [profileData.invitationCode, t]);
  const handleEditName = useCallback(() => {
    setIsEditingName(true);
  }, []);
  const handleCloseEditName = useCallback(() => {
    setIsEditingName(false);
  }, []);
  const handleDeleteAccount = useCallback(() => {
    setIsDeletingAccount(true);
  }, []);
  const handleCloseDeleteAccount = useCallback(() => {
    setIsDeletingAccount(false);
  }, []);
  const handleOpenPasswordDialog = useCallback(async () => {
    const userEmail = profileData.email;
    if (!userEmail || isSendingPasswordOtp) {
      return;
    }
    setIsSendingPasswordOtp(true);
    try {
      const response = await authClient.emailOtp.sendVerificationOtp({
        email: userEmail,
        type: 'forget-password'
      });
      if (response.error) {
        handleApiError(response.error);
        return;
      }
      setIsPasswordDialogOpen(true);
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSendingPasswordOtp(false);
    }
  }, [profileData.email, isSendingPasswordOtp]);
  const handleClosePasswordDialog = useCallback(() => {
    setIsPasswordDialogOpen(false);
  }, []);
  const handleOpenTwoFactorDialog = useCallback(() => {
    if (!hasPassword && !isPasswordStatusLoading) {
      toast.error(t('settings.twoFactor.passwordRequired'));
      return;
    }
    setIsTwoFactorDialogOpen(true);
  }, [hasPassword, isPasswordStatusLoading, t]);
  const handleCloseTwoFactorDialog = useCallback(() => {
    setIsTwoFactorDialogOpen(false);
  }, []);
  return {
    profileData,
    avatarUpload,
    isEditingName,
    isDeletingAccount,
    isPasswordDialogOpen,
    isTwoFactorDialogOpen,
    hasPassword,
    isPasswordStatusLoading,
    isSendingPasswordOtp,
    isIdCopied,
    isCodeCopied,
    handleCopyId,
    handleCopyCode,
    handleEditName,
    handleCloseEditName,
    handleDeleteAccount,
    handleCloseDeleteAccount,
    handleOpenPasswordDialog,
    handleClosePasswordDialog,
    handleOpenTwoFactorDialog,
    handleCloseTwoFactorDialog
  };
}
