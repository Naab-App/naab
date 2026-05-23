import type { Dispatch, SetStateAction } from 'react';

export type VisitCardPickerKind = 'branch' | 'dentist';

export interface ActiveVisitCardPicker {
  visitId: string;
  kind: VisitCardPickerKind;
}

export interface VisitCardPickersCoordinatorValue {
  active: ActiveVisitCardPicker | null;
  setActive: Dispatch<SetStateAction<ActiveVisitCardPicker | null>>;
}
