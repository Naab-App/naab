import {
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  createContext,
  useContext,
  useMemo,
  useState
} from 'react';

export type VisitCardPickerKind = 'branch' | 'dentist';

export interface ActiveVisitCardPicker {
  visitId: string;
  kind: VisitCardPickerKind;
}

interface VisitCardPickersCoordinatorValue {
  active: ActiveVisitCardPicker | null;
  setActive: Dispatch<SetStateAction<ActiveVisitCardPicker | null>>;
}

const VisitCardPickersCoordinatorContext =
  createContext<VisitCardPickersCoordinatorValue | null>(null);

export function VisitCardPickersCoordinatorProvider(props: {
  children: ReactNode;
}) {
  const [active, setActive] = useState<ActiveVisitCardPicker | null>(null);
  const value = useMemo(
    () => ({
      active,
      setActive
    }),
    [active]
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
