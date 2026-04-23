import { useCallback, useMemo, useState } from 'react';
import { api } from '@/lib/app-data';
import type { BranchListResponse } from '@/lib/domain-types/branches';
import { expandIsraelPalestinePhoneForNationalInput } from '@/lib/common/normalize-israel-palestine-phone';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type AddBranchDialogFormSchema,
  createAddBranchFormSchema
} from '@/schemas/pages/_app/branches/add-branch-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@/lib/react-query-compat';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscriptionLimit } from '@/hooks/common/subscription-limit';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';

export type BranchToEdit = BranchListResponse['data'][number];
export type UseAddBranchDialogHook = ReturnType<typeof useAddBranchDialog>;

function toOptionalTrimmedValue(value: string | undefined): string | undefined {
  const trimmedValue = value?.trim();
  if (!trimmedValue) {
    return undefined;
  }

  return trimmedValue;
}

export function useAddBranchDialog() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchToEdit | null>(null);

  const isEditMode = Boolean(editingBranch);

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

  const createBranchMutation = api.branches.hooks.useCreateBranch({
    onSuccess: () => {
      toast.success(t('toast.success.branchCreated'));
    },
    onError: (error) => {
      handleConvexError(error, {
        forceToast: true,
        onUnknown: (unknownError: unknown) => {
          toast.error(getApiErrorMessage(unknownError));
        }
      });
    },
    onSettled: () => {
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
      handleConvexError(error, {
        forceToast: true,
        onUnknown: (unknownError: unknown) => {
          toast.error(getApiErrorMessage(unknownError));
        }
      });
    }
  });

  const openDialog = useCallback(
    (branch?: BranchToEdit) => {
      if (branch) {
        setEditingBranch(branch);
        form.reset({
          name: branch.name,
          phone: branch.phone
            ? expandIsraelPalestinePhoneForNationalInput(branch.phone)
            : '',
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
    const phone = toOptionalTrimmedValue(values.phone);
    const address = toOptionalTrimmedValue(values.address);

    if (isEditMode && editingBranch) {
      updateBranchMutation.mutate({
        branchId: editingBranch.id,
        body: {
          name: values.name,
          ...(phone ? { phone } : {}),
          ...(address ? { address } : {}),
          isActive: values.isActive
        }
      });
    } else {
      createBranchMutation.mutate({
        name: values.name,
        code: values.name.toLowerCase().replace(/\s+/g, '-').slice(0, 20),
        ...(phone ? { phone } : {}),
        ...(address ? { address } : {}),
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
    branchLimit,
    isLimitReached
  };
}
