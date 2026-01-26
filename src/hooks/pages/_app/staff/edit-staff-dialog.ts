import { useEffect, useMemo, useState } from 'react';

import { clinics } from '@/api/clinics';
import {
  type EditStaffDialogFormSchema,
  type StaffRole,
  createEditStaffFormSchema
} from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { handleFormApiError } from '@/utils/common/handle-api-error';

export type UseEditStaffDialogHook = ReturnType<typeof useEditStaffDialog>;

export interface EditStaffData {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  image?: string;
  currentRole: StaffRole;
}

export function useEditStaffDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<EditStaffData | null>(
    null
  );
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  const memberRoleQuery = clinics.useGetActiveClinicMemberRole();
  const activeClinicQuery = clinics.useGetActiveClinic();

  const isOwner = memberRoleQuery.data?.role === 'owner';

  const formSchema = useMemo(() => createEditStaffFormSchema(t), [t]);

  const form = useForm<EditStaffDialogFormSchema>({
    defaultValues: {
      role: 'dentist'
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const updateMemberRoleMutation = clinics.useUpdateClinicMemberRole({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.updateSuccess'));
    }
  });

  const removeClinicMemberMutation = clinics.useRemoveClinicMember({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.removeSuccess'));
      closeDialog();
    }
  });

  useEffect(() => {
    if (selectedStaff) {
      form.reset({
        role: selectedStaff.currentRole
      });
    }
  }, [selectedStaff, form]);

  const openDialog = (staff: EditStaffData) => {
    if (!isOwner) {
      toast.error(t('staff.editStaffDialog.ownerOnly'));
      return;
    }
    setSelectedStaff(staff);
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
    setShowRemoveConfirm(false);
    setTimeout(() => {
      setSelectedStaff(null);
      form.reset({ role: 'dentist' });
    }, 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedStaff) return;

    try {
      if (values.role !== selectedStaff.currentRole) {
        await updateMemberRoleMutation.mutateAsync({
          role: values.role,
          memberId: selectedStaff.memberId,
          organizationId: activeClinicQuery.data?.id ?? null
        });
      }
      closeDialog();
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  const handleRemove = async () => {
    if (!selectedStaff) return;

    try {
      await removeClinicMemberMutation.mutateAsync({
        memberIdOrEmail: selectedStaff.email,
        organizationId: activeClinicQuery.data?.id ?? null
      });
    } catch (error) {
      handleFormApiError(error, form);
    }
  };

  const openRemoveConfirm = () => setShowRemoveConfirm(true);
  const closeRemoveConfirm = () => setShowRemoveConfirm(false);

  const isSubmitting =
    updateMemberRoleMutation.isPending || removeClinicMemberMutation.isPending;

  const isCurrentUserSelected =
    selectedStaff?.userId === memberRoleQuery.data?.userId;

  return {
    isOpen,
    isOwner,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    selectedStaff,
    showRemoveConfirm,
    openRemoveConfirm,
    closeRemoveConfirm,
    handleRemove,
    isCurrentUserSelected
  };
}
