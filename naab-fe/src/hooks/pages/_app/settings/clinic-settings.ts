import { useCallback, useEffect, useRef } from 'react';
import { hooks as branchHooks } from '@/lib/convex/data/branches';
import type { BranchCollectionResponse } from '@/lib/convex/data/branches/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useTranslation } from 'react-i18next';
import { getSingleBranchModeBranch } from '@/hooks/common/default-branch';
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
  const singleBranchModeBranch = getSingleBranchModeBranch(
    branchesQuery.data ?? EMPTY_BRANCH_STOCK_SCOPE_BRANCHES
  );
  const previousSingleBranchIdRef = useRef<string | null>(null);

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
    if (!clinic?.id || branchesQuery.data === undefined) {
      return;
    }

    if (singleBranchModeBranch) {
      previousSingleBranchIdRef.current = singleBranchModeBranch.id;

      if (stockBranchScope !== singleBranchModeBranch.id) {
        setStockBranchScope(clinic.id, singleBranchModeBranch.id);
      }

      return;
    }

    const previousSingleBranchId = previousSingleBranchIdRef.current;

    if (
      branchStockScopeBranches.length > 1 &&
      previousSingleBranchId &&
      stockBranchScope === previousSingleBranchId
    ) {
      previousSingleBranchIdRef.current = null;
      setStockBranchScope(clinic.id, ALL_BRANCH_STOCK_SCOPE_VALUE);

      return;
    }

    if (
      stockBranchScope === ALL_BRANCH_STOCK_SCOPE_VALUE ||
      isSelectedBranchAvailable
    ) {
      return;
    }

    setStockBranchScope(clinic.id, ALL_BRANCH_STOCK_SCOPE_VALUE);
  }, [
    branchStockScopeBranches.length,
    branchesQuery.data,
    clinic?.id,
    isSelectedBranchAvailable,
    setStockBranchScope,
    singleBranchModeBranch,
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
    isSingleBranchMode: !!singleBranchModeBranch,
    handleEditName: editNameDialog.openDialog,
    handleTransferOwnership: transferOwnershipDialog.openDialog
  };
}
