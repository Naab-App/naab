import { useCallback, useEffect, useState } from 'react';
import { api, setLoggingOutGlobal } from '@/api';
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
          setLoggingOutGlobal(true);
          setLoggingOut(true);
          await queryClient.cancelQueries();
          toast.success(t('settings.deleteAccount.success'));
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
