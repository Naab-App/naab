import { useMemo, useState } from 'react';

import { TeethIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import {
  type TeethData,
  TeethSchema,
  type ToothStatus
} from '@/components/common/teeth-schema';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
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

  const setTeethData = (next: typeof rawTeethData) => {
    // @ts-expect-error - Form schema expects strict TeethData but we handle defaults in normalization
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
    const next = {
      ...rawTeethData,
      [toothNumber]: {
        toothNumber,
        status,
        comment: existing?.comment
      }
    };
    setTeethData(next);
  };

  const handleCommentChange = (toothNumber: number, comment: string) => {
    const existing = rawTeethData[toothNumber];
    // If tooth doesn't exist yet and comment is being added, create with default status
    if (!existing) {
      const next = {
        ...rawTeethData,
        [toothNumber]: {
          toothNumber,
          status: 'warning' as ToothStatus,
          comment: comment.trim().length > 0 ? comment : undefined
        }
      };
      setTeethData(next);
      return;
    }
    const next = {
      ...rawTeethData,
      [toothNumber]: {
        ...existing,
        comment: comment.trim().length > 0 ? comment : undefined
      }
    };
    setTeethData(next);
  };

  const handleRemoveTooth = (toothNumber: number) => {
    const next = { ...rawTeethData };
    delete next[toothNumber];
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

  // Mobile: Use Sheet
  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="p-0 h-[95dvh] rounded-t-2xl flex flex-col"
          showCloseButton={false}
        >
          <SheetHeader className="px-4 py-3 border-b border-border-default shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TeethIcon size={18} className="text-primary" weight="duotone" />
                </div>
                <div>
                  <SheetTitle className="text-base">{dialogTitle}</SheetTitle>
                  <p className="text-xs text-text-tertiary">
                    {t('treatmentPlanPage.editTeethSubtitle')}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="equal"
                onClick={() => onOpenChange(false)}
              >
                <XIcon size={20} />
              </Button>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto">
            {/* Teeth Schema */}
            <div className="p-4 bg-background-surface border-b border-border-default">
              <div className="flex items-center justify-center">
                <TeethSchema
                  teethData={teethData}
                  selectedTooth={selectedTooth}
                  onToothSelect={handleToothSelect}
                  orientation="horizontal"
                />
              </div>
            </div>

            {/* Tooth Details */}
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
                <div className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-background-muted flex items-center justify-center mx-auto mb-4">
                    <TeethIcon
                      size={32}
                      className="text-text-tertiary"
                      weight="duotone"
                    />
                  </div>
                  <p className="text-sm text-text-secondary">
                    {t('treatmentPlanPage.selectToothToEdit')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: Use Dialog
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="md:max-w-5xl p-0 overflow-hidden h-[85dvh] max-h-[700px]"
        showCloseButton={false}
      >
        <DialogHeader className="px-6 py-4 border-b border-border-default shrink-0 bg-background-surface">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <TeethIcon size={22} className="text-primary" weight="duotone" />
              </div>
              <div>
                <DialogTitle className="text-lg">{dialogTitle}</DialogTitle>
                <p className="text-sm text-text-tertiary">
                  {t('treatmentPlanPage.editTeethSubtitle')}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="equal"
              onClick={() => onOpenChange(false)}
            >
              <XIcon size={20} />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Left Column - Teeth Schema */}
          <div className="w-[380px] shrink-0 border-e border-border-default bg-background-surface p-6 flex items-center justify-center overflow-y-auto">
            <TeethSchema
              teethData={teethData}
              selectedTooth={selectedTooth}
              onToothSelect={handleToothSelect}
              orientation="vertical"
            />
          </div>

          {/* Right Column - Tooth Details */}
          <div className="flex-1 flex flex-col overflow-hidden bg-background-base">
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
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-20 h-20 rounded-2xl bg-background-muted flex items-center justify-center mx-auto mb-4">
                    <TeethIcon
                      size={40}
                      className="text-text-tertiary"
                      weight="duotone"
                    />
                  </div>
                  <h3 className="text-base font-medium text-text-primary mb-1">
                    {t('treatmentPlanPage.noToothSelected')}
                  </h3>
                  <p className="text-sm text-text-secondary max-w-[240px]">
                    {t('treatmentPlanPage.selectToothToEdit')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
