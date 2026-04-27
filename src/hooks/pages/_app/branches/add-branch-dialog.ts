import { useCallback, useMemo, useState } from 'react';
import { expandIsraelPalestinePhoneForNationalInput } from '@/utils/common/normalize-israel-palestine-phone';
import {
  hooks as branchesHooks,
  type BranchListResponse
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
  const { t } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchToEdit | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = !!editingBranch;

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
        toast.success(t('toast.success.branchCreated'));
      }

      setIsOpen(false);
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
    isOpen,
    isEditMode,
    isSubmitting,
    editingBranch,
    openDialog,
    closeDialog,
    form,
    onSubmit
  };
}
