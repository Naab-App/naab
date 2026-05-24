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
import { useTabClinic } from '@/hooks/pages/_app/settings/tab-clinic';

interface TabClinicProps {
  clinic: ClinicSettingsHook;
}

export function TabClinic(props: TabClinicProps) {
  const tabClinic = useTabClinic({ clinic: props.clinic });

  return (
    <div className="flex flex-col">
      <ClinicLogo clinic={tabClinic.clinic} />
      <ProfileRow
        label={tabClinic.clinicNameLabel}
        value={tabClinic.clinic.clinicData.name || '-'}
        action={
          tabClinic.isOwner
            ? {
                label: tabClinic.changeLabel,
                onClick: tabClinic.clinic.handleEditName
              }
            : undefined
        }
      />
      {tabClinic.isOwner && (
        <SettingsDescriptionRow
          title={tabClinic.transferOwnership.label}
          description={tabClinic.transferOwnership.description}
          bordered
          action={{
            label: tabClinic.transferOwnership.action,
            onClick: tabClinic.clinic.handleTransferOwnership,
            disabled: !tabClinic.clinic.hasEligibleOwners,
            disabledReason: tabClinic.clinic.transferDisabledReason,
            variant: 'outline'
          }}
        />
      )}
      {!tabClinic.clinic.isSingleBranchMode && (
        <SettingsDescriptionRow
          title={tabClinic.defaultBranchFilter.label}
          description={tabClinic.defaultBranchFilter.description}
          bordered
        >
          <Select
            value={tabClinic.clinic.stockBranchScope}
            onValueChange={tabClinic.clinic.setStockBranchScope}
          >
            <SelectTrigger className="w-32 md:w-40">
              <SelectValue
                placeholder={tabClinic.defaultBranchFilter.placeholder}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={tabClinic.clinic.allBranchStockScopeValue}>
                <TruncateText>
                  {tabClinic.defaultBranchFilter.allBranches}
                </TruncateText>
              </SelectItem>
              {tabClinic.clinic.branchStockScopeBranches.map((branch) => (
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
