import { useCallback, useEffect, useMemo, useState } from 'react';
import { hooks as adminUsersHooks } from '@/lib/convex/data/admin-users';
import type { AdminUserClinicListItem } from '@/lib/convex/data/admin-users/types';
import type { AdminUser } from '@/hooks/pages/_admin/users';

interface UseImpersonateUserDialogProps {
  isOpen: boolean;
  user: AdminUser;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (clinicId: string) => Promise<void>;
}

export type ImpersonateUserDialogHook = ReturnType<
  typeof useImpersonateUserDialog
>;

export function useImpersonateUserDialog(props: UseImpersonateUserDialogProps) {
  const [selectedClinicId, setSelectedClinicId] = useState('');
  const clinicsQuery = adminUsersHooks.useGetAdminUserClinics(props.user.id, {
    enabled: props.isOpen
  });
  const onClose = props.onClose;
  const onConfirm = props.onConfirm;
  const clinics = useMemo(() => clinicsQuery.data ?? [], [clinicsQuery.data]);
  const selectedClinic = useMemo(
    () =>
      clinics.find(
        (clinic: AdminUserClinicListItem) => clinic.id === selectedClinicId
      ) ?? null,
    [clinics, selectedClinicId]
  );
  const canSubmit =
    props.isOpen &&
    !props.isProcessing &&
    !clinicsQuery.isPending &&
    !!selectedClinic;

  useEffect(() => {
    if (!props.isOpen) {
      setSelectedClinicId('');

      return;
    }

    setSelectedClinicId((current) => current || (clinics[0]?.id ?? ''));
  }, [clinics, props.isOpen]);

  const handleClinicChange = useCallback((clinicId: string) => {
    setSelectedClinicId(clinicId);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!canSubmit || !selectedClinic) {
      return;
    }

    await onConfirm(selectedClinic.id);
  }, [canSubmit, onConfirm, selectedClinic]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose();
      }
    },
    [onClose]
  );

  return {
    clinics,
    selectedClinicId,
    isLoading: props.isOpen && clinicsQuery.isPending,
    canSubmit,
    handleClinicChange,
    handleConfirm,
    handleOpenChange
  };
}
