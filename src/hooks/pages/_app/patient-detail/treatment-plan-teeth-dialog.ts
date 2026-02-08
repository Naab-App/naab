import { useCallback, useMemo, useState } from 'react';

import type { TeethData, ToothStatus } from '@/components/common/teeth-schema';
import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';

export type UseTreatmentPlanTeethDialogHook = ReturnType<
  typeof useTreatmentPlanTeethDialog
>;

interface UseTreatmentPlanTeethDialogProps {
  form: UseAddTreatmentPlanDialogHook['form'];
}

export function useTreatmentPlanTeethDialog(
  props: UseTreatmentPlanTeethDialogProps
) {
  const [visitIndex, setVisitIndex] = useState<number | null>(null);
  const [focusedTooth, setFocusedTooth] = useState<number | null>(null);

  const watchedTeethData =
    visitIndex === null
      ? undefined
      : props.form.watch(`visits.${visitIndex}.teethData`);
  const activeTeethData = useMemo(
    () => (watchedTeethData ?? {}) as unknown as TeethData,
    [watchedTeethData]
  );
  const selectedToothNumbers = useMemo(() => {
    return Object.values(activeTeethData)
      .map((tooth) => tooth.toothNumber)
      .sort((a, b) => a - b);
  }, [activeTeethData]);

  const openForVisit = useCallback(
    (nextVisitIndex: number) => {
      setVisitIndex(nextVisitIndex);
      const currentTeethData = (props.form.getValues(
        `visits.${nextVisitIndex}.teethData`
      ) ?? {}) as unknown as TeethData;
      const toothNumbers = Object.values(currentTeethData)
        .map((tooth) => tooth.toothNumber)
        .sort((a, b) => a - b);
      setFocusedTooth(toothNumbers.length > 0 ? toothNumbers[0] : null);
    },
    [props.form]
  );

  const getCurrentTeethData = useCallback(() => {
    if (visitIndex === null) return {};
    return (props.form.getValues(`visits.${visitIndex}.teethData`) ??
      {}) as unknown as TeethData;
  }, [props.form, visitIndex]);

  const setTeethData = useCallback(
    (next: TeethData) => {
      if (visitIndex === null) return;
      props.form.setValue(
        `visits.${visitIndex}.teethData`,
        next as unknown as Record<
          string,
          {
            toothNumber: number;
            status: ToothStatus;
            treatmentIds?: string[];
            comment?: string;
          }
        >,
        { shouldDirty: true, shouldValidate: true }
      );
    },
    [props.form, visitIndex]
  );

  const toggleTooth = useCallback(
    (toothNumber: number) => {
      if (visitIndex === null) return;
      const current = getCurrentTeethData();
      const key = toothNumber;
      if (current[key]) {
        const next = { ...current };
        delete next[key];
        setTeethData(next);
        if (focusedTooth === toothNumber) {
          const remaining = Object.values(next)
            .map((tooth) => tooth.toothNumber)
            .sort((a, b) => a - b);
          setFocusedTooth(remaining.length > 0 ? remaining[0] : null);
        }
        return;
      }
      const next: TeethData = {
        ...current,
        [key]: { toothNumber, status: 'healthy', treatmentIds: [] }
      };
      setTeethData(next);
      setFocusedTooth(toothNumber);
    },
    [focusedTooth, getCurrentTeethData, setTeethData, visitIndex]
  );

  const focusTooth = useCallback(
    (toothNumber: number) => {
      if (visitIndex === null) return;
      const current = getCurrentTeethData();
      const key = toothNumber;
      if (!current[key]) return;
      setFocusedTooth(toothNumber);
    },
    [getCurrentTeethData, visitIndex]
  );

  const removeTooth = useCallback(
    (toothNumber: number) => {
      if (visitIndex === null) return;
      const current = getCurrentTeethData();
      const key = toothNumber;
      if (!current[key]) return;
      const next = { ...current };
      delete next[key];
      setTeethData(next);
      if (focusedTooth === toothNumber) {
        const remaining = Object.values(next)
          .map((tooth) => tooth.toothNumber)
          .sort((a, b) => a - b);
        setFocusedTooth(remaining.length > 0 ? remaining[0] : null);
      }
    },
    [focusedTooth, getCurrentTeethData, setTeethData, visitIndex]
  );

  const setToothStatus = useCallback(
    (toothNumber: number, status: ToothStatus) => {
      if (visitIndex === null) return;
      const current = getCurrentTeethData();
      const existing = current[toothNumber] ?? { toothNumber };
      const next: TeethData = {
        ...current,
        [toothNumber]: { ...existing, status }
      };
      setTeethData(next);
    },
    [getCurrentTeethData, setTeethData, visitIndex]
  );

  const setToothComment = useCallback(
    (toothNumber: number, comment: string) => {
      if (visitIndex === null) return;
      const current = getCurrentTeethData();
      const existing = current[toothNumber] ?? {
        toothNumber,
        status: 'healthy',
        treatmentIds: []
      };
      const next: TeethData = {
        ...current,
        [toothNumber]: {
          ...existing,
          comment: comment.trim().length > 0 ? comment : undefined
        }
      };
      setTeethData(next);
    },
    [getCurrentTeethData, setTeethData, visitIndex]
  );

  const setToothTreatments = useCallback(
    (toothNumber: number, treatmentIds: string[]) => {
      if (visitIndex === null) return;
      const current = getCurrentTeethData();
      const existing = current[toothNumber] ?? {
        toothNumber,
        status: 'healthy'
      };
      const next: TeethData = {
        ...current,
        [toothNumber]: {
          ...existing,
          treatmentIds
        }
      };
      setTeethData(next);
    },
    [getCurrentTeethData, setTeethData, visitIndex]
  );

  return {
    visitIndex,
    openForVisit,
    activeTeethData,
    selectedToothNumbers,
    focusedTooth,
    toggleTooth,
    focusTooth,
    removeTooth,
    setToothStatus,
    setToothTreatments,
    setToothComment
  };
}
