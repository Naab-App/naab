import { CoinsIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  type ClinicAiCreditCardHook,
  useClinicAiCreditCard
} from '@/hooks/pages/_admin/users/clinic-ai-credit-card';

interface ClinicAiCreditMetricProps {
  label: string;
  value: string;
}

function ClinicAiCreditMetric(props: ClinicAiCreditMetricProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-background-elevated px-2.5 py-2">
      <span className="text-xs text-text-tertiary">{props.label}</span>
      <span className="truncate text-sm font-semibold text-text-primary">
        {props.value}
      </span>
    </div>
  );
}

interface ClinicAiCreditLedgerProps {
  aiCredits: ClinicAiCreditCardHook;
}

function ClinicAiCreditLedger(props: ClinicAiCreditLedgerProps) {
  const { t } = useTranslation();

  if (props.aiCredits.isLedgerLoading) {
    return (
      <div className="flex items-center justify-center py-3">
        <LoadingSpinner color="primary" size="xs" removePadding />
      </div>
    );
  }

  if (props.aiCredits.ledgerEntries.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border-default px-3 py-3 text-xs text-text-tertiary">
        {t('adminUsers.aiCredits.noUsage')}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {props.aiCredits.ledgerEntries.map((entry) => (
        <div
          key={entry.id}
          className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border border-border-default px-3 py-2"
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="truncate text-xs font-medium text-text-primary">
                {entry.type}
              </span>
              <Badge size="sm" variant="outline">
                {entry.status}
              </Badge>
            </div>
            <span className="truncate text-xs text-text-tertiary">
              {entry.date} · {entry.userName} · {entry.model}
            </span>
          </div>
          <span className="self-center text-xs font-semibold text-text-primary">
            {entry.amount}
          </span>
        </div>
      ))}
    </div>
  );
}

interface ClinicAiCreditCardProps {
  clinicId: string;
  enabled: boolean;
}

export function ClinicAiCreditCard(props: ClinicAiCreditCardProps) {
  const { t } = useTranslation();
  const aiCredits = useClinicAiCreditCard({
    clinicId: props.clinicId,
    enabled: props.enabled
  });

  if (!props.enabled) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border-default bg-background-surface px-3 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CoinsIcon className="size-4" weight="duotone" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-semibold text-text-primary">
              {t('adminUsers.aiCredits.title')}
            </span>
            <span className="text-xs text-text-tertiary">
              {t('adminUsers.aiCredits.description')}
            </span>
          </div>
        </div>
        {aiCredits.isExhausted && (
          <Badge size="sm" variant="destructive">
            {t('adminUsers.aiCredits.exhausted')}
          </Badge>
        )}
      </div>
      {aiCredits.isLoading ? (
        <div className="flex items-center justify-center py-5">
          <LoadingSpinner color="primary" size="xs" removePadding />
        </div>
      ) : aiCredits.isError ? (
        <div className="flex items-center gap-2 rounded-lg border border-error/30 bg-error-bg px-3 py-2 text-xs text-error">
          <WarningCircleIcon className="size-4 shrink-0" weight="bold" />
          <span>{aiCredits.errorMessage}</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <ClinicAiCreditMetric
              label={t('adminUsers.aiCredits.remaining')}
              value={aiCredits.remaining}
            />
            <ClinicAiCreditMetric
              label={t('adminUsers.aiCredits.spent')}
              value={aiCredits.spent}
            />
            <ClinicAiCreditMetric
              label={t('adminUsers.aiCredits.reserved')}
              value={aiCredits.reserved}
            />
            <ClinicAiCreditMetric
              label={t('adminUsers.aiCredits.allowance')}
              value={aiCredits.allowance}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Progress value={aiCredits.usedProgress} />
            <div className="flex flex-wrap justify-between gap-2 text-xs text-text-tertiary">
              <span>
                {t('adminUsers.aiCredits.planAllowance', {
                  amount: aiCredits.planAllowance
                })}
              </span>
              <span>
                {t('adminUsers.aiCredits.periodEnds', {
                  date: aiCredits.periodEndsAt
                })}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2 rounded-lg border border-border-default px-3 py-2.5">
            <span className="text-xs font-medium text-text-primary">
              {t('adminUsers.aiCredits.overrideTitle')}
            </span>
            <div className="flex gap-2">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                value={aiCredits.overrideAllowanceUsd}
                placeholder={t('adminUsers.aiCredits.overridePlaceholder')}
                disabled={aiCredits.isSavingOverride}
                data-invalid={!aiCredits.isOverrideValid || undefined}
                onChange={(event) =>
                  aiCredits.onOverrideAllowanceUsdChange(event.target.value)
                }
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                disabled={!aiCredits.canClearOverride}
                onClick={aiCredits.clearOverride}
              >
                {t('adminUsers.aiCredits.clearOverride')}
              </Button>
              <Button
                type="button"
                size="sm"
                className="shrink-0"
                disabled={!aiCredits.canSaveOverride}
                onClick={aiCredits.saveOverride}
              >
                {t('adminUsers.aiCredits.saveOverride')}
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-text-primary">
              {t('adminUsers.aiCredits.usageHistory')}
            </span>
            <ClinicAiCreditLedger aiCredits={aiCredits} />
          </div>
        </>
      )}
    </div>
  );
}
