import { useCallback, useEffect, useMemo, useState } from 'react';
import { hooks as adminUsersHooks } from '@/lib/convex/data/admin-users';
import { handleError } from '@/lib/errors';
import {
  type CreateAdminCreateUserFormSchema,
  createAdminCreateUserFormSchema
} from '@/schemas/pages/_admin/users/create-admin-user-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-up';

export type CreateAdminUserDialogHook = ReturnType<
  typeof useCreateAdminUserDialog
>;

export function useCreateAdminUserDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const formSchema = useMemo(() => createAdminCreateUserFormSchema(t), [t]);

  const form = useAppForm<CreateAdminCreateUserFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const resetForm = form.reset;

  const createVerifiedUser = adminUsersHooks.useCreateVerifiedPasswordUser();

  useEffect(() => {
    if (isOpen) {
      resetForm(FORM_DEFAULT_VALUES);
    }
  }, [isOpen, resetForm]);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
    resetForm(FORM_DEFAULT_VALUES);
  }, [resetForm]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        closeDialog();
      }
    },
    [closeDialog]
  );

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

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

  const isProcessing = createVerifiedUser.isPending;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    handleOpenChange,
    isProcessing
  };
}
