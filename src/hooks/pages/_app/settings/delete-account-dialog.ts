import { useCallback, useEffect, useState } from 'react';
import { api, setLoggingOutGlobal } from '@/api';
import type { InitiateAccountDeletionResponse } from '@/api/account-deletion/types';
import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth';
import { handleApiError } from '@/utils/common/handle-api-error';

export type DeleteAccountDialogHook = ReturnType<typeof useDeleteAccountDialog>;

interface DeleteAccountDialogOptions {
  isOpen: boolean;
  onClose: () => void;
}

const DELETE_CONFIRMATION_TEXT = 'Delete';

export function useDeleteAccountDialog(options: DeleteAccountDialogOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const [confirmationText, setConfirmationText] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const ownedClinicsQuery = api.accountDeletion.hooks.useGetOwnedClinics({
    enabled: options.isOpen
  });
  const eligibleOwnersQuery = api.accountDeletion.hooks.useGetEligibleOwners({
    enabled: options.isOpen
  });
  const initiateDeletionMutation =
    api.accountDeletion.hooks.useInitiateAccountDeletion();
  const isDeleting = initiateDeletionMutation.isPending;
  const isOwner = ownedClinicsQuery.data?.isOwner ?? false;
  const eligibleOwners = eligibleOwnersQuery.data?.owners ?? [];
  const isLoadingData =
    ownedClinicsQuery.isLoading || eligibleOwnersQuery.isLoading;

  useEffect(() => {
    if (!options.isOpen) return;
    setConfirmationText('');
    setSelectedOwnerId(null);
  }, [options.isOpen]);

  const handleClose = useCallback(() => {
    options.onClose();
  }, [options]);
  const handleConfirmationTextChange = useCallback((value: string) => {
    setConfirmationText(value);
  }, []);
  const handleOwnerSelect = useCallback((ownerId: string | null) => {
    setSelectedOwnerId(ownerId);
  }, []);
  const handleDelete = useCallback(() => {
    options.onClose();
    initiateDeletionMutation.mutate(
      {
        confirmEmail: DELETE_CONFIRMATION_TEXT,
        newOwnerId: selectedOwnerId ?? undefined
      },
      {
        onSuccess: async (response: InitiateAccountDeletionResponse) => {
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
          queryClient.removeQueries();
          navigate({ to: '/sign-in', replace: true });
        },
        onError: (error) => handleApiError(error)
      }
    );
  }, [
    options,
    initiateDeletionMutation,
    selectedOwnerId,
    setLoggingOut,
    t,
    queryClient,
    navigate
  ]);
  const isDeleteConfirmationValid =
    confirmationText.trim().toLowerCase() ===
    DELETE_CONFIRMATION_TEXT.toLowerCase();
  const canDelete = isDeleteConfirmationValid && !isDeleting && !isLoadingData;

  return {
    confirmationText,
    selectedOwnerId,
    isOwner,
    eligibleOwners,
    isLoadingData,
    handleConfirmationTextChange,
    handleOwnerSelect,
    handleClose,
    handleDelete,
    isDeleting,
    canDelete,
    isDeleteConfirmationValid
  };
}
