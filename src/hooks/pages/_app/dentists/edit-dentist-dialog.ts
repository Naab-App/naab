import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import {
  type EditDentistDialogFormSchema,
  createEditDentistFormSchema
} from '@/schemas/pages/_app/dentists/edit-dentist-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseEditDentistDialogHook = ReturnType<typeof useEditDentistDialog>;

export interface EditDentistData {
  dentistId: string;
  userId: string;
  name: string;
  email: string;
  image?: string;
  commissionRate: number;
  color: string;
}

const EDIT_DENTIST_DEFAULT_VALUES: EditDentistDialogFormSchema = {
  commissionRate: 0,
  color: '#4f46e5'
};

export function useEditDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] =
    useState<EditDentistData | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const {
    hasPermission,
    dentistId: myDentistId,
    commissionRate: currentCommissionRate
  } = usePermissions();
  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);
  const canDeleteDentist = hasPermission(PERMISSIONS.DENTISTS_DELETE);
  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);
  const form = useForm<EditDentistDialogFormSchema>({
    defaultValues: EDIT_DENTIST_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const { reset } = form;

  const sessionQuery = useQuery(api.auth.queryOptions.session());
  const sessionPayload = sessionQuery.data as
    | Awaited<ReturnType<typeof api.auth.functions.getSession>>
    | undefined;
  const sessionData = sessionPayload?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const organizationId = sessionData?.activeOrganizationId ?? null;
  const userId = sessionPayload?.data?.user?.id ?? null;

  const myDentistContext = useMemo(
    () => ({
      myDentistId,
      organizationId,
      userId,
      currentCommissionRate
    }),
    [myDentistId, organizationId, userId, currentCommissionRate]
  );

  const updateDentistMutation = api.dentists.hooks.useUpdateDentist(
    {
      onSuccess: () => {
        toast.success(t('dentists.editDentistDialog.updateSuccess'));
      },
      onError: (error) => {
        handleApiError(error);
      }
    },
    myDentistContext
  );
  const deleteDentistMutation = api.dentists.hooks.useDeleteDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.deleteSuccess'));
    },
    onError: (error) => {
      handleApiError(error);
    }
  });

  useEffect(() => {
    if (selectedDentist) {
      reset({
        commissionRate: selectedDentist.commissionRate ?? 0,
        color: selectedDentist.color
      });
    }
  }, [selectedDentist, reset]);

  const openDialog = useCallback(
    (dentist: EditDentistData) => {
      if (!canUpdateDentist) {
        toast.error(t('dentists.editDentistDialog.ownerOnly'));

        return;
      }
      setShowDeleteConfirm(false);
      setSelectedDentist(dentist);
      setIsOpen(true);
    },
    [canUpdateDentist, t]
  );

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSubmitValues = useCallback(
    (values: EditDentistDialogFormSchema) => {
      if (!selectedDentist) return;
      const commissionRate = values.commissionRate ?? 0;
      const color = values.color;
      const hasCommissionChange =
        commissionRate !== selectedDentist.commissionRate;
      const hasColorChange = color !== selectedDentist.color;

      if (hasCommissionChange || hasColorChange) {
        updateDentistMutation.mutate({
          dentistId: selectedDentist.dentistId,
          body: {
            ...(hasCommissionChange ? { commissionRate } : {}),
            ...(hasColorChange ? { color } : {})
          }
        });
      }

      closeDialog();
    },
    [closeDialog, selectedDentist, updateDentistMutation]
  );

  const onSubmit = form.handleSubmit(handleSubmitValues);

  const handleDelete = useCallback(() => {
    if (!selectedDentist) return;

    deleteDentistMutation.mutate(selectedDentist.dentistId);
    closeDialog();
  }, [closeDialog, deleteDentistMutation, selectedDentist]);

  const openDeleteConfirm = useCallback(() => setShowDeleteConfirm(true), []);
  const closeDeleteConfirm = useCallback(() => setShowDeleteConfirm(false), []);

  return {
    isOpen,
    canUpdateDentist,
    canDeleteDentist,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    selectedDentist,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleDelete
  };
}
