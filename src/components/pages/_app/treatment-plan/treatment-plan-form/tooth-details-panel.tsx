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
import type { TreatmentSummaryListResponse } from '@/api/treatments';
import {
  buildTreatmentCatalogMap,
  resolveToothPaletteFromTreatments,
  ToothSchema,
  type ToothStatus,
  type ToothTreatmentCatalogItem
} from '@/components/common/teeth-schema';
import { TruncateText } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Textarea } from '@/components/ui/textarea';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';
import { cn, formatDate } from '@/utils/common';

interface ToothDetailsPanelProps {
  toothNumber: number;
  status: ToothStatus;
  treatmentIds: string[];
  comment: string;
  onStatusChange: (status: ToothStatus) => void;
  onTreatmentIdsChange: (treatmentIds: string[]) => void;
  onCommentChange: (comment: string) => void;
  treatmentsCatalog: TreatmentSummaryListResponse['data'];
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
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

  const sortedTreatments = useMemo(
    () =>
      [...(props.treatmentsCatalog ?? [])].sort((a, b) => {
        const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        if (orderDiff !== 0) {
          return orderDiff;
        }
        return a.name.localeCompare(b.name);
      }),
    [props.treatmentsCatalog]
  );

  const treatmentsCatalogMap = useMemo(
    () =>
      buildTreatmentCatalogMap(
        sortedTreatments as ToothTreatmentCatalogItem[]
      ),
    [sortedTreatments]
  );

  const selectedTreatments = useMemo(
    () =>
      props.treatmentIds
        .map((treatmentId) => treatmentsCatalogMap[treatmentId])
        .filter(
          (treatment): treatment is (typeof sortedTreatments)[number] =>
            Boolean(treatment)
        ),
    [props.treatmentIds, treatmentsCatalogMap]
  );

  const treatmentOptions = useMemo(() => {
    const activeTreatments = sortedTreatments.filter((treatment) => treatment.isActive);
    const selectedInactiveTreatments = selectedTreatments.filter(
      (treatment) => !treatment.isActive
    );

    const options = [...activeTreatments];
    const seenIds = new Set(options.map((option) => option.id));

    for (const treatment of selectedInactiveTreatments) {
      if (seenIds.has(treatment.id)) {
        continue;
      }
      seenIds.add(treatment.id);
      options.push(treatment);
    }

    return options;
  }, [selectedTreatments, sortedTreatments]);

  const toothPalette = useMemo(
    () =>
      resolveToothPaletteFromTreatments(
        { treatmentIds: props.treatmentIds },
        treatmentsCatalogMap
      ),
    [props.treatmentIds, treatmentsCatalogMap]
  );

  const toothHistoryQuery = api.patients.hooks.useGetToothHistory(
    props.patientId,
    { toothNumber: props.toothNumber },
    { enabled: !!props.patientId && !!props.toothNumber }
  );

  const unsavedChanges = useMemo(() => {
    const changes: Array<{
      visitIndex: number;
      visitName: string;
      status: ToothStatus;
      comment?: string;
    }> = [];

    const visits = props.treatmentPlan.form.getValues('visits');
    visits.forEach((visit, idx) => {
      if (idx === props.currentVisitIndex) return;

      const teethData = visit.teethData as Record<
        string,
        {
          toothNumber: number;
          status?: ToothStatus;
          treatmentIds?: string[];
          comment?: string;
        }
      >;

      const toothData = teethData?.[props.toothNumber];
      if (
        toothData &&
        ((toothData.status && toothData.status !== 'healthy') ||
          (toothData.treatmentIds?.length ?? 0) > 0)
      ) {
        changes.push({
          visitIndex: idx,
          visitName:
            visit.name ||
            t('treatmentPlanPage.visitNumber', { number: idx + 1 }),
          status: toothData.status ?? 'warning',
          comment: toothData.comment
        });
      }
    });

    return changes;
  }, [props.treatmentPlan.form, props.toothNumber, props.currentVisitIndex, t]);

  const historicalTreatments = toothHistoryQuery.data?.data ?? [];
  const hasHistory =
    unsavedChanges.length > 0 || historicalTreatments.length > 0;

  const handleTreatmentToggle = (treatmentId: string, nextChecked: boolean) => {
    if (nextChecked) {
      if (props.treatmentIds.includes(treatmentId)) {
        return;
      }
      props.onTreatmentIdsChange([...props.treatmentIds, treatmentId]);
      return;
    }

    props.onTreatmentIdsChange(
      props.treatmentIds.filter((assignedTreatmentId) => assignedTreatmentId !== treatmentId)
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b border-border-subtle bg-background-surface/50">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl bg-secondary flex items-center justify-center">
            <ToothSchema
              tooth={props.toothNumber}
              size={32}
              status={props.status}
              customColors={toothPalette}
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

      <div className="flex flex-col gap-3 p-4 border-b border-border-subtle">
        <div>
          <label className="text-sm font-medium text-text-primary mb-2 block">
            {t('treatmentPlanPage.toothTreatments')}
          </label>
          {selectedTreatments.length > 0 ? (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {selectedTreatments.map((treatment) => (
                <Badge
                  key={`selected-treatment-${treatment.id}`}
                  variant={treatment.isActive ? 'default' : 'secondary'}
                  className="gap-1.5"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: treatment.color }}
                    aria-hidden
                  />
                  {treatment.name}
                </Badge>
              ))}
            </div>
          ) : null}
          <div className="flex max-h-36 flex-col gap-1.5 overflow-y-auto rounded-lg border border-border-default bg-background-base p-2">
            {treatmentOptions.length > 0 ? (
              treatmentOptions.map((treatment) => {
                const isChecked = props.treatmentIds.includes(treatment.id);
                const isDisabled = !treatment.isActive && !isChecked;

                return (
                  <label
                    key={treatment.id}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 transition-colors',
                      isChecked
                        ? 'border-primary/35 bg-primary/8'
                        : 'border-transparent hover:bg-background-surface',
                      isDisabled && 'cursor-not-allowed opacity-60'
                    )}
                  >
                    <Checkbox
                      checked={isChecked}
                      disabled={isDisabled}
                      onCheckedChange={(checked) =>
                        handleTreatmentToggle(treatment.id, Boolean(checked))
                      }
                    />
                    <span
                      className="size-3 rounded-sm border border-black/10"
                      style={{ backgroundColor: treatment.color }}
                      aria-hidden
                    />
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate text-sm text-text-primary">
                        {treatment.name}
                      </span>
                      {treatment.code ? (
                        <span className="truncate text-xs font-mono text-text-tertiary">
                          {treatment.code}
                        </span>
                      ) : null}
                      {!treatment.isActive ? (
                        <Badge variant="secondary" className="text-[10px] uppercase">
                          {t('treatmentPlanPage.inactiveTreatment')}
                        </Badge>
                      ) : null}
                    </div>
                  </label>
                );
              })
            ) : (
              <p className="px-1 py-2 text-xs text-text-tertiary">
                {t('treatmentPlanPage.noTreatmentsAvailable')}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-text-primary mb-2 block">
            {t('treatmentPlanPage.toothDescription')}
          </label>
          <Textarea
            value={props.comment}
            onChange={(e) => props.onCommentChange(e.target.value)}
            placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
            maxLength={1000}
            className="min-h-[100px] resize-none text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <Button
          variant="ghost"
          className="flex items-center justify-between px-4 py-3 w-full rounded-none bg-background-muted/50 hover:bg-background-muted"
          onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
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
        </Button>

        {isHistoryExpanded && (
          <div className="flex-1 overflow-y-auto">
            {!hasHistory ? (
              <Empty>
                <EmptyMedia variant="icon">
                  <ClockIcon size={18} />
                </EmptyMedia>
                <EmptyHeader>
                  <EmptyTitle>
                    {t('treatmentPlanPage.noPreviousTreatments')}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="divide-y divide-border-subtle">
                {unsavedChanges.length > 0 && (
                  <div className="p-3">
                    <div className="text-xs font-medium text-text-tertiary uppercase tracking-wide mb-2">
                      {t('treatmentPlanPage.currentSession')}
                    </div>
                    <div className="flex flex-col gap-2">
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

                {historicalTreatments.length > 0 && (
                  <div className="p-3">
                    {unsavedChanges.length > 0 && (
                      <div className="text-xs font-medium text-text-tertiary uppercase tracking-wide mb-2">
                        {t('treatmentPlanPage.historicalTreatments')}
                      </div>
                    )}
                    <div className="flex flex-col gap-2">
                      {historicalTreatments.map((treatment) => (
                        <HistoryItem
                          key={treatment.procedureId}
                          title={treatment.procedureName}
                          subtitle={treatment.treatmentPlanTitle}
                          status={treatment.status}
                          comment={treatment.comment}
                          treatments={treatment.treatments ?? []}
                          date={treatment.scheduledAt || treatment.createdAt}
                          i18n={i18n}
                          t={t}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {toothHistoryQuery.isLoading && (
                  <div className="p-4 text-center">
                    <p className="text-sm text-text-tertiary">{t('common.loading')}</p>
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
  treatments?: Array<{
    id: string;
    name: string;
    code?: string | null;
    color: string;
    isActive: boolean;
  }>;
  date?: string | null;
  isUnsaved?: boolean;
  i18n?: ReturnType<typeof useTranslation>['i18n'];
  t: ReturnType<typeof useTranslation>['t'];
}

function HistoryItem(props: HistoryItemProps) {
  const statusColor =
    props.status === 'danger'
      ? 'bg-rose-500'
      : props.status === 'warning'
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <div
      className={cn(
        'rounded-lg border p-3',
        props.isUnsaved
          ? 'border-primary/30 bg-primary/5'
          : 'border-border-default bg-background-surface'
      )}
    >
      <div className="flex items-start gap-2">
        <div className={cn('w-2 h-2 rounded-full mt-1.5 shrink-0', statusColor)} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <TruncateText className="text-sm font-medium text-text-primary">
              {props.title}
            </TruncateText>
            {props.isUnsaved && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary font-medium shrink-0">
                {props.t('treatmentPlanPage.unsaved')}
              </span>
            )}
          </div>
          {props.subtitle && (
            <TruncateText as="p" className="text-xs text-text-tertiary">
              {props.subtitle}
            </TruncateText>
          )}
          {props.treatments?.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {props.treatments.map((treatment) => (
                <Badge
                  key={`history-treatment-${treatment.id}`}
                  variant={treatment.isActive ? 'outline' : 'secondary'}
                  className="gap-1 text-[10px]"
                >
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: treatment.color }}
                    aria-hidden
                  />
                  {treatment.name}
                </Badge>
              ))}
            </div>
          ) : null}
          {props.comment && (
            <p className="text-xs text-text-secondary mt-1 line-clamp-2">{props.comment}</p>
          )}
          {props.date && props.i18n && (
            <p className="text-xs text-text-tertiary mt-1">
              {formatDate(props.i18n.language, props.date)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
