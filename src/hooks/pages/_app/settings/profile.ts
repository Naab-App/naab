import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { authKeys, getSessionFn } from '@/api/auth';
import { clinics } from '@/api/clinics';
import { useQuery } from '@tanstack/react-query';
import { useUserAvatarUpload } from './avatar-upload';

export type ProfileHook = ReturnType<typeof useProfile>;

export function useProfile() {
  const { t } = useTranslation();
  const [isEditingName, setIsEditingName] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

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
    role: memberRole ?? 'member',
    createdAt: user?.createdAt ?? null
  };

  const avatarUpload = useUserAvatarUpload({
    userId: profileData.id
  });

  const handleCopyId = useCallback(() => {
    if (profileData.id) {
      navigator.clipboard.writeText(profileData.id);
      toast.success(t('settings.profile.idCopied'));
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

  return {
    profileData,
    avatarUpload,
    isEditingName,
    isDeletingAccount,
    handleCopyId,
    handleEditName,
    handleCloseEditName,
    handleDeleteAccount,
    handleCloseDeleteAccount
  };
}
