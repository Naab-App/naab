import { useCallback, useMemo, useState } from 'react';
import {
  api as convexApi,
  type ConvexDentistDto
} from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import {
  type EditStaffDialogFormSchema,
  type StaffRole,
  createEditStaffFormSchema
} from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from 'convex/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscriptionLimit } from '@/hooks/common/subscription-limit';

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

interface UseEditStaffDialogOptions {
  dentistsData: { data: ConvexDentistDto[] } | null;
}

export function useEditStaffDialog(options: UseEditStaffDialogOptions) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<EditStaffData | null>(
    null
  );
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showRemoveDentistConfirm, setShowRemoveDentistConfirm] =
    useState(false);
  const [pendingDentistRemoval, setPendingDentistRemoval] = useState(false);

  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const currentUser = useQuery(
    convexApi.users.getCurrentUser,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const activeClinicId = activeClinic?.id ?? null;
  const roles = useQuery(
    convexApi.roles.listForClinic,
    convexAuthedQuerySkip || !activeClinicId
      ? 'skip'
      : { clinicId: activeClinicId }
  );
  const dentistLimit = useSubscriptionLimit('dentists');

  const canUpdateRoles = true;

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
    if (!selectedStaff || !options.dentistsData?.data) return false;

    return options.dentistsData.data.some(
      (d) => d.userId === selectedStaff.userId
    );
  }, [selectedStaff, options.dentistsData]);

  const dentistId = useMemo(() => {
    if (!selectedStaff || !options.dentistsData?.data) return undefined;

    return options.dentistsData.data.find(
      (d) => d.userId === selectedStaff.userId
    )?.id;
  }, [selectedStaff, options.dentistsData]);

  const canToggleDentist = useMemo(() => {
    if (!selectedStaff) return false;
    if (selectedStaff.currentRole === 'dentist') return false;
    if (!isDentist && !dentistLimit.allowed) return false;

    return true;
  }, [selectedStaff, isDentist, dentistLimit.allowed]);

  const dentistToggleDisabledReason = useMemo(() => {
    if (!selectedStaff) return null;
    if (selectedStaff.currentRole === 'dentist') {
      return t('staff.editStaffDialog.dentistRoleNote');
    }
    if (!isDentist && !dentistLimit.allowed) {
      return dentistLimit.message;
    }

    return null;
  }, [selectedStaff, isDentist, dentistLimit, t]);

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
          clinicId: activeClinicId,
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
        clinicId: activeClinicId,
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
          memberId: selectedStaff.memberId,
          clinicId: activeClinicId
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
        clinicId: activeClinicId,
        dentistId
      });
      toast.success(t('staff.editStaffDialog.removeDentistSuccess'));

      if (values.role !== selectedStaff.currentRole) {
        const roleDoc = roles?.find((role) => role.name === values.role);
        if (roleDoc) {
          await updateMemberRole({
            clinicId: activeClinicId,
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

  const isCurrentUserSelected =
    selectedStaff?.userId === currentUser?._id;

  return {
    isOpen,
    canUpdateRoles,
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
    handleRemoveFromDentists,
    dentistLimit
  };
}
