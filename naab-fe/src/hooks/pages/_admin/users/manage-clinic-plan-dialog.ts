import { useCallback, useEffect, useMemo, useState } from 'react';
import { hooks as adminUsersHooks } from '@/lib/convex/data/admin-users';
import type { AdminUserClinicListItem } from '@/lib/convex/data/admin-users/types';
import { hooks as subscriptionsHooks } from '@/lib/convex/data/subscriptions';
import { handleError } from '@/lib/errors';
import { SUBSCRIPTION_PLAN_IDS } from '@naab/shared/subscriptions';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import type { AdminUser } from '@/@types/pages/_admin/admin-user';
import {
  isActiveFreeTrial,
  isClinicAccessBlocked
} from '@/utils/pages/_admin/admin-user-subscription';

const PLAN_OPTIONS = SUBSCRIPTION_PLAN_IDS;
const CLINIC_SEARCH_THRESHOLD = 3;

export type ManageClinicPlanOption = (typeof PLAN_OPTIONS)[number];

interface UseManageClinicPlanDialogProps {
  isOpen: boolean;
  user: AdminUser;
  onClose: () => void;
}

function filterClinicsBySearch(
  clinics: AdminUserClinicListItem[],
  search: string
): AdminUserClinicListItem[] {
  const needle = search.trim().toLowerCase();
  if (!needle) {
    return clinics;
  }

  return clinics.filter((clinic) =>
    clinic.name.toLowerCase().includes(needle)
  );
}

function findAccountTrialClinicId(
  clinics: AdminUserClinicListItem[]
): string | null {
  const trialingClinic = clinics.find((clinic) =>
    isActiveFreeTrial(clinic.subscription)
  );

  return trialingClinic?.id ?? null;
}

function isClinicPlanDirty(
  clinic: AdminUserClinicListItem,
  pendingPlans: Record<string, ManageClinicPlanOption>
): boolean {
  const pending = pendingPlans[clinic.id];
  if (!pending) {
    return false;
  }

  return pending !== clinic.subscription?.plan;
}

function prunePendingPlans(
  prev: Record<string, ManageClinicPlanOption>,
  clinicIds: Iterable<string>
): Record<string, ManageClinicPlanOption> {
  const validIds = new Set(clinicIds);
  let changed = false;
  const next: Record<string, ManageClinicPlanOption> = {};

  for (const [clinicId, plan] of Object.entries(prev)) {
    if (validIds.has(clinicId)) {
      next[clinicId] = plan;
    } else {
      changed = true;
    }
  }

  return changed ? next : prev;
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

  const accountTrialClinicId = useMemo(
    () => findAccountTrialClinicId(allClinics),
    [allClinics]
  );

  const filteredClinics = useMemo(
    () => filterClinicsBySearch(allClinics, debouncedSearch),
    [allClinics, debouncedSearch]
  );

  const shouldShowSearch = allClinics.length >= CLINIC_SEARCH_THRESHOLD;

  const dirtyClinics = useMemo(
    () => allClinics.filter((clinic) => isClinicPlanDirty(clinic, pendingPlans)),
    [allClinics, pendingPlans]
  );

  const parsedExtendTrialDays = useMemo(
    () => Number(extendTrialDays),
    [extendTrialDays]
  );
  const canExtendTrial =
    accountTrialClinicId !== null &&
    Number.isInteger(parsedExtendTrialDays) &&
    parsedExtendTrialDays >= 1 &&
    !isProcessing;

  const canSave = dirtyClinics.length > 0 && !isProcessing;

  const resetLocalState = useCallback(() => {
    setSearch('');
    setPendingPlans({});
    setExtendTrialDays('');
  }, []);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    resetLocalState();
  }, [props.isOpen, props.user.id, resetLocalState]);

  useEffect(() => {
    if (isClinicsListLoading) {
      return;
    }

    setPendingPlans((prev) =>
      prunePendingPlans(
        prev,
        allClinics.map((clinic) => clinic.id)
      )
    );
  }, [allClinics, isClinicsListLoading]);

  const isClinicDirty = (clinic: AdminUserClinicListItem) =>
    isClinicPlanDirty(clinic, pendingPlans);

  const handlePlanChange = (clinicId: string, plan: ManageClinicPlanOption) => {
    setPendingPlans((prev) => ({ ...prev, [clinicId]: plan }));
  };

  const handleExtendTrialDaysChange = (value: string) => {
    setExtendTrialDays(value);
  };

  const handleExtendTrial = () => {
    if (!canExtendTrial) {
      return;
    }

    extendUserTrial.mutate(
      {
        userId: props.user.id,
        days: parsedExtendTrialDays
      },
      {
        onSuccess: () => {
          setExtendTrialDays('');
          toast.success(
            t('adminUsers.managePlanDialog.extendTrialSaved', {
              count: parsedExtendTrialDays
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
    resetLocalState();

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
      resetLocalState();
    }
  };

  return {
    userName: props.user.name,
    search,
    onSearchChange: setSearch,
    shouldShowSearch,
    clinics: filteredClinics,
    hasClinics: allClinics.length > 0,
    isLoading: isClinicsListLoading,
    isProcessing,
    pendingPlans,
    onPlanChange: handlePlanChange,
    isDirty: isClinicDirty,
    canSave,
    handleSave,
    handleOpenChange,
    accountTrialClinicId,
    extendTrialDays,
    onExtendTrialDaysChange: handleExtendTrialDaysChange,
    canExtendTrial,
    onExtendTrial: handleExtendTrial,
    onToggleClinicAccess: handleToggleClinicAccess
  };
}
