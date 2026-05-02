import { useState } from 'react';
import { hooks as branchHooks } from '@/lib/convex/data/branches';
import type { BranchCollectionResponse } from '@/lib/convex/data/branches/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useTranslation } from 'react-i18next';
import { useClinicLogoUpload } from '@/hooks/pages/_app/settings/clinic-logo-upload';
import { useEditClinicNameDialog } from '@/hooks/pages/_app/settings/edit-clinic-name-dialog';
import { useTransferOwnershipDialog } from '@/hooks/pages/_app/settings/transfer-ownership-dialog';

const ALL_BRANCH_STOCK_SCOPE_VALUE = '__all_branches__';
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
  const [stockBranchScope, setStockBranchScope] = useState(
    ALL_BRANCH_STOCK_SCOPE_VALUE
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

  return {
    isOwner: props.isOwner,
    clinicData,
    logoUpload,
    editNameDialog,
    transferOwnershipDialog,
    hasEligibleOwners,
    transferDisabledReason,
    stockBranchScope,
    setStockBranchScope,
    allBranchStockScopeValue: ALL_BRANCH_STOCK_SCOPE_VALUE,
    branchStockScopeBranches:
      branchesQuery.data ?? EMPTY_BRANCH_STOCK_SCOPE_BRANCHES,
    handleEditName: editNameDialog.openDialog,
    handleTransferOwnership: transferOwnershipDialog.openDialog
  };
}
