import { useEffect, useMemo, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import {
  createEditDentistFormSchema,
  type EditDentistDialogFormSchema
} from '@/schemas/pages/_app/dentists/edit-dentist-dialog';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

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

const DEFAULT_DENTIST_COLOR = '#4f46e5';
const HEX6_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const HEX3_COLOR_PATTERN = /^#[0-9a-fA-F]{3}$/;
const HEX6_NO_HASH_PATTERN = /^[0-9a-fA-F]{6}$/;
const MIN_COMMISSION_RATE = 0;
const MAX_COMMISSION_RATE = 100;

function normalizeCommissionRate(rate: number | null | undefined): number {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) {
    return MIN_COMMISSION_RATE;
  }

  const roundedRate = Math.round(rate);

  if (roundedRate < MIN_COMMISSION_RATE) {
    return MIN_COMMISSION_RATE;
  }

  if (roundedRate > MAX_COMMISSION_RATE) {
    return MAX_COMMISSION_RATE;
  }

  return roundedRate;
}

function normalizeDentistColor(color: string | null | undefined): string {
  const trimmedColor = color?.trim();
  if (!trimmedColor) {
    return DEFAULT_DENTIST_COLOR;
  }

  if (HEX6_COLOR_PATTERN.test(trimmedColor)) {
    return trimmedColor;
  }

  if (HEX3_COLOR_PATTERN.test(trimmedColor)) {
    const [hash, r, g, b] = trimmedColor;
    return `${hash}${r}${r}${g}${g}${b}${b}`;
  }

  if (HEX6_NO_HASH_PATTERN.test(trimmedColor)) {
    return `#${trimmedColor}`;
  }

  return DEFAULT_DENTIST_COLOR;
}

export function useEditDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] =
    useState<EditDentistData | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { hasPermission } = usePermissions();
  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);
  const canDeleteDentist = hasPermission(PERMISSIONS.DENTISTS_DELETE);
  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);
  const form = useForm({
    defaultValues: {
      commissionRate: 0,
      color: DEFAULT_DENTIST_COLOR
    } as EditDentistDialogFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      if (!selectedDentist) return;
      try {
        const commissionRate = normalizeCommissionRate(value.commissionRate);
        const color = normalizeDentistColor(value.color);
        const hasCommissionChange =
          commissionRate !== selectedDentist.commissionRate;
        const hasColorChange = color !== selectedDentist.color;
        if (hasCommissionChange || hasColorChange) {
          await updateDentistMutation.mutateAsync({
            dentistId: selectedDentist.dentistId,
            body: {
              ...(hasCommissionChange ? { commissionRate } : {}),
              ...(hasColorChange ? { color } : {})
            }
          });
        }
        closeDialog();
      } catch (error) {
        return handleFormApiError(error);
      }
    }
  });
  const updateDentistMutation = api.dentists.hooks.useUpdateDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.updateSuccess'));
    }
  });
  const deleteDentistMutation = api.dentists.hooks.useDeleteDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.deleteSuccess'));
      closeDialog();
    }
  });
  useEffect(() => {
    if (selectedDentist) {
      form.update({
        defaultValues: {
          commissionRate: normalizeCommissionRate(
            selectedDentist.commissionRate
          ),
          color: normalizeDentistColor(selectedDentist.color)
        } as EditDentistDialogFormSchema
      });
      form.reset();
    }
  }, [selectedDentist, form]);
  const openDialog = (dentist: EditDentistData) => {
    if (!canUpdateDentist) {
      toast.error(t('dentists.editDentistDialog.ownerOnly'));
      return;
    }
    setSelectedDentist({
      ...dentist,
      commissionRate: normalizeCommissionRate(dentist.commissionRate),
      color: normalizeDentistColor(dentist.color)
    });
    setIsOpen(true);
  };
  const closeDialog = () => {
    setIsOpen(false);
    setShowDeleteConfirm(false);
    setTimeout(() => {
      setSelectedDentist(null);
      form.update({
        defaultValues: {
          commissionRate: MIN_COMMISSION_RATE,
          color: DEFAULT_DENTIST_COLOR
        } as EditDentistDialogFormSchema
      });
      form.reset();
    }, 300);
  };
  const handleDelete = async () => {
    if (!selectedDentist) return;
    try {
      await deleteDentistMutation.mutateAsync(selectedDentist.dentistId);
    } catch (error) {
      handleApiError(error);
    }
  };
  const openDeleteConfirm = () => setShowDeleteConfirm(true);
  const closeDeleteConfirm = () => setShowDeleteConfirm(false);
  const isSubmitting =
    updateDentistMutation.isPending || deleteDentistMutation.isPending;
  return {
    isOpen,
    canUpdateDentist,
    canDeleteDentist,
    openDialog,
    closeDialog,
    form,
    isSubmitting,
    selectedDentist,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleDelete
  };
}
