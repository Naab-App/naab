import { useMemo } from 'react';

import {
  CheckCircleIcon,
  InfoIcon,
  SealWarningIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type { TeethData, ToothStatus } from '@/components/common/teeth-schema';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/utils/common';

interface MultiTeethDetailsPanelProps {
  teethNumbers: number[];
  teethData: TeethData;
  onStatusChange: (status: ToothStatus) => void;
  onCommentChange: (comment: string) => void;
}

const STATUS_CONFIG = [
  {
    value: 'healthy' as ToothStatus,
    icon: CheckCircleIcon,
    activeClass: 'bg-emerald-500 text-white border-emerald-500',
    hoverClass:
      'hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600',
    ringClass: 'ring-emerald-500/20'
  },
  {
    value: 'warning' as ToothStatus,
    icon: WarningCircleIcon,
    activeClass: 'bg-amber-500 text-white border-amber-500',
    hoverClass: 'hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600',
    ringClass: 'ring-amber-500/20'
  },
  {
    value: 'danger' as ToothStatus,
    icon: SealWarningIcon,
    activeClass: 'bg-rose-500 text-white border-rose-500',
    hoverClass: 'hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600',
    ringClass: 'ring-rose-500/20'
  }
];

export function MultiTeethDetailsPanel(props: MultiTeethDetailsPanelProps) {
  const { t } = useTranslation();

  const teethSorted = useMemo(
    () => [...props.teethNumbers].sort((a, b) => a - b),
    [props.teethNumbers]
  );

  const statuses = useMemo(
    () => teethSorted.map((n) => props.teethData[n]?.status ?? 'healthy'),
    [props.teethData, teethSorted]
  );

  const commonStatus = useMemo(() => {
    if (statuses.length === 0) return null;
    return statuses.every((s) => s === statuses[0]) ? statuses[0] : null;
  }, [statuses]);

  const statusCounts = useMemo(() => {
    const counts: Record<ToothStatus, number> = {
      healthy: 0,
      warning: 0,
      danger: 0
    };
    for (const s of statuses) counts[s] += 1;
    return counts;
  }, [statuses]);

  const comments = useMemo(
    () => teethSorted.map((n) => props.teethData[n]?.comment ?? ''),
    [props.teethData, teethSorted]
  );

  const hasMixedComments = useMemo(() => {
    if (comments.length <= 1) return false;
    return !comments.every((c) => c === comments[0]);
  }, [comments]);

  const commonComment = useMemo(() => {
    if (!hasMixedComments) return comments[0] ?? '';
    return '';
  }, [comments, hasMixedComments]);

  const numbersLabel = useMemo(() => teethSorted.join(', '), [teethSorted]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border-subtle bg-background-surface/50">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-text-primary truncate">
              {t('treatmentPlanPage.teethSelected', {
                count: teethSorted.length,
                numbers: numbersLabel
              })}
            </h3>
            <p className="text-sm text-text-secondary">
              {commonStatus
                ? t(`treatmentPlanPage.teethStatus.${commonStatus}`)
                : t('treatmentPlanPage.multipleStatusesSelected')}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {STATUS_CONFIG.map((config) => {
              const Icon = config.icon;
              const isActive = commonStatus === config.value;
              return (
                <button
                  key={config.value}
                  type="button"
                  onClick={() => props.onStatusChange(config.value)}
                  className={cn(
                    'w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-all duration-200 cursor-pointer',
                    isActive
                      ? cn(config.activeClass, 'ring-2', config.ringClass)
                      : cn(
                          'border-border-default bg-background-surface text-text-tertiary',
                          config.hoverClass
                        )
                  )}
                  title={t(`treatmentPlanPage.teethStatus.${config.value}`)}
                >
                  <Icon size={20} weight={isActive ? 'fill' : 'regular'} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {teethSorted.slice(0, 12).map((toothNumber) => (
            <span
              key={toothNumber}
              className="inline-flex items-center rounded-full border border-border-default bg-background-base px-2.5 py-1 text-xs font-medium text-text-secondary tabular-nums"
            >
              #{toothNumber}
            </span>
          ))}
          {teethSorted.length > 12 && (
            <span className="inline-flex items-center rounded-full border border-border-default bg-background-base px-2.5 py-1 text-xs font-medium text-text-tertiary tabular-nums">
              +{teethSorted.length - 12}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-text-tertiary">
          <InfoIcon size={14} />
          <span>{t('treatmentPlanPage.bulkEditAppliesToAll')}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <StatusCountCard
            label={t('treatmentPlanPage.teethStatus.healthy')}
            count={statusCounts.healthy}
            tone="healthy"
          />
          <StatusCountCard
            label={t('treatmentPlanPage.teethStatus.warning')}
            count={statusCounts.warning}
            tone="warning"
          />
          <StatusCountCard
            label={t('treatmentPlanPage.teethStatus.danger')}
            count={statusCounts.danger}
            tone="danger"
          />
        </div>
      </div>

      <div className="p-4 border-b border-border-subtle">
        <label className="text-sm font-medium text-text-primary mb-2 block">
          {t('treatmentPlanPage.toothDescription')}
        </label>
        <Textarea
          value={commonComment}
          onChange={(e) => props.onCommentChange(e.target.value)}
          placeholder={
            hasMixedComments
              ? t('treatmentPlanPage.multiCommentPlaceholderMixed')
              : t('treatmentPlanPage.toothCommentPlaceholder')
          }
          maxLength={1000}
          className="min-h-[100px] resize-none text-sm"
        />
        {hasMixedComments && (
          <p className="mt-2 text-xs text-text-tertiary">
            {t('treatmentPlanPage.multiCommentOverwriteHint')}
          </p>
        )}
      </div>

      <div className="flex-1 p-4">
        <div className="rounded-xl border border-border-subtle bg-background-muted/40 p-4">
          <p className="text-sm text-text-secondary leading-relaxed">
            {t('treatmentPlanPage.multiSelectTip')}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatusCountCard(props: {
  label: string;
  count: number;
  tone: ToothStatus;
}) {
  const toneClasses =
    props.tone === 'healthy'
      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700'
      : props.tone === 'warning'
        ? 'border-amber-200 bg-amber-50/70 text-amber-700'
        : 'border-rose-200 bg-rose-50/70 text-rose-700';

  return (
    <div className={cn('rounded-xl border px-3 py-2', toneClasses)}>
      <div className="text-xs font-medium truncate">{props.label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums">
        {props.count}
      </div>
    </div>
  );
}
