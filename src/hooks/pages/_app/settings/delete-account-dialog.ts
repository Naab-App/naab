import { useCallback, useEffect, useState } from 'react';
import { api, setLoggingOutGlobal } from '@/api';
import type { InitiateAccountDeletionResponse } from '@/api/account-deletion/types';
import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSession } from '@/hooks/common/use-session';
import { useAuthStore } from '@/stores/auth';
import { handleApiError } from '@/utils/common/handle-api-error';

export type DeleteAccountDialogHook = ReturnType<typeof useDeleteAccountDialog>;

export function useDeleteAccountDialog() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const [isOpen, setIsOpen] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const session = useSession();
  const userEmail = session.data?.user?.email ?? '';
  const ownedClinicsQuery = api.accountDeletion.hooks.useGetOwnedClinics({
    enabled: isOpen
  });
  const eligibleOwnersQuery = api.accountDeletion.hooks.useGetEligibleOwners({
    enabled: isOpen
  });
  const initiateDeletionMutation =
    api.accountDeletion.hooks.useInitiateAccountDeletion();
  const isDeleting = initiateDeletionMutation.isPending;
  const isOwner = ownedClinicsQuery.data?.isOwner ?? false;
  const ownedClinics = ownedClinicsQuery.data?.clinics ?? [];
  const eligibleOwners = eligibleOwnersQuery.data?.owners ?? [];
  const selectedOwner =
    eligibleOwners.find((owner) => owner.userId === selectedOwnerId) ?? null;
  const isLoadingData =
    ownedClinicsQuery.isLoading || eligibleOwnersQuery.isLoading;

  useEffect(() => {
    if (!isOpen) return;
    setConfirmationEmail('');
    setSelectedOwnerId(null);
  }, [isOpen]);

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleClose = closeDialog;
  const handleConfirmationEmailChange = useCallback((value: string) => {
    setConfirmationEmail(value);
  }, []);
  const handleOwnerSelect = useCallback((ownerId: string | null) => {
    setSelectedOwnerId(ownerId);
  }, []);
  const handleDelete = useCallback(() => {
    closeDialog();
    initiateDeletionMutation.mutate(
      {
        confirmEmail: confirmationEmail,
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
    initiateDeletionMutation,
    confirmationEmail,
    selectedOwnerId,
    closeDialog,
    setLoggingOut,
    t,
    queryClient,
    navigate
  ]);
  const isEmailConfirmationValid =
    confirmationEmail.length > 0 &&
    userEmail.length > 0 &&
    confirmationEmail.toLowerCase() === userEmail.toLowerCase();
  const canDelete = isEmailConfirmationValid && !isDeleting && !isLoadingData;

  return {
    isOpen,
    confirmationEmail,
    selectedOwnerId,
    userEmail,
    isOwner,
    ownedClinics,
    eligibleOwners,
    selectedOwner,
    isLoadingData,
    openDialog,
    closeDialog,
    handleConfirmationEmailChange,
    handleOwnerSelect,
    handleClose,
    handleDelete,
    isDeleting,
    canDelete,
    isEmailConfirmationValid
  };
}
