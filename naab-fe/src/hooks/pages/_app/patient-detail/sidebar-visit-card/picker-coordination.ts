import { useCallback, useState } from 'react';
import { useVisitCardPickersCoordinator } from '@/hooks/pages/_app/patient-detail/visit-card-pickers-coordinator';

type VisitCardPickerKind = 'dentist' | 'branch';

function isCoordinatedPickerOpen(
  coordinator: ReturnType<typeof useVisitCardPickersCoordinator>,
  visitId: string,
  kind: VisitCardPickerKind,
  fallbackOpen: boolean
) {
  if (!coordinator) {
    return fallbackOpen;
  }

  return (
    coordinator.active?.visitId === visitId && coordinator.active?.kind === kind
  );
}

function updateCoordinatedPickerOpenState(
  coordinator: NonNullable<ReturnType<typeof useVisitCardPickersCoordinator>>,
  visitId: string,
  kind: VisitCardPickerKind,
  open: boolean
) {
  coordinator.setActive((previous) => {
    if (open) {
      return { visitId, kind };
    }

    if (previous?.visitId === visitId && previous?.kind === kind) {
      return null;
    }

    return previous;
  });
}

export function useVisitCardPickers(visitId: string) {
  const visitCardPickersCoordinator = useVisitCardPickersCoordinator();
  const [localDentistPopoverOpen, setLocalDentistPopoverOpen] = useState(false);
  const [localBranchPopoverOpen, setLocalBranchPopoverOpen] = useState(false);

  const isDentistPopoverOpen = isCoordinatedPickerOpen(
    visitCardPickersCoordinator,
    visitId,
    'dentist',
    localDentistPopoverOpen
  );

  const isBranchPopoverOpen = isCoordinatedPickerOpen(
    visitCardPickersCoordinator,
    visitId,
    'branch',
    localBranchPopoverOpen
  );

  const setIsDentistPopoverOpen = useCallback(
    (open: boolean) => {
      if (visitCardPickersCoordinator) {
        updateCoordinatedPickerOpenState(
          visitCardPickersCoordinator,
          visitId,
          'dentist',
          open
        );

        return;
      }

      setLocalDentistPopoverOpen(open);
      if (open) {
        setLocalBranchPopoverOpen(false);
      }
    },
    [visitCardPickersCoordinator, visitId]
  );

  const setIsBranchPopoverOpen = useCallback(
    (open: boolean) => {
      if (visitCardPickersCoordinator) {
        updateCoordinatedPickerOpenState(
          visitCardPickersCoordinator,
          visitId,
          'branch',
          open
        );

        return;
      }

      setLocalBranchPopoverOpen(open);
      if (open) {
        setLocalDentistPopoverOpen(false);
      }
    },
    [visitCardPickersCoordinator, visitId]
  );

  return {
    isDentistPopoverOpen,
    setIsDentistPopoverOpen,
    isBranchPopoverOpen,
    setIsBranchPopoverOpen
  };
}
