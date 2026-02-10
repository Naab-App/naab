import { useCallback, useMemo, useRef, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { BranchListResponse } from '@/api/branches';
import type { GetActiveClinicResponse } from '@/api/clinics';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  type AddBranchDialogFormSchema,
  createAddBranchFormSchema
} from '@/schemas/pages/_app/branches/add-branch-dialog';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type BranchToEdit = BranchListResponse['data'][number];

export type UseAddBranchDialogHook = ReturnType<typeof useAddBranchDialog>;

export function useAddBranchDialog() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchToEdit | null>(null);
  const previousActiveClinicRef = useRef<GetActiveClinicResponse | null>(null);
  const isEditMode = !!editingBranch;
  const branchLimit = useSubscriptionLimit('branches');
  const isLimitReached = !isEditMode && !branchLimit.allowed;

  const formSchema = useMemo(() => createAddBranchFormSchema(t), [t]);

  const defaultValues: AddBranchDialogFormSchema = {
    name: '',
    phone: '',
    address: '',
    isActive: true
  };

  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      try {
        if (isEditMode && editingBranch) {
          await updateBranchMutation.mutateAsync({
            branchId: editingBranch.id,
            body: {
              name: value.name,
              ...(value.phone?.trim() ? { phone: value.phone.trim() } : {}),
              ...(value.address?.trim() ? { address: value.address.trim() } : {}),
              isActive: value.isActive
            }
          });
        } else {
          await createBranchMutation.mutateAsync({
            name: value.name,
            code: value.name.toLowerCase().replace(/\s+/g, '-').slice(0, 20),
            ...(value.phone?.trim() ? { phone: value.phone.trim() } : {}),
            ...(value.address?.trim() ? { address: value.address.trim() } : {}),
            isActive: value.isActive
          });
        }

        setIsOpen(false);
        setTimeout(() => {
          form.reset();
          setEditingBranch(null);
        }, 300);
      } catch (error) {
        return handleFormApiError(error);
      }
    }
  });

  const createBranchMutation = api.branches.hooks.useCreateBranch({
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: api.clinics.keys.active });
      previousActiveClinicRef.current =
        queryClient.getQueryData<GetActiveClinicResponse>(
          api.clinics.keys.active
        ) ?? null;

      if (!previousActiveClinicRef.current) {
        return undefined;
      }

      const currentBranchCount = previousActiveClinicRef.current.branchesCount;
      queryClient.setQueryData<GetActiveClinicResponse>(
        api.clinics.keys.active,
        {
          ...previousActiveClinicRef.current,
          branchesCount:
            (typeof currentBranchCount === 'number' ? currentBranchCount : 0) +
            1
        }
      );
      return undefined;
    },
    onSuccess: () => {
      toast.success(t('toast.success.branchCreated'));
    },
    onError: () => {
      if (previousActiveClinicRef.current) {
        queryClient.setQueryData<GetActiveClinicResponse>(
          api.clinics.keys.active,
          previousActiveClinicRef.current
        );
      }
    },
    onSettled: () => {
      previousActiveClinicRef.current = null;
      void queryClient.invalidateQueries({
        queryKey: api.clinics.keys.active
      });
    }
  });

  const updateBranchMutation = api.branches.hooks.useUpdateBranch({
    onSuccess: () => {
      toast.success(t('toast.success.branchUpdated'));
    }
  });

  const openDialog = useCallback(
    (branch?: BranchToEdit) => {
      if (branch) {
        setEditingBranch(branch);
        form.update({
          defaultValues: {
            name: branch.name,
            phone: branch.phone ?? '',
            address: branch.address ?? '',
            isActive: branch.isActive
          }
        });
        form.reset();
      } else {
        setEditingBranch(null);
        form.update({ defaultValues });
        form.reset();
      }
      setIsOpen(true);
    },
    [form]
  );

  const closeDialog = useCallback(() => {
    if (createBranchMutation.isPending || updateBranchMutation.isPending) {
      return;
    }
    setIsOpen(false);
    setTimeout(() => {
      form.update({ defaultValues });
      form.reset();
      setEditingBranch(null);
    }, 300);
  }, [form, createBranchMutation.isPending, updateBranchMutation.isPending]);

  return {
    isOpen,
    isEditMode,
    editingBranch,
    openDialog,
    closeDialog,
    form,
    isSubmitting:
      createBranchMutation.isPending || updateBranchMutation.isPending,
    branchLimit,
    isLimitReached
  };
}
