import type { AdminUserClinicListItem } from '@/lib/convex/data/admin-users/types';
import {
  BuildingsIcon,
  CalendarPlusIcon,
  LockKeyIcon,
  LockKeyOpenIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { ClinicAiCreditCard } from '@/components/dialogts/pages/_admin/users/manage-clinic-plan-dialog/clinic-ai-credit-card';
import { SubscriptionPlanPicker } from '@/components/dialogts/pages/_admin/users/manage-clinic-plan-dialog/subscription-plan-picker';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ManageClinicPlanOption } from '@/hooks/pages/_admin/users/manage-clinic-plan-dialog';
import { cn } from '@/utils/common/cn';
import {
  isActiveFreeTrial,
  isClinicAccessBlocked,
  resolveTrialDaysRemaining
} from '@/utils/pages/_admin/admin-user-subscription';

const KNOWN_ROLE_KEYS = new Set([
  'owner',
  'admin',
  'dentist',
  'receptionist',
  'member'
]);

function resolveRoleLabel(
  t: (key: string) => string,
  role: string | null,
  isOwner: boolean
): string {
  if (isOwner) {
    return t('staff.roles.owner');
  }
  if (!role) {
    return t('staff.roles.member');
  }
  const normalized = role.toLowerCase();
  if (KNOWN_ROLE_KEYS.has(normalized)) {
    return t(`staff.roles.${normalized}`);
  }

  return role;
}

function resolveSubscriptionStatusVariant(
  status:
    | NonNullable<AdminUserClinicListItem['subscription']>['status']
    | undefined
): BadgeProps['variant'] {
  if (status === 'active') {
    return 'success';
  }
  if (status === 'trialing') {
    return 'warning';
  }
  if (status === 'past_due') {
    return 'destructive';
  }

  return 'outline';
}

interface ClinicSubscriptionCardProps {
  clinic: AdminUserClinicListItem;
  selectedPlan: ManageClinicPlanOption | null;
  isDirty: boolean;
  isProcessing: boolean;
  showAccountTrialControls: boolean;
  extendTrialDays: string;
  canExtendTrial: boolean;
  onPlanChange: (plan: ManageClinicPlanOption) => void;
  onToggleAccess: () => void;
  onExtendTrialDaysChange: (value: string) => void;
  onExtendTrial: () => void;
  showAiCredits: boolean;
}

export function ClinicSubscriptionCard(props: ClinicSubscriptionCardProps) {
  const { t } = useTranslation();
  const subscription = props.clinic.subscription;
  const subscriptionStatus = subscription?.status ?? 'none';
  const accessBlocked = isClinicAccessBlocked(subscription);
  const clinicOnTrial = isActiveFreeTrial(subscription);
  const trialDaysRemaining = resolveTrialDaysRemaining(subscription);

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-xl border bg-background-base px-3 py-3 transition-all',
        props.isDirty
          ? 'border-primary/50 ring-1 ring-primary/15'
          : 'border-border-default',
        props.isProcessing && 'opacity-60'
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <BuildingsIcon className="size-4.5" weight="duotone" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <TruncateText className="text-sm font-medium text-text-primary">
            {props.clinic.name}
          </TruncateText>
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="text-xs text-text-tertiary">
              {resolveRoleLabel(t, props.clinic.role, props.clinic.isOwner)}
            </span>
            <Badge
              size="sm"
              variant={resolveSubscriptionStatusVariant(subscription?.status)}
            >
              {t(`adminUsers.subscriptionStatus.${subscriptionStatus}`)}
            </Badge>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-text-secondary">
          {t('adminUsers.managePlanDialog.planLabel')}
        </span>
        <SubscriptionPlanPicker
          value={props.selectedPlan}
          disabled={props.isProcessing}
          onChange={props.onPlanChange}
        />
      </div>
      {subscription && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border-default px-3 py-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs font-medium text-text-primary">
              {t('adminUsers.managePlanDialog.accessTitle')}
            </span>
            <Badge
              size="sm"
              variant={accessBlocked ? 'destructive' : 'success'}
            >
              {accessBlocked
                ? t('adminUsers.managePlanDialog.accessBlockedLabel')
                : t('adminUsers.managePlanDialog.accessActiveLabel')}
            </Badge>
          </div>
          <Button
            type="button"
            variant={accessBlocked ? 'default' : 'destructive'}
            size="sm"
            className="shrink-0"
            disabled={props.isProcessing}
            onClick={props.onToggleAccess}
          >
            {accessBlocked ? (
              <LockKeyOpenIcon className="size-4" weight="bold" />
            ) : (
              <LockKeyIcon className="size-4" weight="bold" />
            )}
            {accessBlocked
              ? t('adminUsers.managePlanDialog.restoreAccess')
              : t('adminUsers.managePlanDialog.blockAccess')}
          </Button>
        </div>
      )}
      {props.showAccountTrialControls && clinicOnTrial && (
        <div className="flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning-bg/50 px-3 py-2.5">
          <span className="text-xs font-medium text-warning">
            {trialDaysRemaining !== null
              ? t('adminUsers.managePlanDialog.trialDaysRemaining', {
                  count: trialDaysRemaining
                })
              : t('adminUsers.managePlanDialog.trialTitle')}
          </span>
          <div className="flex gap-2">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              step={1}
              className="min-w-0 flex-1"
              value={props.extendTrialDays}
              placeholder={t(
                'adminUsers.managePlanDialog.extendTrialPlaceholder'
              )}
              disabled={props.isProcessing}
              onChange={(event) =>
                props.onExtendTrialDaysChange(event.target.value)
              }
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              disabled={!props.canExtendTrial}
              onClick={props.onExtendTrial}
            >
              <CalendarPlusIcon className="size-4" weight="bold" />
              {t('adminUsers.managePlanDialog.extendTrial')}
            </Button>
          </div>
        </div>
      )}
      <ClinicAiCreditCard
        clinicId={props.clinic.id}
        enabled={props.showAiCredits}
      />
    </div>
  );
}
