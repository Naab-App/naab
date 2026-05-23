import { type ReactNode, useMemo, useState } from 'react';
import type { ActiveVisitCardPicker } from '@/@types/pages/_app/patient-detail/visit-card-pickers-coordinator';
import { VisitCardPickersCoordinatorContext } from '@/hooks/pages/_app/patient-detail/visit-card-pickers-coordinator';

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
