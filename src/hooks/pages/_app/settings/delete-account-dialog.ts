import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import { performConvexAuthLogout } from '@/lib/convex/auth-session';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSession } from '@/hooks/common/session';
import { handleApiError } from '@/utils/common/handle-api-error';

export function useDeleteAccountDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const session = useSession();
  const userEmail = session.data?.user?.email ?? '';
  const initiateDeletionMutation =
    api.accountDeletion.hooks.useInitiateAccountDeletion();
  const isDeleting = initiateDeletionMutation.isPending;

  useEffect(() => {
    if (!isOpen) return;
    setConfirmationEmail('');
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

  const handleDelete = useCallback(() => {
    closeDialog();
    initiateDeletionMutation.mutate(
      { confirmEmail: confirmationEmail },
      {
        onSuccess: async () => {
          toast.success(t('settings.deleteAccount.success'));
          await performConvexAuthLogout(queryClient);
        },
        onError: (error) => handleApiError(error)
      }
    );
  }, [
    initiateDeletionMutation,
    confirmationEmail,
    closeDialog,
    t,
    queryClient
  ]);

  const isEmailConfirmationValid =
    confirmationEmail.length > 0 &&
    userEmail.length > 0 &&
    confirmationEmail.toLowerCase() === userEmail.toLowerCase();
  const canDelete = isEmailConfirmationValid && !isDeleting;

  return {
    isOpen,
    confirmationEmail,
    userEmail,
    openDialog,
    closeDialog,
    handleConfirmationEmailChange,
    handleClose,
    handleDelete,
    isDeleting,
    canDelete,
    isEmailConfirmationValid
  };
}
