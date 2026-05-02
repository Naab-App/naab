import { useTranslation } from 'react-i18next';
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
        <ProfileRow
          label={t('settings.clinic.transferOwnership.label')}
          value={
            <span className="text-text-secondary text-sm">
              {t('settings.clinic.transferOwnership.description')}
            </span>
          }
          action={{
            label: t('settings.clinic.transferOwnership.action'),
            onClick: props.clinic.handleTransferOwnership,
            disabled: !props.clinic.hasEligibleOwners,
            disabledReason: props.clinic.transferDisabledReason,
            variant: 'outline'
          }}
        />
      )}
      <div className="flex min-w-0 items-center justify-between gap-3 py-3 md:py-4 border-b border-border-default last:border-b-0 overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-hidden">
          <span className="shrink-0 text-xs md:text-sm text-text-secondary">
            {t('settings.clinic.defaultBranchFilter.label')}
          </span>
          <span className="text-sm md:text-base text-text-primary">
            {t('settings.clinic.defaultBranchFilter.description')}
          </span>
        </div>
        <Select
          value={props.clinic.stockBranchScope}
          onValueChange={props.clinic.setStockBranchScope}
        >
          <SelectTrigger className="w-32 md:w-40">
            <SelectValue
              placeholder={t('settings.clinic.defaultBranchFilter.placeholder')}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={props.clinic.allBranchStockScopeValue}>
              {t('settings.clinic.defaultBranchFilter.allBranches')}
            </SelectItem>
            {props.clinic.branchStockScopeBranches.map((branch) => (
              <SelectItem key={branch.id} value={branch.id}>
                {branch.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
