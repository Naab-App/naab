import { DragOverlay } from '@dnd-kit/core';
import { snapCenterToCursor } from '@dnd-kit/modifiers';
import { TreatmentDragOverlay } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';
import {
  type TreatmentDragStore,
  useTreatmentDragStoreSnapshot
} from '@/hooks/pages/_app/patient-detail/tab-teeth-diagram-drag-store';

interface TreatmentDragOverlayLayerProps {
  treatmentDragStore: TreatmentDragStore;
}

export function TreatmentDragOverlayLayer(props: TreatmentDragOverlayLayerProps) {
  const activeTreatment = useTreatmentDragStoreSnapshot(
    props.treatmentDragStore
  );

  return (
    <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
      {activeTreatment ? (
        <TreatmentDragOverlay treatment={activeTreatment} />
      ) : null}
    </DragOverlay>
  );
}
