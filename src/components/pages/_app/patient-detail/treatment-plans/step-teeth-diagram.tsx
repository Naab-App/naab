import { useTranslation } from 'react-i18next';

import {
  TeethSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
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

  return (
    <div className="flex flex-col gap-4 h-[470px] px-6 py-4">
      <div className="flex items-center justify-center flex-1 rounded-xl border border-border-default bg-background-base px-3 py-2">
        <TeethSchema
          teethData={props.teethDialog.activeTeethData}
          selectedTooth={focusedToothNumber}
          onToothSelect={handleToothSelect}
          orientation="horizontal"
        />
      </div>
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
                  index < STATUS_OPTIONS.length - 1 && 'border-e border-border-default',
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
    </div>
  );
}
