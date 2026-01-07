import { useCallback, useMemo, useState } from 'react';

import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';

import type { TeethData, ToothData, ToothStatus } from '@/components/common/teeth-schema';

export type UseTreatmentPlanTeethDialogHook = ReturnType<
  typeof useTreatmentPlanTeethDialog
>;

interface UseTreatmentPlanTeethDialogProps {
  form: UseAddTreatmentPlanDialogHook['form'];
}

type TeethDataFormValue = Record<string, ToothData>;

function getToothDataFromTeethData(
  teethData: TeethData,
  toothNumber: number
): ToothData | undefined {
  return teethData[toothNumber];
}

export function useTreatmentPlanTeethDialog(
  props: UseTreatmentPlanTeethDialogProps
) {
  const [visitIndex, setVisitIndex] = useState<number | null>(null);
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [localStatus, setLocalStatus] = useState<ToothStatus>('healthy');
  const [localComment, setLocalComment] = useState('');

  const watchedTeethData =
    visitIndex === null
      ? undefined
      : props.form.watch(`visits.${visitIndex}.teethData`);
  const activeTeethData = useMemo(
    () => ((watchedTeethData ?? {}) as unknown as TeethData),
    [watchedTeethData]
  );

  const openForVisit = useCallback((nextVisitIndex: number) => {
    setVisitIndex(nextVisitIndex);
    setSelectedTooth(null);
    setLocalStatus('healthy');
    setLocalComment('');
  }, []);

  const selectTooth = useCallback(
    (toothNumber: number) => {
      setSelectedTooth(toothNumber);
      const savedToothData = getToothDataFromTeethData(
        activeTeethData,
        toothNumber
      );
      setLocalStatus(savedToothData?.status ?? 'healthy');
      setLocalComment(savedToothData?.comment ?? '');
    },
    [activeTeethData]
  );

  const canSaveSelectedTooth = visitIndex !== null && selectedTooth !== null;

  const saveSelectedTooth = useCallback(() => {
    if (visitIndex === null || selectedTooth === null) return;

    const trimmedComment = localComment.trim();
    const shouldKeep =
      localStatus !== 'healthy' || trimmedComment.length > 0;

    const current = (props.form.getValues(
      `visits.${visitIndex}.teethData`
    ) ?? {}) as unknown as TeethData;

    const next: TeethData = { ...current };

    if (shouldKeep) {
      next[selectedTooth] = {
        toothNumber: selectedTooth,
        status: localStatus,
        comment: trimmedComment.length > 0 ? trimmedComment : undefined
      };
    } else {
      delete next[selectedTooth];
    }

    props.form.setValue(
      `visits.${visitIndex}.teethData`,
      next as unknown as TeethDataFormValue,
      {
        shouldDirty: true
      }
    );
  }, [localComment, localStatus, props.form, selectedTooth, visitIndex]);

  return {
    visitIndex,
    openForVisit,
    activeTeethData,
    selectedTooth,
    selectTooth,
    localStatus,
    setLocalStatus,
    localComment,
    setLocalComment,
    canSaveSelectedTooth,
    saveSelectedTooth
  };
}
