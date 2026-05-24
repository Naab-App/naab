import { useCallback, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import type { DentistListItem } from '@/lib/convex/data/dentists/types';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { useQuery } from '@/lib/convex/hooks';
import { handleError } from '@/lib/errors';
import { EDITABLE_STAFF_ROLES } from '@/constants/pages/_app/staff';
import {
  type EditStaffDialogFormSchema,
  type StaffRole,
  createEditStaffFormSchema
} from '@/schemas/pages/_app/staff/edit-staff-dialog';

function toEditStaffFormRole(
  role: StaffRole
): EditStaffDialogFormSchema['role'] {
  return (EDITABLE_STAFF_ROLES as readonly StaffRole[]).includes(role)
    ? (role as EditStaffDialogFormSchema['role'])
    : 'dentist';
}
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { getDeleteStaffRestriction } from '@/hooks/pages/_app/staff/delete-staff-dialog';

export type UseEditStaffDialogHook = ReturnType<typeof useEditStaffDialog>;

interface EditStaffData {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  image?: string;
  currentRole: StaffRole;
  isDentist: boolean;
  dentistId?: string;
  color?: string | null;
}

interface EditStaffDialogPropsHook {
  dentistsData: { data: DentistListItem[] } | null;
}

export function useEditStaffDialog(props: EditStaffDialogPropsHook) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<EditStaffData | null>(
    null
  );
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  const currentUser = authHooks.useGetCurrentUser().data;
  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinic?.id ?? null;
  const membershipContextQuery = staffHooks.useGetStaffContext({
    enabled: !!activeClinicId
  });
  const currentUserRole = membershipContextQuery.data?.role ?? null;
  const roles = useQuery(
    convexApi.roles.listForClinic,
    !activeClinicId ? 'skip' : {}
  );
  const formSchema = useMemo(() => createEditStaffFormSchema(t), [t]);

  const form = useAppForm<EditStaffDialogFormSchema>({
    defaultValues: {
      role: 'dentist'
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const updateMemberRole = staffHooks.useUpdateStaffRole();
  const removeClinicMember = staffHooks.useRemoveStaffMember();
  const promoteMember = dentistsHooks.usePromoteMember();

  const selectedDentist = useMemo(() => {
    if (!selectedStaff || !props.dentistsData?.data) return undefined;

    return props.dentistsData.data.find(
      (d) => d.userId === selectedStaff.userId
    );
  }, [selectedStaff, props.dentistsData]);

  const dentistColor = selectedDentist?.color ?? selectedStaff?.color ?? null;

  const dentistToggleDisabledReason = useMemo(() => {
    if (!selectedStaff) return null;
    if (selectedStaff.currentRole === 'dentist') {
      return t('staff.editStaffDialog.dentistRoleNote');
    }

    return null;
  }, [selectedStaff, t]);

  const openDialog = (staff: EditStaffData) => {
    setSelectedStaff(staff);
    form.reset({ role: toEditStaffFormRole(staff.currentRole) });
    setShowRemoveConfirm(false);
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedStaff || !activeClinicId) return;

    closeDialog();

    if (values.role !== selectedStaff.currentRole) {
      const roleDoc = roles?.find((r) => r.name === values.role);
      if (!roleDoc) {
        toast.error(t('staff.editStaffDialog.validation.roleRequired'));

        return;
      }

      try {
        await updateMemberRole.mutateAsync({
          memberId: selectedStaff.memberId,
          body: { roleId: roleDoc._id, roleName: roleDoc.name }
        });
        toast.success(t('staff.editStaffDialog.updateSuccess'));
      } catch (error) {
        handleError(error, { form });
      }
    }
  });

  const handleRemove = async () => {
    if (!selectedStaff || !activeClinicId) return;
    const restriction = getDeleteStaffRestriction(
      { odataUserId: selectedStaff.userId, role: selectedStaff.currentRole },
      currentUser?._id,
      currentUserRole
    );
    if (restriction !== null) return;

    closeDialog();
    try {
      await removeClinicMember.mutateAsync(selectedStaff.memberId);
      toast.success(t('staff.editStaffDialog.removeSuccess'));
    } catch (error) {
      handleError(error);
    }
  };

  const handleAddAsDentist = useCallback(() => {
    if (!selectedStaff || !activeClinicId) return;

    void (async () => {
      try {
        await promoteMember.mutateAsync({
          memberId: selectedStaff.memberId
        });
        toast.success(t('staff.editStaffDialog.addDentistSuccess'));
      } catch (error) {
        handleError(error);
      }
    })();
  }, [activeClinicId, promoteMember, selectedStaff, t]);

  const selectedStaffDeleteRestriction = selectedStaff
    ? getDeleteStaffRestriction(
        { odataUserId: selectedStaff.userId, role: selectedStaff.currentRole },
        currentUser?._id,
        currentUserRole
      )
    : null;
  const canRemoveSelectedStaff =
    !!selectedStaff && selectedStaffDeleteRestriction === null;
  const openRemoveConfirm = () => {
    if (!canRemoveSelectedStaff) return;
    setShowRemoveConfirm(true);
  };
  const closeRemoveConfirm = () => setShowRemoveConfirm(false);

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
    canRemoveSelectedStaff,
    dentistColor,
    dentistToggleDisabledReason,
    handleAddAsDentist
  };
}
