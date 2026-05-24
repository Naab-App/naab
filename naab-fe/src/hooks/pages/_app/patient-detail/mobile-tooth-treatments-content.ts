import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { useToothPopoverContent } from '@/hooks/pages/_app/patient-detail/tooth-popover-content';

interface MobileToothTreatmentsContentPropsHook {
  toothNumber: number;
  diagram: TeethDiagramHook;
}

export function useMobileToothTreatmentsContent(
  props: MobileToothTreatmentsContentPropsHook
) {
  const { t } = useTranslation();
  const toothPopoverContent = useToothPopoverContent({
    toothNumber: props.toothNumber,
    diagram: props.diagram
  });

  const showCatalogEmpty = useMemo(() => {
    return (
      !toothPopoverContent.hasAddedTreatments &&
      props.diagram.filteredCatalog.length === 0
    );
  }, [
    props.diagram.filteredCatalog.length,
    toothPopoverContent.hasAddedTreatments
  ]);

  const emptyTitle = props.diagram.isTreatmentsCatalogEmpty
    ? t('teethDiagram.noTreatmentsFound')
    : t('teethDiagram.noTreatmentsCriteriaTitle');

  const emptyDescription = props.diagram.isTreatmentsCatalogEmpty
    ? t('teethDiagram.noTreatmentsInCatalogDescription')
    : t('teethDiagram.noTreatmentsCriteriaDescription');

  return {
    diagram: props.diagram,
    toothPopoverContent,
    showCatalogEmpty,
    emptyTitle,
    emptyDescription
  };
}
