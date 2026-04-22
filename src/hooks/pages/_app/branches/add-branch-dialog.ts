import { useCallback, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/app-data';
import type { BranchOptimisticContext } from '@/lib/app-data/branches/cache-utils';
import type { BranchListResponse } from '@/lib/domain-types/branches';
import type { GetActiveClinicResponse } from '@/lib/domain-types/clinics';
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

const EMPTY_BRANCH_OPTIMISTIC_CONTEXT: BranchOptimisticContext = {
  previousDetail: undefined,
  previousLists: new Map<string, BranchListResponse>(),
  previousSummaries: undefined
};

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

  const previousActiveClinicRef = useRef<GetActiveClinicResponse | null>(null);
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
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: api.clinics.keys.active });
      previousActiveClinicRef.current =
        queryClient.getQueryData<GetActiveClinicResponse>(
          api.clinics.keys.active
        ) ?? null;

      if (!previousActiveClinicRef.current) {
        return EMPTY_BRANCH_OPTIMISTIC_CONTEXT;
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

      return EMPTY_BRANCH_OPTIMISTIC_CONTEXT;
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
      handleConvexError(error, {
        forceToast: true,
        onUnknown: (unknownError: unknown) => {
          toast.error(getApiErrorMessage(unknownError));
        }
      });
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
