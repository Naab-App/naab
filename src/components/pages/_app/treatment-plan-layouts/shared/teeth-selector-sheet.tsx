import { useState } from 'react';

import { useTranslation } from 'react-i18next';

import {
  TeethSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import type { UseTreatmentPlanLayoutsDemoHook } from '@/hooks/pages/_app/treatment-plan-layouts-demo';
import { cn } from '@/utils/common';

interface TeethSelectorSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visitIndex: number;
  treatmentPlan: UseTreatmentPlanLayoutsDemoHook;
}

type StatusTone = 'warning' | 'error';

interface StatusOption {
  value: ToothStatus;
  tone: StatusTone;
  labelKey: string;
}

const STATUS_OPTIONS: StatusOption[] = [
  {
    value: 'warning',
    tone: 'warning',
    labelKey: 'treatmentPlanPage.teethStatus.warning'
  },
  {
    value: 'danger',
    tone: 'error',
    labelKey: 'treatmentPlanPage.teethStatus.danger'
  }
];

const STATUS_ACTIVE_CLASSES: Record<StatusTone, string> = {
  warning: 'bg-warning text-warning-foreground',
  error: 'bg-error text-error-foreground'
};

const STATUS_INACTIVE_CLASSES: Record<StatusTone, string> = {
  warning:
    'bg-background-base text-text-secondary hover:text-warning hover:bg-warning/10',
  error:
    'bg-background-base text-text-secondary hover:text-error hover:bg-error/10'
};

export function TeethSelectorSheet(props: TeethSelectorSheetProps) {
  const { t } = useTranslation();
  const tp = props.treatmentPlan;
  const [focusedTooth, setFocusedTooth] = useState<number | null>(null);

  const teethData = (tp.form.watch(`visits.${props.visitIndex}.teethData`) ??
    {}) as Record<
    string,
    { toothNumber: number; status: ToothStatus; comment?: string }
  >;

  const focusedToothData =
    focusedTooth !== null ? teethData[focusedTooth] : undefined;
  const hasFocus = focusedTooth !== null;

  const setTeethData = (next: typeof teethData) => {
    tp.form.setValue(`visits.${props.visitIndex}.teethData`, next, {
      shouldDirty: true,
      shouldValidate: true
    });
  };

  const handleToothSelect = (toothNumber: number) => {
    const isAlreadySelected = teethData[toothNumber] !== undefined;
    if (isAlreadySelected) {
      setFocusedTooth(toothNumber);
    } else {
      const next = {
        ...teethData,
        [toothNumber]: { toothNumber, status: 'warning' as ToothStatus }
      };
      setTeethData(next);
      setFocusedTooth(toothNumber);
    }
  };

  const handleStatusClick = (status: ToothStatus) => {
    if (focusedTooth === null) return;
    if (focusedToothData?.status === status) {
      // Deselect tooth
      const next = { ...teethData };
      delete next[focusedTooth];
      setTeethData(next);
      const remaining = Object.values(next)
        .map((t) => t.toothNumber)
        .sort((a, b) => a - b);
      setFocusedTooth(remaining.length > 0 ? remaining[0] : null);
    } else {
      const next = {
        ...teethData,
        [focusedTooth]: { ...teethData[focusedTooth], status }
      };
      setTeethData(next);
    }
  };

  const handleCommentChange = (comment: string) => {
    if (focusedTooth === null) return;
    const existing = teethData[focusedTooth] ?? {
      toothNumber: focusedTooth,
      status: 'warning' as ToothStatus
    };
    const next = {
      ...teethData,
      [focusedTooth]: {
        ...existing,
        comment: comment.trim().length > 0 ? comment : undefined
      }
    };
    setTeethData(next);
  };

  return (
    <Sheet open={props.open} onOpenChange={props.onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] p-0">
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle>{t('treatmentPlanPage.selectTeethTitle')}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-4 p-6 h-[calc(100%-65px)] overflow-y-auto">
          <div className="flex items-center justify-center flex-1 rounded-xl border border-border-default bg-background-surface px-3 py-4 min-h-[300px]">
            <TeethSchema
              teethData={teethData}
              selectedTooth={focusedTooth}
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
                {hasFocus ? `#${focusedTooth}` : '#--'}
              </span>
            </div>
            <div className="flex rounded-md border border-border-default overflow-hidden">
              {STATUS_OPTIONS.map((option, idx) => {
                const isActive = focusedToothData?.status === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleStatusClick(option.value)}
                    className={cn(
                      'h-9 px-3 text-xs font-medium cursor-pointer transition-colors',
                      idx === 0 && 'border-e border-border-default',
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
              onChange={(e) => handleCommentChange(e.target.value)}
              placeholder={t('treatmentPlanPage.toothCommentPlaceholder')}
              maxLength={200}
              className="flex-1 h-9 text-sm bg-background-base"
              disabled={
                !hasFocus ||
                !focusedToothData?.status ||
                focusedToothData.status === 'healthy'
              }
            />
          </div>
          <div className="flex justify-end pt-2">
            <Button type="button" onClick={() => props.onOpenChange(false)}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
