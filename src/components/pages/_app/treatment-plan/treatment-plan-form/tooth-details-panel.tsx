import { useMemo, useState } from 'react';

import {
  CaretDownIcon,
  CheckCircleIcon,
  ClockIcon,
  SealWarningIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { ToothSchema, type ToothStatus } from '@/components/common/teeth-schema';
import { Textarea } from '@/components/ui/textarea';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';
import { cn } from '@/utils/common';

interface ToothDetailsPanelProps {
  toothNumber: number;
  status: ToothStatus;
  comment: string;
  onStatusChange: (status: ToothStatus) => void;
  onCommentChange: (comment: string) => void;
  patientId: string;
  treatmentPlan: UseTreatmentPlanHook;
  currentVisitIndex: number;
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

export function ToothDetailsPanel(props: ToothDetailsPanelProps) {
  const { t, i18n } = useTranslation();
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(true);

  // Fetch tooth history from API
  const toothHistoryQuery = api.patients.useGetToothHistory(
    props.patientId,
    { toothNumber: props.toothNumber },
    { enabled: !!props.patientId && !!props.toothNumber }
  );

  // Get unsaved changes from current session (other visits in this form)
  const unsavedChanges = useMemo(() => {
    const changes: Array<{
      visitIndex: number;
      visitName: string;
      status: ToothStatus;
      comment?: string;
    }> = [];

    const visits = props.treatmentPlan.form.getValues('visits');
    visits.forEach((visit, idx) => {
      // Skip current visit - we don't want to show it in history
      if (idx === props.currentVisitIndex) return;

      const teethData = visit.teethData as Record<
        string,
        { toothNumber: number; status?: ToothStatus; comment?: string }
      >;

      const toothData = teethData?.[props.toothNumber];
      if (toothData && toothData.status && toothData.status !== 'healthy') {
        changes.push({
          visitIndex: idx,
          visitName:
            visit.name ||
            t('treatmentPlanPage.visitNumber', { number: idx + 1 }),
          status: toothData.status,
          comment: toothData.comment
        });
      }
    });

    return changes;
  }, [props.treatmentPlan.form, props.toothNumber, props.currentVisitIndex, t]);

  const historicalTreatments = toothHistoryQuery.data?.data ?? [];
  const hasHistory = unsavedChanges.length > 0 || historicalTreatments.length > 0;

  return (
    <div className="flex flex-col h-full">
      {/* Tooth Header */}
      <div className="flex items-center justify-between p-4 border-b border-border-subtle bg-background-surface/50">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'w-14 h-14 rounded-xl flex items-center justify-center font-bold text-lg transition-all duration-200',
              props.status === 'healthy' &&
                'bg-linear-to-br from-emerald-50 to-emerald-100 text-emerald-700 ring-1 ring-emerald-200',
              props.status === 'warning' &&
                'bg-linear-to-br from-amber-50 to-amber-100 text-amber-700 ring-1 ring-amber-200',
              props.status === 'danger' &&
                'bg-linear-to-br from-rose-50 to-rose-100 text-rose-700 ring-1 ring-rose-200'
            )}
          >
            <ToothSchema
              tooth={props.toothNumber}
              size={32}
              status={props.status}
            />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-text-primary">
              {t('treatmentPlanPage.toothTitle', { number: props.toothNumber })}
            </h3>
            <p className="text-sm text-text-secondary">
              {t(`treatmentPlanPage.teethStatus.${props.status}`)}
            </p>
          </div>
        </div>

        {/* Status Selector */}
        <div className="flex items-center gap-1.5">
          {STATUS_CONFIG.map((config) => {
            const Icon = config.icon;
            const isActive = props.status === config.value;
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

      {/* Description */}
      <div className="p-4 border-b border-border-subtle">
        <label className="text-sm font-medium text-text-primary mb-2 block">
          {t('treatmentPlanPage.toothDescription')}
        </label>
        <Textarea
          value={props.comment}
          onChange={(e) => props.onCommentChange(e.target.value)}
          placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
          maxLength={1000}
          className={cn(
            'min-h-[100px] resize-none text-sm transition-all duration-200',
            'focus:ring-2 focus:ring-offset-0',
            props.status === 'healthy' &&
              'focus:ring-emerald-500/20 focus:border-emerald-300',
            props.status === 'warning' &&
              'focus:ring-amber-500/20 focus:border-amber-300',
            props.status === 'danger' &&
              'focus:ring-rose-500/20 focus:border-rose-300'
          )}
        />
      </div>

      {/* Previous Treatments Section */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <button
          type="button"
          onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
          className="flex items-center justify-between px-4 py-3 bg-background-muted/50 hover:bg-background-muted transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <ClockIcon size={16} className="text-text-tertiary" />
            <span className="text-sm font-medium text-text-primary">
              {t('treatmentPlanPage.previousTreatments')}
            </span>
            {hasHistory && (
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {unsavedChanges.length + historicalTreatments.length}
              </span>
            )}
          </div>
          <CaretDownIcon
            size={16}
            className={cn(
              'text-text-tertiary transition-transform duration-200',
              isHistoryExpanded && 'rotate-180'
            )}
          />
        </button>

        {isHistoryExpanded && (
          <div className="flex-1 overflow-y-auto">
            {!hasHistory ? (
              <div className="p-4 text-center">
                <p className="text-sm text-text-tertiary">
                  {t('treatmentPlanPage.noPreviousTreatments')}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {/* Unsaved Changes (Current Session) */}
                {unsavedChanges.length > 0 && (
                  <div className="p-3">
                    <div className="text-xs font-medium text-text-tertiary uppercase tracking-wide mb-2">
                      {t('treatmentPlanPage.currentSession')}
                    </div>
                    <div className="space-y-2">
                      {unsavedChanges.map((change) => (
                        <HistoryItem
                          key={`unsaved-${change.visitIndex}`}
                          title={change.visitName}
                          status={change.status}
                          comment={change.comment}
                          isUnsaved
                          t={t}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Historical Treatments (From API) */}
                {historicalTreatments.length > 0 && (
                  <div className="p-3">
                    {unsavedChanges.length > 0 && (
                      <div className="text-xs font-medium text-text-tertiary uppercase tracking-wide mb-2">
                        {t('treatmentPlanPage.historicalTreatments')}
                      </div>
                    )}
                    <div className="space-y-2">
                      {historicalTreatments.map((treatment) => (
                        <HistoryItem
                          key={treatment.procedureId}
                          title={treatment.procedureName}
                          subtitle={treatment.treatmentPlanTitle}
                          status={treatment.status}
                          comment={treatment.comment}
                          date={treatment.scheduledAt || treatment.createdAt}
                          i18n={i18n}
                          t={t}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Loading State */}
                {toothHistoryQuery.isLoading && (
                  <div className="p-4 text-center">
                    <p className="text-sm text-text-tertiary">
                      {t('common.loading')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface HistoryItemProps {
  title: string;
  subtitle?: string;
  status: ToothStatus;
  comment?: string | null;
  date?: string | null;
  isUnsaved?: boolean;
  i18n?: ReturnType<typeof useTranslation>['i18n'];
  t: ReturnType<typeof useTranslation>['t'];
}

function HistoryItem({
  title,
  subtitle,
  status,
  comment,
  date,
  isUnsaved,
  i18n,
  t
}: HistoryItemProps) {
  const statusColor =
    status === 'danger'
      ? 'bg-rose-500'
      : status === 'warning'
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <div
      className={cn(
        'rounded-lg border p-3',
        isUnsaved
          ? 'border-primary/30 bg-primary/5'
          : 'border-border-default bg-background-surface'
      )}
    >
      <div className="flex items-start gap-2">
        <div className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', statusColor)} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary truncate">
              {title}
            </span>
            {isUnsaved && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-medium shrink-0">
                {t('treatmentPlanPage.unsaved')}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-text-tertiary truncate">{subtitle}</p>
          )}
          {comment && (
            <p className="text-xs text-text-secondary mt-1 line-clamp-2">
              {comment}
            </p>
          )}
          {date && i18n && (
            <p className="text-xs text-text-tertiary mt-1">
              {new Date(date).toLocaleDateString(
                i18n.language === 'ar' ? 'ar-SA' : 'en-US',
                { year: 'numeric', month: 'short', day: 'numeric' }
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
