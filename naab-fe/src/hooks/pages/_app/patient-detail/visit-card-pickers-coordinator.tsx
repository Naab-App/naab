import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState
} from 'react';

export type VisitCardPickerKind = 'branch' | 'dentist';

export interface ActiveVisitCardPicker {
  visitId: string;
  kind: VisitCardPickerKind;
}

export interface VisitCardPickersCoordinator {
  active: ActiveVisitCardPicker | null;
  setPickerOpen: (
    visitId: string,
    kind: VisitCardPickerKind,
    open: boolean
  ) => void;
}

const VisitCardPickersCoordinatorContext =
  createContext<VisitCardPickersCoordinator | null>(null);

export function isVisitCardPickerOpen(
  coordinator: VisitCardPickersCoordinator | null,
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

export function VisitCardPickersCoordinatorProvider(props: {
  children: ReactNode;
}) {
  const [active, setActive] = useState<ActiveVisitCardPicker | null>(null);

  const setPickerOpen = useCallback(
    (visitId: string, kind: VisitCardPickerKind, open: boolean) => {
      setActive((previous) => {
        if (open) {
          return { visitId, kind };
        }

        if (previous?.visitId === visitId && previous?.kind === kind) {
          return null;
        }

        return previous;
      });
    },
    []
  );

  const value = useMemo(
    () => ({
      active,
      setPickerOpen
    }),
    [active, setPickerOpen]
  );

  return (
    <VisitCardPickersCoordinatorContext.Provider value={value}>
      {props.children}
    </VisitCardPickersCoordinatorContext.Provider>
  );
}

export function useVisitCardPickersCoordinator() {
  return useContext(VisitCardPickersCoordinatorContext);
}
