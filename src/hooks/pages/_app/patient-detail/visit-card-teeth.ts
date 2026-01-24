import { useState } from 'react';
import type { ToothData, TeethData } from '@/components/common/teeth-schema/types';

export function useVisitCardTeeth(initialTeethData?: TeethData) {
  const [teethData, setTeethData] = useState<TeethData>(
    initialTeethData || {}
  );
  const [isTeethPopoverOpen, setIsTeethPopoverOpen] = useState(false);
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);

  const handleToothUpdate = (toothNumber: number, data: ToothData) => {
    setTeethData((prev) => ({
      ...prev,
      [toothNumber]: data
    }));
  };

  const getToothStatus = (toothNumber: number) => {
    return teethData[toothNumber]?.status || 'healthy';
  };

  const getToothComment = (toothNumber: number) => {
    return teethData[toothNumber]?.comment;
  };

  const getUpdatedTeethCount = () => {
    return Object.values(teethData).filter(
      (tooth) =>
        tooth.status !== 'healthy' ||
        (tooth.comment && tooth.comment.trim().length > 0)
    ).length;
  };

  const resetTeethData = (data?: TeethData) => {
    setTeethData(data || {});
  };

  return {
    teethData,
    setTeethData,
    isTeethPopoverOpen,
    setIsTeethPopoverOpen,
    selectedTooth,
    setSelectedTooth,
    handleToothUpdate,
    getToothStatus,
    getToothComment,
    getUpdatedTeethCount,
    resetTeethData
  };
}
