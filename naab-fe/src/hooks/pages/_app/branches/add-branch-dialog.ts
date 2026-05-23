import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type BranchListResponse,
  type UpdateBranchRequest,
  hooks as branchesHooks
} from '@/lib/convex/data/branches';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { getErrorMessage, handleError } from '@/lib/errors';
import {
  type AddBranchDialogFormSchema,
  createAddBranchFormSchema
} from '@/schemas/pages/_app/branches/add-branch-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { ERROR_CODES, type ErrorCode } from '@naab/shared/errors';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';
import { expandIsraelPalestinePhoneForNationalInput } from '@/utils/common/normalize-israel-palestine-phone';
import { getTrimmedName } from '@/utils/common/trimmed-string';

type BranchToEdit = BranchListResponse['data'][number];

export type UseAddBranchDialogHook = ReturnType<typeof useAddBranchDialog>;

interface UseAddBranchDialogOptions {
  isPermissionsReady: boolean;
  canCreateBranches: boolean;
  canUpdateBranches: boolean;
  localBranches: BranchToEdit[];
}

const EMPTY_FORM_VALUES: AddBranchDialogFormSchema = {
  name: '',
  phone: '',
  address: ''
};

const BRANCH_FORM_FIELD_OVERRIDES = {
  [ERROR_CODES.BRANCH_CODE_TAKEN]: 'name'
} satisfies Partial<Record<ErrorCode, string>>;

function branchToFormValues(branch: BranchToEdit): AddBranchDialogFormSchema {
  return {
    name: branch.name,
    phone: branch.phone
      ? expandIsraelPalestinePhoneForNationalInput(branch.phone)
      : '',
    address: branch.address ?? ''
  };
}

export function useAddBranchDialog(options: UseAddBranchDialogOptions) {
  const { t } = useTranslation();
  const dialogOpenState = useDialogOpenState();
  const [editingBranch, setEditingBranch] = useState<BranchToEdit | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const permissionCloseToastShownRef = useRef(false);
  const branchDuplicateContextRef = useRef<{
    existing: { id: string; name: string }[];
    editingId: string | null;
  }>({ existing: [], editingId: null });

  const isEditMode = editingBranch !== null;
  const hasRequiredPermission = isEditMode
    ? options.canUpdateBranches
    : options.canCreateBranches;

  branchDuplicateContextRef.current = {
    existing: options.localBranches.map((branch) => ({
      id: branch.id,
      name: branch.name
    })),
    editingId: editingBranch?.id ?? null
  };

  const formSchema = useMemo(
    () => createAddBranchFormSchema(t, () => branchDuplicateContextRef.current),
    [t]
  );

  const form = useForm<AddBranchDialogFormSchema>({
    defaultValues: EMPTY_FORM_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const createBranchMutation = branchesHooks.useCreateBranch();
  const updateBranchMutation = branchesHooks.useUpdateBranch();
  const setStockBranchScope = useStockBranchScopeStore(
    (state) => state.setStockBranchScope
  );

  const handleFormMutationError = useCallback(
    (error: unknown) => {
      handleError(error, {
        form,
        fieldOverrides: BRANCH_FORM_FIELD_OVERRIDES,
        onUnknown: (unknownError: unknown) => {
          toast.error(getErrorMessage(unknownError));
        }
      });
    },
    [form]
  );

  const openDialog = useCallback(
    (branch?: BranchToEdit) => {
      setEditingBranch(branch ?? null);
      form.reset(branch ? branchToFormValues(branch) : EMPTY_FORM_VALUES);
      dialogOpenState.openDialog();
    },
    [dialogOpenState.openDialog, form]
  );

  useEffect(() => {
    if (!dialogOpenState.isOpen) {
      permissionCloseToastShownRef.current = false;
      return;
    }
    if (!options.isPermissionsReady || hasRequiredPermission) {
      if (hasRequiredPermission) {
        permissionCloseToastShownRef.current = false;
      }
      return;
    }
    dialogOpenState.closeDialog();
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('branches.addBranchDialog.permissionLostToast'));
    }
  }, [
    dialogOpenState.closeDialog,
    dialogOpenState.isOpen,
    hasRequiredPermission,
    options.isPermissionsReady,
    t
  ]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (editingBranch) {
      const name = values.name.trim();
      const phone = getTrimmedName(values.phone);
      const address = getTrimmedName(values.address);
      const nameChanged = name !== editingBranch.name.trim();
      const nonNameChanged =
        phone !== (editingBranch.phone ?? null) ||
        address !== (editingBranch.address ?? null);

      if (!nameChanged && !nonNameChanged) {
        dialogOpenState.closeDialog();
        return;
      }

      const body: UpdateBranchRequest = {
        ...(activeClinic ? { clinicId: activeClinic.id } : {}),
        ...(nameChanged ? { name } : {}),
        phone,
        address
      };

      if (!nameChanged) {
        dialogOpenState.closeDialog();
        toast.success(t('toast.success.branchUpdated'));
        void updateBranchMutation
          .mutateAsync({
            branchId: editingBranch.id,
            body
          })
          .catch((error) => {
            handleError(error, { forceToast: true });
          });
        return;
      }

      setIsSubmitting(true);
      try {
        await updateBranchMutation.mutateAsync({
          branchId: editingBranch.id,
          body
        });
        toast.success(t('toast.success.branchUpdated'));
        dialogOpenState.closeDialog();
      } catch (error) {
        handleFormMutationError(error);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const phone = getTrimmedName(values.phone);
    const address = getTrimmedName(values.address);
    const trimmedName = values.name.trim();

    setIsSubmitting(true);
    try {
      await createBranchMutation.mutateAsync({
        ...(activeClinic ? { clinicId: activeClinic.id } : {}),
        name: trimmedName,
        code: trimmedName.toLowerCase().replace(/\s+/g, '-').slice(0, 20),
        ...(phone ? { phone } : {}),
        ...(address ? { address } : {})
      });
      if (activeClinic?.id) {
        setStockBranchScope(activeClinic.id, ALL_BRANCH_STOCK_SCOPE_VALUE);
      }
      toast.success(t('toast.success.branchCreated'));
      dialogOpenState.closeDialog();
    } catch (error) {
      handleFormMutationError(error);
    } finally {
      setIsSubmitting(false);
    }
  });

  return {
    isOpen: dialogOpenState.isOpen,
    isEditMode,
    isSubmitting,
    openDialog,
    closeDialog: dialogOpenState.closeDialog,
    form,
    onSubmit
  };
}
