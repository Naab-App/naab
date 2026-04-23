import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
import { useClinicLogoUpload } from '@/hooks/pages/_app/settings/clinic-logo-upload';
import { useEditClinicNameDialog } from '@/hooks/pages/_app/settings/edit-clinic-name-dialog';
import { useTransferOwnershipDialog } from '@/hooks/pages/_app/settings/transfer-ownership-dialog';

interface ClinicSettingsPropsHook {
  isOwner: boolean;
}

export type ClinicSettingsHook = ReturnType<typeof useClinicSettings>;

export function useClinicSettings(props: ClinicSettingsPropsHook) {
  const { t } = useTranslation();
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();

  const activeClinicData = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );

  const eligibleOwnersData = useQuery(
    convexApi.accountDeletion.getEligibleOwners,
    props.isOwner && !convexAuthedQuerySkip ? {} : 'skip'
  );

  const clinic = activeClinicData;

  const hasEligibleOwners =
    (props.isOwner &&
      !convexAuthedQuerySkip &&
      eligibleOwnersData === undefined) ||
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
    clinicData,
    logoUpload,
    editNameDialog,
    transferOwnershipDialog,
    hasEligibleOwners,
    transferDisabledReason,
    handleEditName: editNameDialog.openDialog,
    handleTransferOwnership: transferOwnershipDialog.openDialog
  };
}
