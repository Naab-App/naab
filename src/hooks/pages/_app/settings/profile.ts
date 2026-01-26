import { useCallback, useEffect, useRef, useState } from 'react';

import { authKeys, getSessionFn } from '@/api/auth';
import { clinics } from '@/api/clinics';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useUserAvatarUpload } from './avatar-upload';

export type ProfileHook = ReturnType<typeof useProfile>;

export function useProfile() {
  const { t } = useTranslation();
  const [isEditingName, setIsEditingName] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isTwoFactorDialogOpen, setIsTwoFactorDialogOpen] = useState(false);
  const [isIdCopied, setIsIdCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionQuery = useQuery({
    queryKey: authKeys.getSession,
    queryFn: getSessionFn
  });
  const memberRoleQuery = clinics.useGetActiveClinicMemberRole();
  const user = sessionQuery.data?.data?.user;
  const memberRole = memberRoleQuery.data?.role;
  const profileData = {
    id: user?.id ?? '',
    name: user?.name ?? '',
    email: user?.email ?? '',
    image: user?.image ?? null,
    emailVerified: user?.emailVerified ?? false,
    twoFactorEnabled:
      (user as { twoFactorEnabled?: boolean })?.twoFactorEnabled ?? false,
    role: memberRole ?? 'member',
    createdAt: user?.createdAt ?? null
  };
  const avatarUpload = useUserAvatarUpload({
    userId: profileData.id
  });

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleCopyId = useCallback(() => {
    if (profileData.id) {
      navigator.clipboard.writeText(profileData.id);
      toast.success(t('settings.profile.idCopied'));
      setIsIdCopied(true);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        setIsIdCopied(false);
      }, 2000);
    }
  }, [profileData.id, t]);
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
  const handleOpenTwoFactorDialog = useCallback(() => {
    setIsTwoFactorDialogOpen(true);
  }, []);
  const handleCloseTwoFactorDialog = useCallback(() => {
    setIsTwoFactorDialogOpen(false);
  }, []);
  return {
    profileData,
    avatarUpload,
    isEditingName,
    isDeletingAccount,
    isTwoFactorDialogOpen,
    isIdCopied,
    handleCopyId,
    handleEditName,
    handleCloseEditName,
    handleDeleteAccount,
    handleCloseDeleteAccount,
    handleOpenTwoFactorDialog,
    handleCloseTwoFactorDialog
  };
}
