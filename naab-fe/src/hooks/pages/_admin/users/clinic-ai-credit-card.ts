import { useCallback, useEffect, useMemo, useState } from 'react';
import { clinicAiCredits as clinicAiCreditHooks } from '@/lib/convex/data/clinic-ai-credits';
import type { ClinicAiUsageLedgerResponse } from '@/lib/convex/data/clinic-ai-credits';
import { getErrorMessage, handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { formatDateTime } from '@/utils/common/date-format';

const AI_CREDIT_RESERVE_USD_MICROS = 50_000;
const LEDGER_LIMIT = 6;

function usdMicrosToUsd(micros: number): number {
  return micros / 1_000_000;
}

function usdToMicros(usd: number): number {
  return Math.round(usd * 1_000_000);
}

function formatUsd(micros: number, language: string): string {
  return new Intl.NumberFormat(language, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  }).format(usdMicrosToUsd(micros));
}

function formatLedgerAmount(
  entry: ClinicAiUsageLedgerResponse[number],
  language: string
): string {
  const amount =
    entry.actualUsdMicros ??
    entry.reservedUsdMicros ??
    entry.releasedUsdMicros ??
    0;

  return formatUsd(amount, language);
}

function parseOverrideUsd(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

function toOverrideInputValue(value: number | null): string {
  if (value === null) {
    return '';
  }

  return String(usdMicrosToUsd(value));
}

function clampProgress(value: number): number {
  return Math.min(100, Math.max(0, value));
}

interface UseClinicAiCreditCardProps {
  clinicId: string;
  enabled: boolean;
}

export function useClinicAiCreditCard(props: UseClinicAiCreditCardProps) {
  const { t, i18n } = useTranslation();
  const creditsQuery = clinicAiCreditHooks.useGetAdminClinicAiCredits(
    { clinicId: props.clinicId },
    { enabled: props.enabled }
  );
  const ledgerQuery = clinicAiCreditHooks.useListAdminClinicAiUsageLedger(
    { clinicId: props.clinicId, limit: LEDGER_LIMIT },
    { enabled: props.enabled }
  );
  const setOverride =
    clinicAiCreditHooks.useSetAdminClinicAiCreditAllowanceOverride();
  const [overrideAllowanceUsd, setOverrideAllowanceUsd] = useState('');

  const snapshot = creditsQuery.data;

  useEffect(() => {
    if (!props.enabled || !snapshot) {
      return;
    }

    setOverrideAllowanceUsd(
      toOverrideInputValue(snapshot.overrideAllowanceUsdMicros)
    );
  }, [props.enabled, snapshot?.overrideAllowanceUsdMicros, snapshot]);

  const parsedOverrideUsd = useMemo(
    () => parseOverrideUsd(overrideAllowanceUsd),
    [overrideAllowanceUsd]
  );
  const isOverrideInputEmpty = overrideAllowanceUsd.trim().length === 0;
  const nextOverrideMicros =
    parsedOverrideUsd === null ? null : usdToMicros(parsedOverrideUsd);
  const isOverrideValid = isOverrideInputEmpty || parsedOverrideUsd !== null;
  const currentOverrideMicros = snapshot?.overrideAllowanceUsdMicros ?? null;
  const isDirty =
    snapshot !== undefined &&
    nextOverrideMicros !== currentOverrideMicros &&
    isOverrideValid;
  const canSaveOverride = isDirty && !setOverride.isPending;

  const allowanceMicros = snapshot?.allowanceUsdMicros ?? 0;
  const spentMicros = snapshot?.spentUsdMicros ?? 0;
  const reservedMicros = snapshot?.reservedUsdMicros ?? 0;
  const remainingMicros = snapshot?.remainingUsdMicros ?? 0;
  const usedProgress =
    allowanceMicros > 0
      ? clampProgress(((spentMicros + reservedMicros) / allowanceMicros) * 100)
      : 0;
  const isExhausted = remainingMicros < AI_CREDIT_RESERVE_USD_MICROS;

  const saveOverride = useCallback(() => {
    if (!snapshot || !canSaveOverride) {
      return;
    }

    setOverride.mutate(
      {
        clinicId: props.clinicId,
        overrideAllowanceUsdMicros: nextOverrideMicros
      },
      {
        onSuccess: () => {
          toast.success(t('adminUsers.aiCredits.overrideSaved'));
        },
        onError: (error) => {
          toast.error(getErrorMessage(error));
        }
      }
    );
  }, [
    canSaveOverride,
    nextOverrideMicros,
    props.clinicId,
    setOverride,
    snapshot,
    t
  ]);

  const clearOverride = useCallback(() => {
    if (!snapshot || currentOverrideMicros === null || setOverride.isPending) {
      return;
    }

    setOverride.mutate(
      {
        clinicId: props.clinicId,
        overrideAllowanceUsdMicros: null
      },
      {
        onSuccess: () => {
          setOverrideAllowanceUsd('');
          toast.success(t('adminUsers.aiCredits.overrideCleared'));
        },
        onError: (error) => handleError(error)
      }
    );
  }, [currentOverrideMicros, props.clinicId, setOverride, snapshot, t]);

  const ledgerEntries = useMemo(
    () =>
      (ledgerQuery.data ?? []).map((entry) => ({
        id: entry.id,
        date: formatDateTime(i18n.language, new Date(entry.startedAt)),
        userName: entry.userName ?? t('adminUsers.aiCredits.unknownUser'),
        feature: t(`adminUsers.aiCredits.features.${entry.feature}`, {
          defaultValue: entry.feature
        }),
        type: t(`adminUsers.aiCredits.ledgerTypes.${entry.type}`),
        status: entry.status
          ? t(`adminUsers.aiCredits.ledgerStatuses.${entry.status}`)
          : t('adminUsers.aiCredits.noStatus'),
        model: entry.model ?? '-',
        amount: formatLedgerAmount(entry, i18n.language)
      })),
    [i18n.language, ledgerQuery.data, t]
  );

  return {
    isLoading: props.enabled && creditsQuery.isPending,
    isLedgerLoading: props.enabled && ledgerQuery.isPending,
    isSavingOverride: setOverride.isPending,
    isError: creditsQuery.isError || ledgerQuery.isError,
    errorMessage: creditsQuery.error
      ? getErrorMessage(creditsQuery.error)
      : ledgerQuery.error
        ? getErrorMessage(ledgerQuery.error)
        : null,
    snapshot,
    hasSnapshot: snapshot !== undefined,
    planAllowance: formatUsd(
      snapshot?.planAllowanceUsdMicros ?? 0,
      i18n.language
    ),
    allowance: formatUsd(allowanceMicros, i18n.language),
    spent: formatUsd(spentMicros, i18n.language),
    reserved: formatUsd(reservedMicros, i18n.language),
    remaining: formatUsd(remainingMicros, i18n.language),
    periodStartedAt: snapshot?.periodStartedAt
      ? formatDateTime(i18n.language, new Date(snapshot.periodStartedAt))
      : '-',
    periodEndsAt: snapshot?.periodEndsAt
      ? formatDateTime(i18n.language, new Date(snapshot.periodEndsAt))
      : '-',
    overrideAllowanceUsd,
    onOverrideAllowanceUsdChange: setOverrideAllowanceUsd,
    isOverrideValid,
    canSaveOverride,
    saveOverride,
    clearOverride,
    canClearOverride: currentOverrideMicros !== null && !setOverride.isPending,
    usedProgress,
    isExhausted,
    ledgerEntries
  };
}

export type ClinicAiCreditCardHook = ReturnType<typeof useClinicAiCreditCard>;
