import { useEffect, useMemo, useState } from 'react';
import { hooks as adminUsersHooks } from '@/lib/convex/data/admin-users';
import type { AdminUserClinicListItem } from '@/lib/convex/data/admin-users/types';
import { hooks as subscriptionsHooks } from '@/lib/convex/data/subscriptions';
import { handleAppError } from '@/lib/errors';
import {
  BuildingsIcon,
  MagnifyingGlassIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DialogWrapper,
  useDialog
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/debounce';
import { cn } from '@/utils/common/cn';

const PLAN_OPTIONS = ['STARTER', 'PROFESSIONAL', 'ENTERPRISE'] as const;
type PlanOption = (typeof PLAN_OPTIONS)[number];

interface ManageClinicPlanDialogProps {
  isOpen: boolean;
  user: {
    id: string;
  };
  onClose: () => void;
}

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

function isActiveFreeTrial(
  subscription: AdminUserClinicListItem['subscription']
): boolean {
  if (subscription?.status !== 'trialing' || subscription.isTrialExpired) {
    return false;
  }

  if (!subscription.trialEnd) {
    return false;
  }

  const trialEndTimestamp = new Date(subscription.trialEnd).getTime();

  return Number.isFinite(trialEndTimestamp) && trialEndTimestamp > Date.now();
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

interface ManageClinicPlanDialogContentProps {
  search: string;
  onSearchChange: (value: string) => void;
  clinics: AdminUserClinicListItem[];
  isLoading: boolean;
  isProcessing: boolean;
  pendingPlans: Record<string, PlanOption>;
  pendingFreeTrialRemovals: Record<string, boolean>;
  onPlanChange: (clinicId: string, plan: PlanOption) => void;
  onFreeTrialRemovalChange: (clinicId: string, shouldRemove: boolean) => void;
  isDirty: (clinic: AdminUserClinicListItem) => boolean;
}

function ManageClinicPlanDialogContent(
  props: ManageClinicPlanDialogContentProps
) {
  const { t } = useTranslation();
  const { isMobile } = useDialog();

  const searchInput = (
    <Input
      {...(isMobile ? { size: '3xl' as const, variant: 'ghost' as const } : {})}
      className="min-w-0"
      value={props.search}
      onChange={(e) => props.onSearchChange(e.target.value)}
      placeholder={t('adminUsers.managePlanDialog.searchPlaceholder')}
      prefixIcon={
        <MagnifyingGlassIcon
          className={isMobile ? 'size-5' : 'size-4.5'}
          weight="regular"
        />
      }
      suffixIcon={
        props.search ? (
          <IconButton
            variant="ghost"
            size={isMobile ? 'iconSm' : 'iconXs'}
            icon={XIcon}
            iconProps={{
              className: isMobile
                ? 'size-4 text-text-tertiary'
                : 'size-3.5 text-text-tertiary',
              weight: 'bold'
            }}
            tooltip={t('common.tooltips.clear')}
            onClick={() => props.onSearchChange('')}
          />
        ) : undefined
      }
    />
  );

  const renderList = () => {
    if (props.isLoading) {
      return (
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner color="primary" size="xs" removePadding />
        </div>
      );
    }

    if (props.clinics.length === 0) {
      return (
        <div className="flex items-center justify-center py-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BuildingsIcon className="size-5" weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>
                {props.search.trim()
                  ? t('common.dataTable.criteriaEmptyTitle')
                  : t('adminUsers.managePlanDialog.noClinics')}
              </EmptyTitle>
              <EmptyDescription>
                {props.search.trim()
                  ? t('common.dataTable.criteriaEmptyDescription')
                  : t('adminUsers.managePlanDialog.noClinicsDescription')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      );
    }

    return (
      <div
        className="max-h-72 overflow-x-hidden overflow-y-auto overscroll-contain"
        onWheel={(e) => e.stopPropagation()}
      >
        {props.clinics.map((clinic, index) => {
          const pendingPlan = props.pendingPlans[clinic.id];
          const selectedPlan =
            pendingPlan ?? (clinic.subscription?.plan as PlanOption | null);
          const dirty = props.isDirty(clinic);
          const activeFreeTrial = isActiveFreeTrial(clinic.subscription);
          const canRemoveFreeTrial = dirty && activeFreeTrial;
          const subscriptionStatus = clinic.subscription?.status ?? 'none';

          return (
            <div
              key={clinic.id}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl border bg-background-base px-3 py-3 transition-all',
                index > 0 && 'mt-3',
                dirty
                  ? 'border-primary/50 ring-1 ring-primary/15'
                  : 'border-border-default',
                props.isProcessing && 'opacity-60'
              )}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BuildingsIcon className="size-4.5" weight="duotone" />
              </span>
              <div className="flex min-w-0 flex-1 basis-0 flex-col gap-0.5 overflow-hidden">
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] [&>*]:min-w-0">
                  <TruncateText className="w-auto min-w-0 text-sm font-medium text-text-primary">
                    {clinic.name}
                  </TruncateText>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="text-xs text-text-tertiary">
                    {resolveRoleLabel(t, clinic.role, clinic.isOwner)}
                  </span>
                  <Badge
                    size="sm"
                    variant={resolveSubscriptionStatusVariant(
                      clinic.subscription?.status
                    )}
                  >
                    {t(`adminUsers.subscriptionStatus.${subscriptionStatus}`)}
                  </Badge>
                </div>
                {canRemoveFreeTrial && (
                  <label
                    className={cn(
                      'mt-2 flex w-fit max-w-full cursor-pointer items-start gap-2 rounded-lg border border-warning/30 bg-warning-bg/50 px-2.5 py-2 text-start',
                      props.isProcessing && 'cursor-not-allowed opacity-70'
                    )}
                  >
                    <Checkbox
                      checked={
                        props.pendingFreeTrialRemovals[clinic.id] === true
                      }
                      disabled={props.isProcessing}
                      className="mt-0.5"
                      onCheckedChange={(checked) =>
                        props.onFreeTrialRemovalChange(
                          clinic.id,
                          checked === true
                        )
                      }
                    />
                    <span className="min-w-0 text-xs font-medium leading-5 text-warning">
                      {t('adminUsers.managePlanDialog.removeFreeTrial')}
                    </span>
                  </label>
                )}
              </div>
              <Select
                value={selectedPlan ?? ''}
                onValueChange={(value) =>
                  props.onPlanChange(clinic.id, value as PlanOption)
                }
                disabled={props.isProcessing}
              >
                <SelectTrigger className="w-36 shrink-0">
                  <SelectValue
                    placeholder={t(
                      'adminUsers.managePlanDialog.planPlaceholder'
                    )}
                  />
                </SelectTrigger>
                <SelectContent>
                  {PLAN_OPTIONS.map((planOption) => (
                    <SelectItem key={planOption} value={planOption}>
                      {t(`adminUsers.plans.${planOption}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-y-3">
      {isMobile ? (
        searchInput
      ) : (
        <div className="shrink-0 px-4">{searchInput}</div>
      )}
      <div className="overflow-hidden px-4 pb-1">{renderList()}</div>
    </div>
  );
}

export function ManageClinicPlanDialog(props: ManageClinicPlanDialogProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [pendingPlans, setPendingPlans] = useState<Record<string, PlanOption>>(
    {}
  );
  const [pendingFreeTrialRemovals, setPendingFreeTrialRemovals] = useState<
    Record<string, boolean>
  >({});
  const [isSaving, setIsSaving] = useState(false);

  const debouncedSearch = useDebounce(search, SEARCH_INPUT_DEBOUNCE_MS);

  const clinicsQuery = adminUsersHooks.useGetAdminUserClinics(props.user.id, {
    enabled: props.isOpen
  });
  const adminActivatePlan = subscriptionsHooks.useAdminActivateClinicPlan();

  const allClinics = clinicsQuery.data ?? [];
  const isClinicsListLoading = props.isOpen && clinicsQuery.isPending;
  const isProcessing = isSaving || adminActivatePlan.isPending;

  const filteredClinics = useMemo(() => {
    const needle = debouncedSearch.trim().toLowerCase();
    if (!needle) {
      return allClinics;
    }

    return allClinics.filter((clinic) =>
      clinic.name.toLowerCase().includes(needle)
    );
  }, [allClinics, debouncedSearch]);

  const isClinicDirty = (clinic: AdminUserClinicListItem) => {
    const pending = pendingPlans[clinic.id];
    if (!pending) return false;

    return pending !== clinic.subscription?.plan;
  };

  const dirtyClinics = useMemo(
    () => allClinics.filter(isClinicDirty),
    [allClinics, pendingPlans]
  );

  const canSave = dirtyClinics.length > 0 && !isProcessing;

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    setPendingPlans({});
    setPendingFreeTrialRemovals({});
    setSearch('');
  }, [props.isOpen, props.user.id]);

  useEffect(() => {
    if (isClinicsListLoading) return;
    setPendingPlans((prev) => {
      const validIds = new Set<string>(
        allClinics.map((clinic) => clinic.id as string)
      );
      let changed = false;
      const next: Record<string, PlanOption> = {};
      for (const [clinicId, plan] of Object.entries(prev)) {
        if (validIds.has(clinicId)) {
          next[clinicId] = plan;
        } else {
          changed = true;
        }
      }

      return changed ? next : prev;
    });
    setPendingFreeTrialRemovals((prev) => {
      const validIds = new Set<string>(
        allClinics.map((clinic) => clinic.id as string)
      );
      let changed = false;
      const next: Record<string, boolean> = {};
      for (const [clinicId, shouldRemove] of Object.entries(prev)) {
        if (validIds.has(clinicId)) {
          next[clinicId] = shouldRemove;
        } else {
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [allClinics, isClinicsListLoading]);

  const handlePlanChange = (clinicId: string, plan: PlanOption) => {
    setPendingPlans((prev) => ({ ...prev, [clinicId]: plan }));
  };

  const handleFreeTrialRemovalChange = (
    clinicId: string,
    shouldRemove: boolean
  ) => {
    setPendingFreeTrialRemovals((prev) => ({
      ...prev,
      [clinicId]: shouldRemove
    }));
  };

  const handleSave = async () => {
    if (!canSave) return;

    try {
      setIsSaving(true);
      await Promise.all(
        dirtyClinics.map((clinic) =>
          adminActivatePlan.mutateAsync({
            clinicId: clinic.id,
            plan: pendingPlans[clinic.id],
            endFreeTrial:
              isActiveFreeTrial(clinic.subscription) &&
              pendingFreeTrialRemovals[clinic.id] === true
          })
        )
      );

      toast.success(
        t('adminUsers.managePlanDialog.saved', { count: dirtyClinics.length })
      );
      props.onClose();
      setSearch('');
      setPendingPlans({});
      setPendingFreeTrialRemovals({});
    } catch (error) {
      handleAppError(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      props.onClose();
      setSearch('');
      setPendingPlans({});
      setPendingFreeTrialRemovals({});
    }
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={t('adminUsers.managePlanDialog.title')}
      icon={BuildingsIcon}
      maxWidth="md:max-w-[560px]"
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.saveChanges')}
      onConfirm={handleSave}
      confirmDisabled={!canSave}
    >
      <ManageClinicPlanDialogContent
        search={search}
        onSearchChange={setSearch}
        clinics={filteredClinics}
        isLoading={isClinicsListLoading}
        isProcessing={isProcessing}
        pendingPlans={pendingPlans}
        pendingFreeTrialRemovals={pendingFreeTrialRemovals}
        onPlanChange={handlePlanChange}
        onFreeTrialRemovalChange={handleFreeTrialRemovalChange}
        isDirty={isClinicDirty}
      />
    </DialogWrapper>
  );
}
