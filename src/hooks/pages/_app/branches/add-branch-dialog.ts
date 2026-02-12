import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { BranchListResponse, BranchOptimisticContext } from '@/api/branches';
import type { GetActiveClinicResponse } from '@/api/clinics';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  type AddBranchDialogFormSchema,
  createAddBranchFormSchema
} from '@/schemas/pages/_app/branches/add-branch-dialog';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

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

  const emptyBranchOptimisticContext: BranchOptimisticContext = {
    previousDetail: undefined,
    previousLists: new Map<string, BranchListResponse>(),
    previousSummaries: undefined
  };

  const createBranchMutation = api.branches.hooks.useCreateBranch({
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: api.clinics.keys.active });
      previousActiveClinicRef.current =
        queryClient.getQueryData<GetActiveClinicResponse>(
          api.clinics.keys.active
        ) ?? null;

      if (!previousActiveClinicRef.current) {
        return emptyBranchOptimisticContext;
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
      return emptyBranchOptimisticContext;
    },
    onSuccess: () => {
      toast.success(t('toast.success.branchCreated'));
    },
    onError: (error) => {
      if (previousActiveClinicRef.current) {
        queryClient.setQueryData<GetActiveClinicResponse>(
          api.clinics.keys.active,
          previousActiveClinicRef.current
        );
      }
      toast.error(getApiErrorMessage(error));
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
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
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
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    if (isEditMode && editingBranch) {
      updateBranchMutation.mutate({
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
      createBranchMutation.mutate({
        name: values.name,
        code: values.name.toLowerCase().replace(/\s+/g, '-').slice(0, 20),
        ...(values.phone?.trim() ? { phone: values.phone.trim() } : {}),
        ...(values.address?.trim() ? { address: values.address.trim() } : {}),
        isActive: values.isActive
      });
    }

    setIsOpen(false);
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
