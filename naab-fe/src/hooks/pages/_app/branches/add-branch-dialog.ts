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
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';
import { expandIsraelPalestinePhoneForNationalInput } from '@naab/shared/phone';
import { getTrimmedName } from '@/utils/common/trimmed-string';

type BranchToEdit = BranchListResponse['data'][number];

const EMPTY_BRANCH_FORM_VALUES: AddBranchDialogFormSchema = {
  name: '',
  phone: '',
  address: ''
};

const BRANCH_FORM_FIELD_OVERRIDES = {
  [ERROR_CODES.BRANCH_CODE_TAKEN]: 'name'
} satisfies Partial<Record<ErrorCode, string>>;

export type UseAddBranchDialogHook = ReturnType<typeof useAddBranchDialog>;

interface UseAddBranchDialogOptions {
  isPermissionsReady: boolean;
  canCreateBranches: boolean;
  canUpdateBranches: boolean;
  localBranches: BranchToEdit[];
}

function buildBranchCodeFromName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').slice(0, 20);
}

function mapBranchFormValuesToEditState(branch: BranchToEdit): AddBranchDialogFormSchema {
  return {
    name: branch.name,
    phone: branch.phone
      ? expandIsraelPalestinePhoneForNationalInput(branch.phone)
      : '',
    address: branch.address ?? ''
  };
}

function getEditBranchFieldValues(values: AddBranchDialogFormSchema) {
  return {
    name: values.name.trim(),
    phone: getTrimmedName(values.phone),
    address: getTrimmedName(values.address)
  };
}

function hasEditBranchChanges(
  editingBranch: BranchToEdit,
  values: AddBranchDialogFormSchema
): boolean {
  const next = getEditBranchFieldValues(values);

  return (
    next.name !== editingBranch.name.trim() ||
    next.phone !== (editingBranch.phone ?? null) ||
    next.address !== (editingBranch.address ?? null)
  );
}

function buildUpdateBranchBody(
  editingBranch: BranchToEdit,
  values: AddBranchDialogFormSchema,
  clinicId: string | undefined
): UpdateBranchRequest {
  const next = getEditBranchFieldValues(values);
  const nameChanged = next.name !== editingBranch.name.trim();

  return {
    ...(clinicId ? { clinicId } : {}),
    ...(nameChanged ? { name: next.name } : {}),
    phone: next.phone,
    address: next.address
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

  const isEditMode = !!editingBranch;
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

  const form = useAppForm<AddBranchDialogFormSchema>({
    defaultValues: EMPTY_BRANCH_FORM_VALUES,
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

  const handleToastMutationError = useCallback((error: unknown) => {
    handleError(error, {
      forceToast: true,
      onUnknown: (unknownError: unknown) => {
        toast.error(getErrorMessage(unknownError));
      }
    });
  }, []);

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
      form.reset(
        branch ? mapBranchFormValuesToEditState(branch) : EMPTY_BRANCH_FORM_VALUES
      );
      dialogOpenState.openDialog();
    },
    [dialogOpenState.openDialog, form]
  );

  useEffect(() => {
    if (!dialogOpenState.isOpen) {
      permissionCloseToastShownRef.current = false;
      return;
    }

    if (!options.isPermissionsReady) {
      return;
    }

    if (hasRequiredPermission) {
      permissionCloseToastShownRef.current = false;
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

  const submitBranchEdit = useCallback(
    async (values: AddBranchDialogFormSchema) => {
      if (!editingBranch) {
        return;
      }

      if (!hasEditBranchChanges(editingBranch, values)) {
        dialogOpenState.closeDialog();
        return;
      }

      const body = buildUpdateBranchBody(
        editingBranch,
        values,
        activeClinic?.id
      );
      const nameChanged = body.name !== undefined;
      const mutation = updateBranchMutation.mutateAsync({
        branchId: editingBranch.id,
        body
      });

      if (!nameChanged) {
        dialogOpenState.closeDialog();
        toast.success(t('toast.success.branchUpdated'));
        void mutation.catch(handleToastMutationError);
        return;
      }

      setIsSubmitting(true);
      try {
        await mutation;
        toast.success(t('toast.success.branchUpdated'));
        dialogOpenState.closeDialog();
      } catch (error) {
        handleFormMutationError(error);
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      activeClinic?.id,
      dialogOpenState.closeDialog,
      editingBranch,
      handleFormMutationError,
      handleToastMutationError,
      t,
      updateBranchMutation
    ]
  );

  const submitBranchCreate = useCallback(
    async (values: AddBranchDialogFormSchema) => {
      const name = values.name.trim();
      const phone = getTrimmedName(values.phone);
      const address = getTrimmedName(values.address);

      setIsSubmitting(true);
      try {
        await createBranchMutation.mutateAsync({
          ...(activeClinic ? { clinicId: activeClinic.id } : {}),
          name,
          code: buildBranchCodeFromName(name),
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
    },
    [
      activeClinic,
      createBranchMutation,
      dialogOpenState.closeDialog,
      handleFormMutationError,
      setStockBranchScope,
      t
    ]
  );

  const onSubmit = form.handleSubmit(async (values) => {
    if (isEditMode) {
      await submitBranchEdit(values);
      return;
    }

    await submitBranchCreate(values);
  });

  return {
    isOpen: dialogOpenState.isOpen,
    isEditMode,
    isSubmitting,
    editingBranch,
    openDialog,
    closeDialog: dialogOpenState.closeDialog,
    form,
    onSubmit
  };
}
