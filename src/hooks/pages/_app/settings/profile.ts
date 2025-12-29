import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { authKeys, getSessionFn } from '@/api/auth';
import { clinics } from '@/api/clinics';
import { users } from '@/api/users';
import { useQuery } from '@tanstack/react-query';

export type ProfileHook = ReturnType<typeof useProfile>;

export function useProfile() {
  const { t } = useTranslation();
  const [isEditingName, setIsEditingName] = useState(false);

  const sessionQuery = useQuery({
    queryKey: authKeys.getSession,
    queryFn: getSessionFn
  });
  const accountInfoQuery = users.useGetAccountInfo();
  const memberRoleQuery = clinics.useGetActiveClinicMemberRole();

  const user = sessionQuery.data?.data?.user;
  const accountInfo = accountInfoQuery.data?.user;
  const memberRole = memberRoleQuery.data?.role;


  const profileData = {
    id: user?.id ?? '',
    name: user?.name ?? '',
    email: user?.email ?? '',
    image: user?.image ?? null,
    emailVerified: accountInfo?.emailVerified ?? false,
    role: memberRole ?? 'member',
    createdAt: user?.createdAt ?? null
  };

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

  return {
    profileData,
    isEditingName,
    handleCopyId,
    handleEditName,
    handleCloseEditName
  };
}
