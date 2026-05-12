import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { ClinicLogo } from '@/components/pages/_app/settings/tab-clinic/clinic-logo';
import { ProfileRow } from '@/components/pages/_app/settings/tab-profile/profile-row';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';

interface TabClinicProps {
  clinic: ClinicSettingsHook;
}

export function TabClinic(props: TabClinicProps) {
  const { t } = useTranslation();
  const isOwner = props.clinic.isOwner;

  return (
    <div className="flex flex-col">
      <ClinicLogo clinic={props.clinic} />
      <ProfileRow
        label={t('settings.clinic.clinicName')}
        value={props.clinic.clinicData.name || '-'}
        action={
          isOwner
            ? {
                label: t('settings.clinic.change'),
                onClick: props.clinic.handleEditName
              }
            : undefined
        }
      />
      {isOwner && (
        <SettingsDescriptionRow
          title={t('settings.clinic.transferOwnership.label')}
          description={t('settings.clinic.transferOwnership.description')}
          bordered
          action={{
            label: t('settings.clinic.transferOwnership.action'),
            onClick: props.clinic.handleTransferOwnership,
            disabled: !props.clinic.hasEligibleOwners,
            disabledReason: props.clinic.transferDisabledReason,
            variant: 'outline'
          }}
        />
      )}
      {!props.clinic.isSingleBranchMode && (
        <SettingsDescriptionRow
          title={t('settings.clinic.defaultBranchFilter.label')}
          description={t('settings.clinic.defaultBranchFilter.description')}
          bordered
        >
          <Select
            value={props.clinic.stockBranchScope}
            onValueChange={props.clinic.setStockBranchScope}
          >
            <SelectTrigger className="w-32 md:w-40">
              <SelectValue
                placeholder={t(
                  'settings.clinic.defaultBranchFilter.placeholder'
                )}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={props.clinic.allBranchStockScopeValue}>
                <TruncateText>
                  {t('settings.clinic.defaultBranchFilter.allBranches')}
                </TruncateText>
              </SelectItem>
              {props.clinic.branchStockScopeBranches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  <TruncateText>{branch.name}</TruncateText>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsDescriptionRow>
      )}
    </div>
  );
}
