import { useEffect, useMemo, useState } from 'react';

import { ToothIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { ToothDetailsPanel } from './tooth-details-panel';
import { DialogWrapper } from '@/components/common/dialog-wrapper';
import {
  buildTreatmentCatalogMap,
  type TeethData,
  TeethSchema,
  type ToothTreatmentCatalogItem,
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

interface TeethSchemaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  visitIndex: number;
  treatmentPlan: UseTreatmentPlanHook;
  patientId: string;
}

export function TeethSchemaDialog(props: TeethSchemaDialogProps) {
  const tp = props.treatmentPlan;
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);

  useEffect(() => {
    if (!props.open) {
      setSelectedTooth(null);
    }
  }, [props.open]);

  const visitTitle = tp.form.watch(`visits.${props.visitIndex}.name`) ?? '';
  const watchedTeethData = tp.form.watch(`visits.${props.visitIndex}.teethData`);
  const treatmentsSummaryQuery = api.treatments.hooks.useGetTreatmentsSummary(
    undefined,
    { enabled: props.open }
  );

  const treatmentsCatalogMap = useMemo(
    () =>
      buildTreatmentCatalogMap(
        (treatmentsSummaryQuery.data?.data ?? []) as ToothTreatmentCatalogItem[]
      ),
    [treatmentsSummaryQuery.data?.data]
  );

  const rawTeethData = useMemo(() => {
    return (watchedTeethData ?? {}) as Record<
      string,
      {
        toothNumber: number;
        status?: ToothStatus;
        treatmentIds?: string[];
        comment?: string;
      }
    >;
  }, [watchedTeethData]);

  const teethData: TeethData = useMemo(() => {
    const normalized: TeethData = {};
    for (const [key, value] of Object.entries(rawTeethData)) {
      normalized[Number(key)] = {
        toothNumber: value.toothNumber,
        status: value.status ?? 'warning',
        treatmentIds: value.treatmentIds ?? [],
        comment: value.comment
      };
    }
    return normalized;
  }, [rawTeethData]);

  type FormTeethData = Record<
    string,
    {
      toothNumber: number;
      status: ToothStatus;
      treatmentIds?: string[];
      comment?: string;
    }
  >;

  const setTeethData = (next: FormTeethData) => {
    tp.form.setValue(`visits.${props.visitIndex}.teethData`, next, {
      shouldDirty: true
    });
  };

  const cloneRawTeethData = (): FormTeethData => {
    const next: FormTeethData = {};
    for (const [key, value] of Object.entries(rawTeethData)) {
      next[key] = {
        toothNumber: value.toothNumber,
        status: value.status ?? 'warning',
        treatmentIds: value.treatmentIds ?? [],
        comment: value.comment
      };
    }
    return next;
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
    const next = cloneRawTeethData();
    next[toothNumber] = {
      toothNumber,
      status,
      treatmentIds: existing?.treatmentIds ?? [],
      comment: existing?.comment
    };
    setTeethData(next);
  };

  const handleCommentChange = (toothNumber: number, comment: string) => {
    const existing = rawTeethData[toothNumber];
    const next = cloneRawTeethData();
    next[toothNumber] = {
      toothNumber,
      status: existing?.status ?? 'warning',
      treatmentIds: existing?.treatmentIds ?? [],
      comment: comment.trim().length > 0 ? comment : undefined
    };
    setTeethData(next);
  };

  const handleTreatmentIdsChange = (
    toothNumber: number,
    treatmentIds: string[]
  ) => {
    const existing = rawTeethData[toothNumber];
    const next = cloneRawTeethData();
    next[toothNumber] = {
      toothNumber,
      status: existing?.status ?? 'warning',
      treatmentIds,
      comment: existing?.comment
    };
    setTeethData(next);
  };

  const handleRemoveTooth = (toothNumber: number) => {
    const next: FormTeethData = {};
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
    t('treatmentPlanPage.visitNumber', { number: props.visitIndex + 1 });

  const selectedToothStatus = selectedTooth
    ? (teethData[selectedTooth]?.status ?? 'healthy')
    : 'healthy';
  const selectedToothComment = selectedTooth
    ? (teethData[selectedTooth]?.comment ?? '')
    : '';

  if (isMobile) {
    return (
      <Sheet open={props.open} onOpenChange={props.onOpenChange}>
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
              onClick={() => props.onOpenChange(false)}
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
                    treatmentCatalogMap={treatmentsCatalogMap}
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
                    treatmentIds={teethData[selectedTooth]?.treatmentIds ?? []}
                    comment={selectedToothComment}
                    onStatusChange={(status) =>
                      handleStatusChange(selectedTooth, status)
                    }
                    onTreatmentIdsChange={(treatmentIds) =>
                      handleTreatmentIdsChange(selectedTooth, treatmentIds)
                    }
                    onCommentChange={(comment) =>
                      handleCommentChange(selectedTooth, comment)
                    }
                    treatmentsCatalog={treatmentsSummaryQuery.data?.data ?? []}
                    patientId={props.patientId}
                    treatmentPlan={tp}
                    currentVisitIndex={props.visitIndex}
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
                        {t('treatmentPlanPage.noTeethSelected')}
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
      open={props.open}
      onOpenChange={props.onOpenChange}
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
              treatmentCatalogMap={treatmentsCatalogMap}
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
                treatmentIds={teethData[selectedTooth]?.treatmentIds ?? []}
                comment={selectedToothComment}
                onStatusChange={(status) =>
                  handleStatusChange(selectedTooth, status)
                }
                onTreatmentIdsChange={(treatmentIds) =>
                  handleTreatmentIdsChange(selectedTooth, treatmentIds)
                }
                onCommentChange={(comment) =>
                  handleCommentChange(selectedTooth, comment)
                }
                treatmentsCatalog={treatmentsSummaryQuery.data?.data ?? []}
                patientId={props.patientId}
                treatmentPlan={tp}
                currentVisitIndex={props.visitIndex}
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
                    {t('treatmentPlanPage.noTeethSelected')}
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
