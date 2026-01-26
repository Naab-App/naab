import { useCallback, useMemo, useState } from 'react';

import { branches as branchesApi } from '@/api/branches';
import type { BranchListResponse } from '@/api/branches';
import {
  type AddBranchDialogFormSchema,
  createAddBranchFormSchema
} from '@/schemas/pages/_app/branches/add-branch-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type BranchToEdit = BranchListResponse['data'][number];

export type UseAddBranchDialogHook = ReturnType<typeof useAddBranchDialog>;

export function useAddBranchDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchToEdit | null>(null);
  const isEditMode = !!editingBranch;
  const branchLimit = useSubscriptionLimit('branches');
  const isLimitReached = !isEditMode && !branchLimit.allowed;

  const formSchema = useMemo(() => createAddBranchFormSchema(t), [t]);

  const form = useForm<AddBranchDialogFormSchema>({
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      isActive: true
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createBranchMutation = branchesApi.useCreateBranch({
    onSuccess: () => {
      toast.success(t('toast.success.branchCreated'));
      setIsOpen(false);
      setTimeout(() => {
        form.reset();
        setEditingBranch(null);
      }, 300);
    }
  });

  const updateBranchMutation = branchesApi.useUpdateBranch({
    onSuccess: () => {
      toast.success(t('toast.success.branchUpdated'));
      setIsOpen(false);
      setTimeout(() => {
        form.reset();
        setEditingBranch(null);
      }, 300);
    }
  });

  const openDialog = useCallback(
    (branch?: BranchToEdit) => {
      if (branch) {
        setEditingBranch(branch);
        form.reset({
          name: branch.name,
          phone: branch.phone ?? '',
          address: branch.address ?? '',
          isActive: branch.isActive
        });
      } else {
        setEditingBranch(null);
        form.reset({
          name: '',
          phone: '',
          address: '',
          isActive: true
        });
      }
      setIsOpen(true);
    },
    [form]
  );

  const closeDialog = useCallback(() => {
    setIsOpen(false);
    setTimeout(() => {
      form.reset();
      setEditingBranch(null);
    }, 300);
  }, [form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (isEditMode && editingBranch) {
        await updateBranchMutation.mutateAsync({
          branchId: editingBranch.id,
          body: {
            name: values.name,
            ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
            ...(values.address?.trim()
              ? { address: values.address.trim() }
              : {}),
            isActive: values.isActive
          }
        });
      } else {
        await createBranchMutation.mutateAsync({
          name: values.name,
          code: values.name.toLowerCase().replace(/\s+/g, '-').slice(0, 20),
          ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
          ...(values.address?.trim() ? { address: values.address.trim() } : {}),
          isActive: values.isActive
        });
      }
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  return {
    isOpen,
    isEditMode,
    editingBranch,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting:
      createBranchMutation.isPending || updateBranchMutation.isPending,
    branchLimit,
    isLimitReached
  };
}
