import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type BranchListResponse,
  hooks as branchesHooks
} from '@/lib/convex/data/branches';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { getAppErrorMessage, handleConvexError } from '@/lib/errors';
import {
  type AddBranchDialogFormSchema,
  createAddBranchFormSchema
} from '@/schemas/pages/_app/branches/add-branch-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';
import { expandIsraelPalestinePhoneForNationalInput } from '@/utils/common/normalize-israel-palestine-phone';

export type BranchToEdit = BranchListResponse['data'][number];
export type UseAddBranchDialogHook = ReturnType<typeof useAddBranchDialog>;

interface UseAddBranchDialogOptions {
  isPermissionsReady: boolean;
  canCreateBranches: boolean;
  canUpdateBranches: boolean;
}

function toOptionalTrimmedValue(value: string | undefined): string | undefined {
  const trimmedValue = value?.trim();
  if (!trimmedValue) {
    return undefined;
  }

  return trimmedValue;
}

export function useAddBranchDialog(options: UseAddBranchDialogOptions) {
  const { t } = useTranslation();

  const dialogOpenState = useDialogOpenState();
  const [editingBranch, setEditingBranch] = useState<BranchToEdit | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const permissionCloseToastShownRef = useRef(false);

  const isEditMode = !!editingBranch;
  const hasRequiredPermission = isEditMode
    ? options.canUpdateBranches
    : options.canCreateBranches;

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

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const createBranchMutation = branchesHooks.useCreateBranch();
  const updateBranchMutation = branchesHooks.useUpdateBranch();
  const setStockBranchScope = useStockBranchScopeStore(
    (state) => state.setStockBranchScope
  );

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

  const onSubmit = form.handleSubmit(async (values) => {
    const phone = toOptionalTrimmedValue(values.phone);
    const address = toOptionalTrimmedValue(values.address);

    setIsSubmitting(true);
    try {
      if (isEditMode && editingBranch) {
        await updateBranchMutation.mutateAsync({
          branchId: editingBranch.id,
          body: {
            ...(activeClinic ? { clinicId: activeClinic.id } : {}),
            name: values.name,
            ...(phone ? { phone } : {}),
            ...(address ? { address } : {}),
            isActive: values.isActive
          }
        });
        toast.success(t('toast.success.branchUpdated'));
      } else {
        await createBranchMutation.mutateAsync({
          ...(activeClinic ? { clinicId: activeClinic.id } : {}),
          name: values.name,
          code: values.name.toLowerCase().replace(/\s+/g, '-').slice(0, 20),
          ...(phone ? { phone } : {}),
          ...(address ? { address } : {}),
          isActive: values.isActive
        });
        if (activeClinic?.id) {
          setStockBranchScope(activeClinic.id, ALL_BRANCH_STOCK_SCOPE_VALUE);
        }
        toast.success(t('toast.success.branchCreated'));
      }

      dialogOpenState.closeDialog();
    } catch (error) {
      handleConvexError(error, {
        forceToast: true,
        onUnknown: (unknownError: unknown) => {
          toast.error(getAppErrorMessage(unknownError));
        }
      });
    } finally {
      setIsSubmitting(false);
    }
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
