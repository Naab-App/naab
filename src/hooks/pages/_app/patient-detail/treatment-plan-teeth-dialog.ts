import { useCallback, useMemo, useState } from 'react';

import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';

import type { TeethData, ToothStatus } from '@/components/common/teeth-schema';

export type UseTreatmentPlanTeethDialogHook = ReturnType<
  typeof useTreatmentPlanTeethDialog
>;

interface UseTreatmentPlanTeethDialogProps {
  form: UseAddTreatmentPlanDialogHook['form'];
}

function getExistingToothFromTeethData(teethData: TeethData): {
  toothNumber: number | null;
  status: ToothStatus;
  comment: string;
} {
  const entries = Object.values(teethData);
  if (entries.length === 0) {
    return { toothNumber: null, status: 'healthy', comment: '' };
  }
  const existing = entries[0];
  return {
    toothNumber: existing.toothNumber,
    status: existing.status,
    comment: existing.comment ?? ''
  };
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
  const previewTeethData = useMemo<TeethData>(() => {
    if (selectedTooth === null) return {};
    return {
      [selectedTooth]: {
        toothNumber: selectedTooth,
        status: localStatus,
        comment: localComment.trim() || undefined
      }
    };
  }, [selectedTooth, localStatus, localComment]);

  const openForVisit = useCallback(
    (nextVisitIndex: number) => {
      setVisitIndex(nextVisitIndex);
      const currentTeethData = (props.form.getValues(
        `visits.${nextVisitIndex}.teethData`
      ) ?? {}) as unknown as TeethData;
      const existing = getExistingToothFromTeethData(currentTeethData);
      setSelectedTooth(existing.toothNumber);
      setLocalStatus(existing.status);
      setLocalComment(existing.comment);
    },
    [props.form]
  );

  const selectTooth = useCallback((toothNumber: number) => {
    setSelectedTooth(toothNumber);
  }, []);

  const canSaveSelectedTooth = visitIndex !== null && selectedTooth !== null;

  const saveSelectedTooth = useCallback(() => {
    if (visitIndex === null || selectedTooth === null) return;
    const trimmedComment = localComment.trim();
    const newTeethData: TeethData = {
      [selectedTooth]: {
        toothNumber: selectedTooth,
        status: localStatus,
        comment: trimmedComment.length > 0 ? trimmedComment : undefined
      }
    };
    props.form.setValue(
      `visits.${visitIndex}.teethData`,
      newTeethData as unknown as Record<
        string,
        { toothNumber: number; status: ToothStatus; comment?: string }
      >,
      { shouldDirty: true }
    );
  }, [localComment, localStatus, props.form, selectedTooth, visitIndex]);

  return {
    visitIndex,
    openForVisit,
    activeTeethData,
    previewTeethData,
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
