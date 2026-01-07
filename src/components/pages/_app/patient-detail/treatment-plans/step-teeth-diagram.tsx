import { ToothIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  TeethSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
import { Textarea } from '@/components/ui/textarea';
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
    | 'patientDetail.teethSchema.status.healthy'
    | 'patientDetail.teethSchema.status.warning'
    | 'patientDetail.teethSchema.status.danger';
}

const STATUS_OPTIONS: StatusOption[] = [
  {
    value: 'healthy',
    tone: 'success',
    labelKey: 'patientDetail.teethSchema.status.healthy'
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

const STATUS_TONE_CLASSES: Record<StatusTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error'
};

const STATUS_ACTIVE_CLASSES: Record<StatusTone, string> = {
  success: 'border-success/30 bg-success/10',
  warning: 'border-warning/30 bg-warning/10',
  error: 'border-error/30 bg-error/10'
};

function StatusLegend() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-text-secondary">
      {STATUS_OPTIONS.map((option) => (
        <div key={option.value} className="flex items-center gap-2">
          <span
            className={cn('size-2 rounded-full', STATUS_TONE_CLASSES[option.tone])}
          />
          <span>{t(option.labelKey)}</span>
        </div>
      ))}
    </div>
  );
}

interface ToothEditorProps {
  teethDialog: UseTreatmentPlanTeethDialogHook;
}

function ToothEditor(props: ToothEditorProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border-default bg-background-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-8 rounded-md border border-border-default bg-background-base">
            <ToothIcon weight="fill" className="size-4 text-text-secondary" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-text-tertiary font-medium uppercase tracking-wider">
              {t('patientDetail.teethSchema.tooth')}
            </span>
            <span className="text-base font-semibold text-text-primary tabular-nums leading-none">
              #{props.teethDialog.selectedTooth}
            </span>
          </div>
        </div>
        <span className="text-[10px] text-text-tertiary">
          {props.teethDialog.localComment.length}/200
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {STATUS_OPTIONS.map((option) => {
          const isActive = props.teethDialog.localStatus === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => props.teethDialog.setLocalStatus(option.value)}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
                isActive
                  ? cn('text-text-primary', STATUS_ACTIVE_CLASSES[option.tone])
                  : 'border-border-default bg-background-base text-text-secondary hover:bg-background-surface'
              )}
              aria-pressed={isActive}
            >
              <span
                className={cn('size-2 rounded-full', STATUS_TONE_CLASSES[option.tone])}
              />
              <span className="truncate">{t(option.labelKey)}</span>
            </button>
          );
        })}
      </div>
      <Textarea
        value={props.teethDialog.localComment}
        onChange={(e) => props.teethDialog.setLocalComment(e.target.value)}
        placeholder={t('patientDetail.teethSchema.commentPlaceholder')}
        maxLength={200}
        rows={3}
        className="resize-none text-sm bg-background-base min-h-20"
      />
    </div>
  );
}

export function StepTeethDiagram(props: StepTeethDiagramProps) {
  const { t } = useTranslation();
  const selectedToothNumber = props.teethDialog.selectedTooth;
  const hasSelection = selectedToothNumber !== null;

  const handleToothSelect = (toothNumber: number) => {
    if (selectedToothNumber !== null && selectedToothNumber !== toothNumber) {
      props.teethDialog.saveSelectedTooth();
    }
    props.teethDialog.selectTooth(toothNumber);
  };

  return (
    <div className="flex flex-col gap-4 h-[470px] px-6 py-4">
      <div className="flex items-center justify-center rounded-xl border border-border-default bg-background-base px-3 py-2">
        <TeethSchema
          teethData={props.teethDialog.activeTeethData}
          selectedTooth={props.teethDialog.selectedTooth}
          onToothSelect={handleToothSelect}
          orientation="horizontal"
        />
      </div>
      <div className="flex-1 min-h-0">
        {hasSelection ? (
          <ToothEditor teethDialog={props.teethDialog} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 rounded-xl border border-border-subtle bg-background-surface/40 px-4 py-6 text-center">
            <ToothIcon weight="duotone" className="size-5 text-text-tertiary" />
            <span className="text-sm text-text-secondary">
              {t('patientDetail.teethSchema.tapToEdit')}
            </span>
            <StatusLegend />
          </div>
        )}
      </div>
    </div>
  );
}
