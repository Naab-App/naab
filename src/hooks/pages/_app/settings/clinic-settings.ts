import { useCallback, useEffect } from 'react';
import { hooks as branchHooks } from '@/lib/convex/data/branches';
import type { BranchCollectionResponse } from '@/lib/convex/data/branches/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useTranslation } from 'react-i18next';
import { useClinicLogoUpload } from '@/hooks/pages/_app/settings/clinic-logo-upload';
import { useEditClinicNameDialog } from '@/hooks/pages/_app/settings/edit-clinic-name-dialog';
import { useTransferOwnershipDialog } from '@/hooks/pages/_app/settings/transfer-ownership-dialog';
import {
  ALL_BRANCH_STOCK_SCOPE_VALUE,
  useStockBranchScopeStore
} from '@/stores/stock-branch-scope';

const EMPTY_BRANCH_STOCK_SCOPE_BRANCHES: BranchCollectionResponse = [];

interface ClinicSettingsPropsHook {
  isOwner: boolean;
}

export type ClinicSettingsHook = ReturnType<typeof useClinicSettings>;

export function useClinicSettings(props: ClinicSettingsPropsHook) {
  const { t } = useTranslation();

  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const clinic = activeClinicData;
  const branchesQuery = branchHooks.useGetBranchCollection(
    clinic?.id ? { clinicId: clinic.id } : undefined,
    { enabled: !!clinic?.id }
  );
  const eligibleOwnersData = clinicHooks.useGetEligibleOwners({
    enabled: props.isOwner
  }).data;
  const stockBranchScope = useStockBranchScopeStore((state) =>
    clinic?.id
      ? (state.scopesByClinicId[clinic.id] ?? ALL_BRANCH_STOCK_SCOPE_VALUE)
      : ALL_BRANCH_STOCK_SCOPE_VALUE
  );
  const setStockBranchScope = useStockBranchScopeStore(
    (state) => state.setStockBranchScope
  );

  const hasEligibleOwners =
    (props.isOwner && eligibleOwnersData === undefined) ||
    (eligibleOwnersData?.owners ?? []).length > 0;
  const transferDisabledReason = hasEligibleOwners
    ? null
    : t('settings.clinic.transferOwnership.noEligibleOwners');

  const clinicData = {
    id: clinic?.id ?? '',
    name: clinic?.name ?? '',
    slug: clinic?.slug ?? '',
    logo: clinic?.logo ?? null
  };

  const logoUpload = useClinicLogoUpload({
    clinicId: clinicData.id
  });
  const editNameDialog = useEditClinicNameDialog({
    currentName: clinicData.name
  });
  const transferOwnershipDialog = useTransferOwnershipDialog();

  const branchStockScopeBranches =
    branchesQuery.data ?? EMPTY_BRANCH_STOCK_SCOPE_BRANCHES;
  const isSelectedBranchAvailable =
    stockBranchScope === ALL_BRANCH_STOCK_SCOPE_VALUE ||
    branchesQuery.data === undefined ||
    branchStockScopeBranches.some((branch) => branch.id === stockBranchScope);
  const effectiveStockBranchScope = isSelectedBranchAvailable
    ? stockBranchScope
    : ALL_BRANCH_STOCK_SCOPE_VALUE;

  useEffect(() => {
    if (
      !clinic?.id ||
      branchesQuery.data === undefined ||
      stockBranchScope === ALL_BRANCH_STOCK_SCOPE_VALUE ||
      isSelectedBranchAvailable
    ) {
      return;
    }

    setStockBranchScope(clinic.id, ALL_BRANCH_STOCK_SCOPE_VALUE);
  }, [
    branchesQuery.data,
    clinic?.id,
    isSelectedBranchAvailable,
    setStockBranchScope,
    stockBranchScope
  ]);

  const handleStockBranchScopeChange = useCallback(
    (scope: string) => {
      if (!clinic?.id) {
        return;
      }

      setStockBranchScope(clinic.id, scope);
    },
    [clinic?.id, setStockBranchScope]
  );

  return {
    isOwner: props.isOwner,
    clinicData,
    logoUpload,
    editNameDialog,
    transferOwnershipDialog,
    hasEligibleOwners,
    transferDisabledReason,
    stockBranchScope: effectiveStockBranchScope,
    setStockBranchScope: handleStockBranchScopeChange,
    allBranchStockScopeValue: ALL_BRANCH_STOCK_SCOPE_VALUE,
    branchStockScopeBranches,
    handleEditName: editNameDialog.openDialog,
    handleTransferOwnership: transferOwnershipDialog.openDialog
  };
}
