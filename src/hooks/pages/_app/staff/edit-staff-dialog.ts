import { useCallback, useMemo, useState } from 'react';
import { type ConvexDentistDto, api as convexApi } from '@/lib/convex/api';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type EditStaffDialogFormSchema,
  type StaffRole,
  createEditStaffFormSchema
} from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type UseEditStaffDialogHook = ReturnType<typeof useEditStaffDialog>;

export interface EditStaffData {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  image?: string;
  currentRole: StaffRole;
  isDentist: boolean;
  dentistId?: string;
}

interface EditStaffDialogPropsHook {
  dentistsData: { data: ConvexDentistDto[] } | null;
}

export function useEditStaffDialog(props: EditStaffDialogPropsHook) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<EditStaffData | null>(
    null
  );
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showRemoveDentistConfirm, setShowRemoveDentistConfirm] =
    useState(false);
  const [pendingDentistRemoval, setPendingDentistRemoval] = useState(false);

  const currentUser = useQuery(convexApi.users.getCurrentUser, {});
  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const activeClinicId = activeClinic?.id ?? null;
  const roles = useQuery(
    convexApi.roles.listForClinic,
    !activeClinicId ? 'skip' : {}
  );
  const formSchema = useMemo(() => createEditStaffFormSchema(t), [t]);

  const form = useForm<EditStaffDialogFormSchema>({
    defaultValues: {
      role: 'dentist'
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const updateMemberRole = useMutation(convexApi.clinicMembers.updateRole);
  const removeClinicMember = useMutation(convexApi.clinicMembers.remove);
  const promoteMember = useMutation(convexApi.dentists.promoteMember);
  const removeDentist = useMutation(convexApi.dentists.remove);

  const isDentist = useMemo(() => {
    if (!selectedStaff || !props.dentistsData?.data) return false;

    return props.dentistsData.data.some(
      (d) => d.userId === selectedStaff.userId
    );
  }, [selectedStaff, props.dentistsData]);

  const dentistId = useMemo(() => {
    if (!selectedStaff || !props.dentistsData?.data) return undefined;

    return props.dentistsData.data.find(
      (d) => d.userId === selectedStaff.userId
    )?.id;
  }, [selectedStaff, props.dentistsData]);

  const canToggleDentist = useMemo(() => {
    if (!selectedStaff) return false;
    if (selectedStaff.currentRole === 'dentist') return false;

    return true;
  }, [selectedStaff]);

  const dentistToggleDisabledReason = useMemo(() => {
    if (!selectedStaff) return null;
    if (selectedStaff.currentRole === 'dentist') {
      return t('staff.editStaffDialog.dentistRoleNote');
    }

    return null;
  }, [selectedStaff, t]);

  const openDialog = (staff: EditStaffData) => {
    setSelectedStaff(staff);
    form.reset({ role: staff.currentRole });
    setPendingDentistRemoval(false);
    setShowRemoveConfirm(false);
    setShowRemoveDentistConfirm(false);
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedStaff || !activeClinicId) return;

    if (pendingDentistRemoval && isDentist) {
      setShowRemoveDentistConfirm(true);

      return;
    }

    closeDialog();

    if (values.role !== selectedStaff.currentRole) {
      const roleDoc = roles?.find((r) => r.name === values.role);
      if (!roleDoc) {
        toast.error(t('staff.editStaffDialog.validation.roleRequired'));

        return;
      }

      try {
        await updateMemberRole({
          memberId: selectedStaff.memberId,
          roleId: roleDoc._id
        });
        toast.success(t('staff.editStaffDialog.updateSuccess'));
      } catch (error) {
        handleConvexError(error, { form });
      }
    }
  });

  const handleRemove = async () => {
    if (!selectedStaff || !activeClinicId) return;

    closeDialog();
    try {
      await removeClinicMember({
        memberId: selectedStaff.memberId
      });
      toast.success(t('staff.editStaffDialog.removeSuccess'));
    } catch (error) {
      handleConvexError(error);
    }
  };

  const handleAddAsDentist = useCallback(() => {
    if (!selectedStaff || !activeClinicId) return;

    void (async () => {
      try {
        await promoteMember({
          memberId: selectedStaff.memberId
        });
        toast.success(t('staff.editStaffDialog.addDentistSuccess'));
      } catch (error) {
        handleConvexError(error);
      }
    })();
  }, [activeClinicId, promoteMember, selectedStaff, t]);

  const handleRemoveFromDentists = async () => {
    if (!selectedStaff || !dentistId || !activeClinicId) return;

    const values = form.getValues();
    closeDialog();
    try {
      await removeDentist({
        dentistId
      });
      toast.success(t('staff.editStaffDialog.removeDentistSuccess'));

      if (values.role !== selectedStaff.currentRole) {
        const roleDoc = roles?.find((role) => role.name === values.role);
        if (roleDoc) {
          await updateMemberRole({
            memberId: selectedStaff.memberId,
            roleId: roleDoc._id
          });
        }
      }
    } catch (error) {
      handleConvexError(error);
    }
  };

  const openRemoveConfirm = () => setShowRemoveConfirm(true);
  const closeRemoveConfirm = () => setShowRemoveConfirm(false);

  const openRemoveDentistConfirm = () => setShowRemoveDentistConfirm(true);
  const closeRemoveDentistConfirm = () => setShowRemoveDentistConfirm(false);

  const isCurrentUserSelected = selectedStaff?.userId === currentUser?._id;

  return {
    isOpen,
    canUpdateRoles: true,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    selectedStaff,
    showRemoveConfirm,
    openRemoveConfirm,
    closeRemoveConfirm,
    handleRemove,
    isCurrentUserSelected,
    isDentist,
    dentistId,
    canToggleDentist,
    dentistToggleDisabledReason,
    showRemoveDentistConfirm,
    openRemoveDentistConfirm,
    closeRemoveDentistConfirm,
    handleAddAsDentist,
    handleRemoveFromDentists
  };
}
