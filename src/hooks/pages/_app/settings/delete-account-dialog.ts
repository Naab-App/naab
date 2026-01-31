import { useCallback, useState } from 'react';

import { accountDeletion } from '@/api/account-deletion';
import { setLoggingOutGlobal } from '@/api/openapi-instance';
import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useSession } from '@/hooks/common/use-session';
import { useAuthStore } from '@/stores/auth';
import { handleApiError } from '@/utils/common/handle-api-error';

export type DeleteAccountDialogHook = ReturnType<typeof useDeleteAccountDialog>;

interface DeleteAccountDialogOptions {
  isOpen: boolean;
  onClose: () => void;
}

export function useDeleteAccountDialog(options: DeleteAccountDialogOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const session = useSession();
  const userEmail = session.data?.user?.email ?? '';
  const ownedClinicsQuery = accountDeletion.useGetOwnedClinics({
    enabled: options.isOpen
  });
  const eligibleOwnersQuery = accountDeletion.useGetEligibleOwners({
    enabled: options.isOpen
  });
  const initiateDeletionMutation = accountDeletion.useInitiateAccountDeletion();
  const isOwner = ownedClinicsQuery.data?.isOwner ?? false;
  const eligibleOwners = eligibleOwnersQuery.data?.owners ?? [];
  const isLoadingData =
    ownedClinicsQuery.isLoading || eligibleOwnersQuery.isLoading;
  const handleClose = useCallback(() => {
    setConfirmationEmail('');
    setSelectedOwnerId(null);
    options.onClose();
  }, [options]);
  const handleConfirmationEmailChange = useCallback((value: string) => {
    setConfirmationEmail(value);
  }, []);
  const handleOwnerSelect = useCallback((ownerId: string | null) => {
    setSelectedOwnerId(ownerId);
  }, []);
  const handleDelete = useCallback(async () => {
    setIsDeleting(true);
    try {
      const response = await initiateDeletionMutation.mutateAsync({
        confirmEmail: confirmationEmail,
        newOwnerId: selectedOwnerId ?? undefined
      });
      setLoggingOutGlobal(true);
      setLoggingOut(true);
      await queryClient.cancelQueries();
      if (response.ownershipTransferred) {
        toast.success(t('settings.deleteAccount.ownerTransferred'));
      } else if (response.clinicsDeleted) {
        toast.success(t('settings.deleteAccount.clinicsDeleted'));
      } else {
        toast.success(t('settings.deleteAccount.success'));
      }
      try {
        await authClient.signOut();
      } catch {
        void 0;
      }
      queryClient.clear();
      navigate({ to: '/sign-in', replace: true });
    } catch (error) {
      handleApiError(error, { endpoint: '/api/v1/account-deletion/initiate' });
    } finally {
      setIsDeleting(false);
    }
  }, [
    initiateDeletionMutation,
    confirmationEmail,
    selectedOwnerId,
    setLoggingOut,
    t,
    queryClient,
    navigate
  ]);
  const isEmailConfirmationValid =
    confirmationEmail.toLowerCase() === userEmail.toLowerCase();
  const canDelete = isEmailConfirmationValid && !isDeleting && !isLoadingData;
  return {
    confirmationEmail,
    selectedOwnerId,
    userEmail,
    isOwner,
    eligibleOwners,
    isLoadingData,
    handleConfirmationEmailChange,
    handleOwnerSelect,
    handleClose,
    handleDelete,
    isDeleting,
    canDelete,
    isEmailConfirmationValid
  };
}
