import { useCallback, useMemo } from 'react';
import { hooks as adminUsersHooks } from '@/lib/convex/data/admin-users';
import { handleError } from '@/lib/errors';
import {
  type CreateAdminUserDialogFormSchema,
  createAdminUserDialogFormSchema
} from '@/schemas/pages/_admin/users/create-admin-user-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_admin/users/create-admin-user-dialog';

export type CreateAdminUserDialogHook = ReturnType<
  typeof useCreateAdminUserDialog
>;

export function useCreateAdminUserDialog() {
  const { t } = useTranslation();
  const dialogOpenState = useDialogOpenState();
  const formSchema = useMemo(() => createAdminUserDialogFormSchema(t), [t]);
  const form = useAppForm<CreateAdminUserDialogFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const createVerifiedUser = adminUsersHooks.useCreateVerifiedPasswordUser();

  const openDialog = useCallback(() => {
    form.reset(FORM_DEFAULT_VALUES);
    dialogOpenState.openDialog();
  }, [dialogOpenState.openDialog, form]);

  const closeDialog = useCallback(() => {
    form.reset(FORM_DEFAULT_VALUES);
    dialogOpenState.closeDialog();
  }, [dialogOpenState.closeDialog, form]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        closeDialog();
      }
    },
    [closeDialog]
  );

  const onSubmit = form.handleSubmit((values) => {
    closeDialog();
    createVerifiedUser.mutate(
      {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        password: values.password
      },
      {
        onSuccess: () => {
          toast.success(t('adminUsers.createUserDialog.saved'));
        },
        onError: (error) => handleError(error, { forceToast: true })
      }
    );
  });

  return {
    isOpen: dialogOpenState.isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    handleOpenChange,
    isProcessing: createVerifiedUser.isPending
  };
}
