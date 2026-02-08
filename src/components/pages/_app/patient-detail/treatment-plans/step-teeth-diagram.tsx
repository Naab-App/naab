import { useMemo } from 'react';

import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import {
  buildTreatmentCatalogMap,
  type ToothStatus,
  type ToothTreatmentCatalogItem,
  TeethSchema
} from '@/components/common/teeth-schema';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import type { UseTreatmentPlanTeethDialogHook } from '@/hooks/pages/_app/patient-detail/treatment-plan-teeth-dialog';
import { cn } from '@/utils/common';

interface StepTeethDiagramProps {
  teethDialog: UseTreatmentPlanTeethDialogHook;
}

type StatusTone = 'success' | 'warning' | 'error';

interface StatusOption {
  value: ToothStatus;
  tone: StatusTone;
  labelKey:
  | 'patientDetail.teethSchema.status.good'
  | 'patientDetail.teethSchema.status.warning'
  | 'patientDetail.teethSchema.status.danger';
}

const STATUS_OPTIONS: StatusOption[] = [
  {
    value: 'healthy',
    tone: 'success',
    labelKey: 'patientDetail.teethSchema.status.good'
  },
  {
    value: 'warning',
    tone: 'warning',
    labelKey: 'patientDetail.teethSchema.status.warning'
  },
  {
    value: 'danger',
    tone: 'error',
    labelKey: 'patientDetail.teethSchema.status.danger'
  }
];

const STATUS_ACTIVE_CLASSES: Record<StatusTone, string> = {
  success: 'bg-success text-success-foreground',
  warning: 'bg-warning text-warning-foreground',
  error: 'bg-error text-error-foreground'
};
const STATUS_INACTIVE_CLASSES: Record<StatusTone, string> = {
  success:
    'bg-background-base text-text-secondary hover:text-success hover:bg-success/10',
  warning:
    'bg-background-base text-text-secondary hover:text-warning hover:bg-warning/10',
  error:
    'bg-background-base text-text-secondary hover:text-error hover:bg-error/10'
};

export function StepTeethDiagram(props: StepTeethDiagramProps) {
  const { t } = useTranslation();
  const focusedToothNumber = props.teethDialog.focusedTooth;
  const focusedToothData =
    focusedToothNumber !== null
      ? props.teethDialog.activeTeethData[focusedToothNumber]
      : undefined;
  const hasFocus = focusedToothNumber !== null;

  const treatmentsSummaryQuery = api.treatments.hooks.useGetTreatmentsSummary();

  const sortedTreatments = useMemo(
    () =>
      [...(treatmentsSummaryQuery.data?.data ?? [])].sort((a, b) => {
        const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        if (orderDiff !== 0) {
          return orderDiff;
        }
        return a.name.localeCompare(b.name);
      }),
    [treatmentsSummaryQuery.data?.data]
  );

  const treatmentCatalogMap = useMemo(
    () =>
      buildTreatmentCatalogMap(
        sortedTreatments as ToothTreatmentCatalogItem[]
      ),
    [sortedTreatments]
  );

  const focusedTreatmentIds = focusedToothData?.treatmentIds;
  const assignedTreatmentIds = focusedTreatmentIds ?? [];
  const selectedTreatments = useMemo(
    () =>
      (focusedTreatmentIds ?? [])
        .map((treatmentId) => treatmentCatalogMap[treatmentId])
        .filter(
          (treatment): treatment is (typeof sortedTreatments)[number] =>
            Boolean(treatment)
        ),
    [focusedTreatmentIds, treatmentCatalogMap]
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

  const handleToothSelect = (toothNumber: number) => {
    const isAlreadySelected =
      props.teethDialog.activeTeethData[toothNumber] !== undefined;
    if (isAlreadySelected) {
      props.teethDialog.focusTooth(toothNumber);
    } else {
      props.teethDialog.toggleTooth(toothNumber);
    }
  };

  const handleStatusClick = (status: ToothStatus) => {
    if (focusedToothNumber === null) return;
    props.teethDialog.setToothStatus(focusedToothNumber, status);
  };

  const handleTreatmentToggle = (treatmentId: string, nextChecked: boolean) => {
    if (focusedToothNumber === null) {
      return;
    }

    if (nextChecked) {
      if (assignedTreatmentIds.includes(treatmentId)) {
        return;
      }
      props.teethDialog.setToothTreatments(focusedToothNumber, [
        ...assignedTreatmentIds,
        treatmentId
      ]);
      return;
    }

    props.teethDialog.setToothTreatments(
      focusedToothNumber,
      assignedTreatmentIds.filter((assignedTreatmentId) => assignedTreatmentId !== treatmentId)
    );
  };

  return (
    <div className="flex flex-col gap-4 h-[470px] px-6 py-4">
      <div className="flex items-center justify-center flex-1 rounded-xl border border-border-default bg-background-base px-3 py-2">
        <TeethSchema
          teethData={props.teethDialog.activeTeethData}
          treatmentCatalogMap={treatmentCatalogMap}
          selectedTooth={focusedToothNumber}
          onToothSelect={handleToothSelect}
          orientation="horizontal"
        />
      </div>

      <div className="flex flex-col gap-3">
        <div
          className={cn(
            'flex items-center gap-3 rounded-lg border border-border-default bg-background-surface p-3 transition-opacity',
            !hasFocus && 'opacity-50 pointer-events-none'
          )}
        >
          <div className="flex items-center justify-center min-w-14 h-9 rounded-md border border-border-default bg-background-base px-3">
            <span className="text-sm font-semibold text-text-primary tabular-nums">
              {hasFocus ? `#${focusedToothNumber}` : '#--'}
            </span>
          </div>
          <div className="flex rounded-md border border-border-default overflow-hidden">
            {STATUS_OPTIONS.map((option, index) => {
              const isActive = focusedToothData?.status === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleStatusClick(option.value)}
                  className={cn(
                    'h-9 px-3 text-xs font-medium cursor-pointer transition-colors focus-visible:outline-none',
                    index < STATUS_OPTIONS.length - 1 &&
                    'border-e border-border-default',
                    isActive
                      ? STATUS_ACTIVE_CLASSES[option.tone]
                      : STATUS_INACTIVE_CLASSES[option.tone]
                  )}
                >
                  {t(option.labelKey)}
                </button>
              );
            })}
          </div>
          <Input
            value={focusedToothData?.comment ?? ''}
            onChange={(e) => {
              if (focusedToothNumber === null) return;
              props.teethDialog.setToothComment(
                focusedToothNumber,
                e.target.value
              );
            }}
            placeholder={t('patientDetail.teethSchema.commentPlaceholder')}
            maxLength={200}
            className="flex-1 h-9 text-sm bg-background-base"
            disabled={
              !hasFocus ||
              !focusedToothData?.status ||
              focusedToothData.status === 'healthy'
            }
          />
        </div>

        <div
          className={cn(
            'rounded-lg border border-border-default bg-background-surface p-3 transition-opacity',
            !hasFocus && 'opacity-50 pointer-events-none'
          )}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-text-primary">
              {t('treatmentPlanPage.toothTreatments')}
            </p>
            {selectedTreatments.length > 0 ? (
              <div className="flex flex-wrap items-center justify-end gap-1.5">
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
          </div>

          <div className="flex max-h-28 flex-col gap-1.5 overflow-y-auto rounded-md border border-border-default bg-background-base p-2">
            {treatmentOptions.length > 0 ? (
              treatmentOptions.map((treatment) => {
                const isChecked = assignedTreatmentIds.includes(treatment.id);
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
      </div>
    </div>
  );
}
