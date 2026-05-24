import { create } from 'zustand';
import { setFieldIfChanged } from '@/stores/zustand-utils';

export interface PendingVisitCreateSelection {
  startDate: string;
  endDate: string;
  dentistId?: string | null;
}

interface PendingVisitCreateState {
  selection: PendingVisitCreateSelection | null;
  setSelection: (selection: PendingVisitCreateSelection | null) => void;
}

export const usePendingVisitCreateStore = create<PendingVisitCreateState>()(
  (set) => ({
    selection: null,
    setSelection: (selection) =>
      setFieldIfChanged(set, 'selection', selection)
  })
);
