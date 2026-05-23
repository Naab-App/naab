import { useEffect, useMemo } from 'react';
import { hooks as adminUsersHooks } from '@/lib/convex/data/admin-users';
import { handleError } from '@/lib/errors';
import {
  type CreateAdminCreateUserFormSchema,
  createAdminCreateUserFormSchema
} from '@/schemas/pages/_admin/users/create-admin-user-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/sign-up';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';

export type CreateAdminUserDialogHook = ReturnType<
  typeof useCreateAdminUserDialog
>;

export function useCreateAdminUserDialog() {
  const { t } = useTranslation();
  const { isOpen, openDialog, closeDialog } = useDialogOpenState();
  const formSchema = useMemo(() => createAdminCreateUserFormSchema(t), [t]);
  const form = useForm<CreateAdminCreateUserFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const createVerifiedUser = adminUsersHooks.useCreateVerifiedPasswordUser();

  useEffect(() => {
    if (isOpen) {
      form.reset(FORM_DEFAULT_VALUES);
    }
  }, [isOpen, form]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      closeDialog();
    }
  };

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
    isOpen,
    openDialog,
    form,
    onSubmit,
    handleOpenChange,
    isProcessing: createVerifiedUser.isPending
  };
}
