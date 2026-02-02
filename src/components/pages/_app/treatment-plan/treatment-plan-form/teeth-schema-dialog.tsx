import { useEffect, useMemo, useState } from 'react';

import { ToothIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import {
  type TeethData,
  TeethSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useBreakpoint } from '@/hooks/common';
import type { UseTreatmentPlanHook } from '@/hooks/pages/_app/treatment-plan';

import { ToothDetailsPanel } from './tooth-details-panel';

interface TeethSchemaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visitIndex: number;
  treatmentPlan: UseTreatmentPlanHook;
  patientId: string;
}

export function TeethSchemaDialog({
  open,
  onOpenChange,
  visitIndex,
  treatmentPlan: tp,
  patientId
}: TeethSchemaDialogProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedTooth(null);
    }
  }, [open]);

  const visitTitle = tp.form.watch(`visits.${visitIndex}.name`) ?? '';
  const watchedTeethData = tp.form.watch(`visits.${visitIndex}.teethData`);

  const rawTeethData = useMemo(() => {
    return (watchedTeethData ?? {}) as Record<
      string,
      { toothNumber: number; status?: ToothStatus; comment?: string }
    >;
  }, [watchedTeethData]);

  const teethData: TeethData = useMemo(() => {
    const normalized: TeethData = {};
    for (const [key, value] of Object.entries(rawTeethData)) {
      normalized[Number(key)] = {
        toothNumber: value.toothNumber,
        status: value.status ?? 'warning',
        comment: value.comment
      };
    }
    return normalized;
  }, [rawTeethData]);

  const setTeethData = (next: Record<string, { toothNumber: number; status: ToothStatus; comment?: string }>) => {
    tp.form.setValue(`visits.${visitIndex}.teethData`, next, {
      shouldDirty: true,
      shouldValidate: true
    });
  };

  const handleToothSelect = (toothNumber: number) => {
    setSelectedTooth(toothNumber);
  };

  const handleStatusChange = (toothNumber: number, status: ToothStatus) => {
    if (status === 'healthy') {
      handleRemoveTooth(toothNumber);
      return;
    }
    const existing = rawTeethData[toothNumber];
    const next: Record<string, { toothNumber: number; status: ToothStatus; comment?: string }> = {};
    for (const [key, value] of Object.entries(rawTeethData)) {
      next[key] = {
        toothNumber: value.toothNumber,
        status: value.status ?? 'warning',
        comment: value.comment
      };
    }
    next[toothNumber] = {
      toothNumber,
      status,
      comment: existing?.comment
    };
    setTeethData(next);
  };

  const handleCommentChange = (toothNumber: number, comment: string) => {
    const existing = rawTeethData[toothNumber];
    const next: Record<string, { toothNumber: number; status: ToothStatus; comment?: string }> = {};
    for (const [key, value] of Object.entries(rawTeethData)) {
      next[key] = {
        toothNumber: value.toothNumber,
        status: value.status ?? 'warning',
        comment: value.comment
      };
    }
    next[toothNumber] = {
      toothNumber,
      status: existing?.status ?? 'warning',
      comment: comment.trim().length > 0 ? comment : undefined
    };
    setTeethData(next);
  };

  const handleRemoveTooth = (toothNumber: number) => {
    const next: Record<string, { toothNumber: number; status: ToothStatus; comment?: string }> = {};
    for (const [key, value] of Object.entries(rawTeethData)) {
      if (key !== String(toothNumber)) {
        next[key] = {
          toothNumber: value.toothNumber,
          status: value.status ?? 'warning',
          comment: value.comment
        };
      }
    }
    setTeethData(next);
  };

  const dialogTitle =
    visitTitle.trim() ||
    t('treatmentPlanPage.visitNumber', { number: visitIndex + 1 });

  const selectedToothStatus = selectedTooth
    ? (teethData[selectedTooth]?.status ?? 'healthy')
    : 'healthy';
  const selectedToothComment = selectedTooth
    ? (teethData[selectedTooth]?.comment ?? '')
    : '';


  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="p-0 h-[95dvh] rounded-t-2xl flex flex-col"
          showCloseButton={false}
        >
          <SheetHeader className="flex flex-row items-center gap-3 px-4 py-3 bg-background-surface border-b border-border-subtle shrink-0">
            <div className="rounded-xl bg-background-base p-2 border border-border-default">
              <ToothIcon size={20} className="text-primary" weight="duotone" />
            </div>
            <div className="flex-1">
              <SheetTitle className="text-base">{dialogTitle}</SheetTitle>
              <p className="text-xs text-text-tertiary">
                {t('treatmentPlanPage.editTeethSubtitle')}
              </p>
            </div>
            <Button
              variant="ghost"
              size="equal"
              onClick={() => onOpenChange(false)}
            >
              <XIcon size={20} />
            </Button>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto">
            <div className="p-3 bg-background-base">
              <div className="bg-background-surface rounded-2xl p-2 border border-border-subtle flex items-center justify-center h-[280px]">
                <div className="flex items-center justify-center w-full">
                  <TeethSchema
                    teethData={teethData}
                    selectedTooth={selectedTooth}
                    onToothSelect={handleToothSelect}
                    orientation="horizontal"
                  />
                </div>
              </div>
            </div>

            <div className="p-3 pt-0 bg-background-base">
              <div className="bg-background-surface rounded-2xl border border-border-subtle overflow-hidden">
                {selectedTooth ? (
                  <ToothDetailsPanel
                    toothNumber={selectedTooth}
                    status={selectedToothStatus}
                    comment={selectedToothComment}
                    onStatusChange={(status) =>
                      handleStatusChange(selectedTooth, status)
                    }
                    onCommentChange={(comment) =>
                      handleCommentChange(selectedTooth, comment)
                    }
                    patientId={patientId}
                    treatmentPlan={tp}
                    currentVisitIndex={visitIndex}
                  />
                ) : (
                  <div className="flex items-center justify-center p-8">
                    <div className="text-center max-w-[240px]">
                      <div className="w-16 h-16 rounded-2xl bg-background-muted/60 flex items-center justify-center mx-auto mb-4 border border-border-subtle">
                        <ToothIcon
                          size={28}
                          className="text-text-tertiary"
                          weight="duotone"
                        />
                      </div>
                      <h3 className="text-sm font-semibold text-text-primary mb-1">
                        {t('treatmentPlanPage.noToothSelected')}
                      </h3>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {t('treatmentPlanPage.selectToothToEdit')}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }


  return (
    <DialogWrapper
      open={open}
      onOpenChange={onOpenChange}
      title={dialogTitle}
      icon={ToothIcon}
      maxWidth="md:max-w-5xl"
      hideFooter
    >
      <div className="flex-1 flex overflow-hidden gap-x-5">
        <div className="shrink-0 bg-background-base p-6 flex items-center pe-0 justify-center overflow-y-auto">
          <div className="bg-background-surface rounded-2xl p-5 border border-border-subtle">
            <TeethSchema
              teethData={teethData}
              selectedTooth={selectedTooth}
              onToothSelect={handleToothSelect}
              orientation="vertical"
            />
          </div>
        </div>

        <div className="flex-1 bg-background-base p-6 ps-0 overflow-y-auto">
          <div className="bg-background-surface rounded-2xl border border-border-subtle h-full overflow-hidden flex flex-col">
            {selectedTooth ? (
              <ToothDetailsPanel
                toothNumber={selectedTooth}
                status={selectedToothStatus}
                comment={selectedToothComment}
                onStatusChange={(status) =>
                  handleStatusChange(selectedTooth, status)
                }
                onCommentChange={(comment) =>
                  handleCommentChange(selectedTooth, comment)
                }
                patientId={patientId}
                treatmentPlan={tp}
                currentVisitIndex={visitIndex}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="text-center max-w-[280px]">
                  <div className="w-20 h-20 rounded-2xl bg-background-muted/60 flex items-center justify-center mx-auto mb-5 border border-border-subtle">
                    <ToothIcon
                      size={36}
                      className="text-text-tertiary"
                      weight="duotone"
                    />
                  </div>
                  <h3 className="text-base font-semibold text-text-primary mb-2">
                    {t('treatmentPlanPage.noToothSelected')}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {t('treatmentPlanPage.selectToothToEdit')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DialogWrapper>
  );
}
