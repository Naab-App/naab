import { useEffect, useMemo, useState } from 'react';
import { hooks as adminUsersHooks } from '@/lib/convex/data/admin-users';
import type { AdminUserClinicListItem } from '@/lib/convex/data/admin-users/types';
import { hooks as subscriptionsHooks } from '@/lib/convex/data/subscriptions';
import { handleError } from '@/lib/errors';
import type { SubscriptionPlanId } from '@naab/shared/subscriptions';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import type { AdminUser } from '@/hooks/pages/_admin/users';
import {
  isActiveFreeTrial,
  isClinicAccessBlocked
} from '@/utils/pages/_admin/admin-user-subscription';

export type ManageClinicPlanOption = SubscriptionPlanId;

interface UseManageClinicPlanDialogProps {
  isOpen: boolean;
  user: AdminUser;
  onClose: () => void;
}

function parseExtendTrialDays(value: string): number | null {
  const days = Number(value);
  if (!Number.isInteger(days) || days < 1) {
    return null;
  }

  return days;
}

export function useManageClinicPlanDialog(
  props: UseManageClinicPlanDialogProps
) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [pendingPlans, setPendingPlans] = useState<
    Record<string, ManageClinicPlanOption>
  >({});
  const [extendTrialDays, setExtendTrialDays] = useState('');
  const debouncedSearch = useDebounce(search, SEARCH_INPUT_DEBOUNCE_MS);

  const clinicsQuery = adminUsersHooks.useGetAdminUserClinics(props.user.id, {
    enabled: props.isOpen
  });
  const adminActivatePlan = subscriptionsHooks.useAdminActivateClinicPlan();
  const endUserTrial = subscriptionsHooks.useAdminEndUserTrial();
  const setUserSubscriptionEnded =
    subscriptionsHooks.useAdminSetUserSubscriptionEnded();
  const extendUserTrial = subscriptionsHooks.useAdminExtendUserTrial();

  const allClinics = clinicsQuery.data ?? [];
  const isClinicsListLoading = props.isOpen && clinicsQuery.isPending;
  const isProcessing =
    adminActivatePlan.isPending ||
    endUserTrial.isPending ||
    setUserSubscriptionEnded.isPending ||
    extendUserTrial.isPending;

  const accountTrialClinicId = useMemo(() => {
    const trialingClinic = allClinics.find((clinic) =>
      isActiveFreeTrial(clinic.subscription)
    );

    return trialingClinic?.id ?? null;
  }, [allClinics]);

  const filteredClinics = useMemo(() => {
    const needle = debouncedSearch.trim().toLowerCase();
    if (!needle) {
      return allClinics;
    }

    return allClinics.filter((clinic) =>
      clinic.name.toLowerCase().includes(needle)
    );
  }, [allClinics, debouncedSearch]);

  const isClinicPlanDirty = (clinic: AdminUserClinicListItem) => {
    const pending = pendingPlans[clinic.id];

    return !!pending && pending !== clinic.subscription?.plan;
  };

  const dirtyClinics = useMemo(
    () => allClinics.filter(isClinicPlanDirty),
    [allClinics, pendingPlans]
  );

  const extendTrialDaysParsed = parseExtendTrialDays(extendTrialDays);
  const canExtendTrial =
    accountTrialClinicId !== null &&
    extendTrialDaysParsed !== null &&
    !extendUserTrial.isPending;
  const canSave = dirtyClinics.length > 0 && !isProcessing;

  const resetDialogState = () => {
    setSearch('');
    setPendingPlans({});
    setExtendTrialDays('');
  };

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }
    resetDialogState();
  }, [props.isOpen, props.user.id]);

  useEffect(() => {
    if (isClinicsListLoading) {
      return;
    }
    const validIds = new Set(allClinics.map((clinic) => clinic.id));
    setPendingPlans((prev) => {
      const next = Object.fromEntries(
        Object.entries(prev).filter(([clinicId]) => validIds.has(clinicId))
      ) as Record<string, ManageClinicPlanOption>;

      return Object.keys(next).length === Object.keys(prev).length ? prev : next;
    });
  }, [allClinics, isClinicsListLoading]);

  const handlePlanChange = (clinicId: string, plan: ManageClinicPlanOption) => {
    setPendingPlans((prev) => ({ ...prev, [clinicId]: plan }));
  };

  const handleExtendTrial = () => {
    if (!canExtendTrial) {
      return;
    }

    extendUserTrial.mutate(
      {
        userId: props.user.id,
        days: extendTrialDaysParsed
      },
      {
        onSuccess: () => {
          setExtendTrialDays('');
          toast.success(
            t('adminUsers.managePlanDialog.extendTrialSaved', {
              count: extendTrialDaysParsed
            })
          );
        },
        onError: (error) => handleError(error)
      }
    );
  };

  const handleToggleClinicAccess = (clinic: AdminUserClinicListItem) => {
    const accessBlocked = isClinicAccessBlocked(clinic.subscription);
    const nextBlocked = !accessBlocked;

    if (nextBlocked && isActiveFreeTrial(clinic.subscription)) {
      endUserTrial.mutate(
        { userId: props.user.id },
        {
          onSuccess: () => {
            toast.success(t('adminUsers.managePlanDialog.accessBlocked'));
          },
          onError: (error) => handleError(error)
        }
      );

      return;
    }

    setUserSubscriptionEnded.mutate(
      {
        userId: props.user.id,
        clinicId: clinic.id,
        ended: nextBlocked
      },
      {
        onSuccess: () => {
          toast.success(
            t(
              nextBlocked
                ? 'adminUsers.managePlanDialog.accessBlocked'
                : 'adminUsers.managePlanDialog.accessRestored'
            )
          );
        },
        onError: (error) => handleError(error)
      }
    );
  };

  const handleSave = () => {
    if (!canSave) {
      return;
    }

    const dirtyClinicsToSave = dirtyClinics;
    const pendingPlansToSave = pendingPlans;

    props.onClose();
    resetDialogState();

    void Promise.all(
      dirtyClinicsToSave.map((clinic) =>
        adminActivatePlan.mutateAsync({
          clinicId: clinic.id,
          plan: pendingPlansToSave[clinic.id],
          endFreeTrial: isActiveFreeTrial(clinic.subscription)
        })
      )
    )
      .then(() => {
        toast.success(
          t('adminUsers.managePlanDialog.saved', {
            count: dirtyClinicsToSave.length
          })
        );
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      props.onClose();
      resetDialogState();
    }
  };

  return {
    userName: props.user.name,
    search,
    onSearchChange: setSearch,
    shouldShowSearch: allClinics.length >= 3,
    clinics: filteredClinics,
    hasClinics: allClinics.length > 0,
    isLoading: isClinicsListLoading,
    isProcessing,
    pendingPlans,
    onPlanChange: handlePlanChange,
    isDirty: isClinicPlanDirty,
    canSave,
    handleSave,
    handleOpenChange,
    accountTrialClinicId,
    extendTrialDays,
    onExtendTrialDaysChange: setExtendTrialDays,
    canExtendTrial,
    onExtendTrial: handleExtendTrial,
    onToggleClinicAccess: handleToggleClinicAccess
  };
}
