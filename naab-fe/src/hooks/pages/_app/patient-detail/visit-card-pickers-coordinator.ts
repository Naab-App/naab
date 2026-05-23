import { createContext, useContext } from 'react';
import type { VisitCardPickersCoordinatorValue } from '@/@types/pages/_app/patient-detail/visit-card-pickers-coordinator';

export const VisitCardPickersCoordinatorContext =
  createContext<VisitCardPickersCoordinatorValue | null>(null);

export function useVisitCardPickersCoordinator() {
  return useContext(VisitCardPickersCoordinatorContext);
}
