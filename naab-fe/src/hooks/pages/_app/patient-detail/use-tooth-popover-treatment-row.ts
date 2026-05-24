import { useCallback, useState } from 'react';
import { isSlabOverItem } from '@/components/ui/floating-list-slab';
import type { AddedTreatmentItem } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';
import {
  useToothPopoverHighlight,
  useToothPopoverItemHighlight
} from '@/hooks/pages/_app/patient-detail/tooth-popover-content';

export interface UseToothPopoverTreatmentRowOptions {
  treatment: AddedTreatmentItem;
  onRemove: (treatment: AddedTreatmentItem) => void;
  isLocked: boolean;
}

export function useToothPopoverTreatmentRow(
  options: UseToothPopoverTreatmentRowOptions
) {
  const [isHovered, setIsHovered] = useState(false);
  const toothPopoverHighlight = useToothPopoverHighlight();
  const toothPopoverItemHighlight = useToothPopoverItemHighlight(
    options.treatment.toothTreatmentId
  );
  const isUnderSlab =
    !options.isLocked &&
    isSlabOverItem(
      toothPopoverHighlight?.slab,
      options.treatment.toothTreatmentId
    );
  const showErrorStyle =
    !options.isLocked && (isHovered || isUnderSlab);

  const handleMouseEnter = useCallback(() => {
    if (options.isLocked) return;

    setIsHovered(true);
    toothPopoverItemHighlight.onMouseEnter();
  }, [options.isLocked, toothPopoverItemHighlight]);

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  const handleRemove = useCallback(() => {
    options.onRemove(options.treatment);
  }, [options.onRemove, options.treatment]);

  return {
    itemRef: toothPopoverItemHighlight.itemRef,
    showErrorStyle,
    handleMouseEnter,
    handleMouseLeave,
    handleRemove
  };
}
