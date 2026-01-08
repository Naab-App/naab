import { useEffect, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { clinics } from '@/api/clinics';
import { dentists as dentistsApi } from '@/api/dentists';
import {
  createEditDentistFormSchema,
  type DentistRole,
  type EditDentistDialogFormSchema
} from '@/schemas/pages/_app/dentists/edit-dentist-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseEditDentistDialogHook = ReturnType<typeof useEditDentistDialog>;

export interface EditDentistData {
  dentistId: string;
  userId: string;
  name: string;
  email: string;
  specialization: string | null;
  currentRole?: DentistRole;
}

export function useEditDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] = useState<EditDentistData | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const memberRoleQuery = clinics.useGetActiveClinicMemberRole();
  const membersQuery = clinics.useListClinicMembers();
  const activeClinicQuery = clinics.useGetActiveClinic();

  const isOwner = memberRoleQuery.data?.role === 'owner';

  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);

  const form = useForm<EditDentistDialogFormSchema>({
    defaultValues: {
      role: 'member',
      specialization: ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  // Find the member ID for the selected dentist
  const selectedMember = useMemo(() => {
    if (!selectedDentist || !membersQuery.data) return null;
    const members = Array.isArray(membersQuery.data) ? membersQuery.data : [];
    return members.find(
      (member: { userId: string }) => member.userId === selectedDentist.userId
    );
  }, [selectedDentist, membersQuery.data]);

  const updateDentistMutation = dentistsApi.useUpdateDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.updateSuccess'));
    }
  });

  const updateMemberRoleMutation = clinics.useUpdateClinicMemberRole({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.roleUpdateSuccess'));
    }
  });

  const deleteDentistMutation = dentistsApi.useDeleteDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.deleteSuccess'));
      closeDialog();
    }
  });

  const removeClinicMemberMutation = clinics.useRemoveClinicMember();

  // Update form when dentist is selected
  useEffect(() => {
    if (selectedDentist && selectedMember) {
      const memberRole = (selectedMember as { role?: string }).role as DentistRole | undefined;
      form.reset({
        role: memberRole ?? 'member',
        specialization: selectedDentist.specialization ?? ''
      });
    }
  }, [selectedDentist, selectedMember, form]);

  const openDialog = (dentist: EditDentistData) => {
    if (!isOwner) {
      toast.error(t('dentists.editDentistDialog.ownerOnly'));
      return;
    }
    setSelectedDentist(dentist);
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
    setShowDeleteConfirm(false);
    setTimeout(() => {
      setSelectedDentist(null);
      form.reset({ role: 'member', specialization: '' });
    }, 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedDentist) return;

    try {
      const promises: Promise<unknown>[] = [];

      // Update specialization if changed
      if (values.specialization !== selectedDentist.specialization) {
        promises.push(
          updateDentistMutation.mutateAsync({
            dentistId: selectedDentist.dentistId,
            body: {
              specialization: values.specialization || null
            }
          })
        );
      }

      // Update role if changed and we have the member ID
      const currentRole = (selectedMember as { role?: string } | undefined)?.role;
      if (selectedMember && values.role !== currentRole) {
        const memberId = (selectedMember as { id: string }).id;
        promises.push(
          updateMemberRoleMutation.mutateAsync({
            role: values.role,
            memberId,
            organizationId: activeClinicQuery.data?.id ?? null
          })
        );
      }

      if (promises.length > 0) {
        await Promise.all(promises);
        closeDialog();
      } else {
        closeDialog();
      }
    } catch (error) {
      handleApiError(error);
    }
  });

  const handleDelete = async () => {
    if (!selectedDentist) return;

    try {
      // Remove from organization first
      await removeClinicMemberMutation.mutateAsync({
        memberIdOrEmail: selectedDentist.email,
        organizationId: activeClinicQuery.data?.id ?? null
      });

      // Then delete the dentist profile
      await deleteDentistMutation.mutateAsync(selectedDentist.dentistId);
    } catch (error) {
      handleApiError(error);
    }
  };

  const openDeleteConfirm = () => setShowDeleteConfirm(true);
  const closeDeleteConfirm = () => setShowDeleteConfirm(false);

  const isSubmitting =
    updateDentistMutation.isPending ||
    updateMemberRoleMutation.isPending ||
    deleteDentistMutation.isPending ||
    removeClinicMemberMutation.isPending;

  return {
    isOpen,
    isOwner,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    selectedDentist,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleDelete,
    isLoadingMembers: membersQuery.isLoading
  };
}
