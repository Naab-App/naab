import { create } from 'zustand';
import {
  decrementMountCount,
  incrementMountCount,
  setFieldIfChanged
} from '@/stores/zustand-utils';

interface DataTablePageJumpTarget {
  currentPage: number;
  pageCount: number;
  goToPage: (page: number) => void;
}

interface PageCapabilitiesState {
  bigCalendarMountCount: number;
  dataTableMountCount: number;
  teethDiagramMountCount: number;
  dataTableFocusSearch: (() => void) | null;
  dataTableTogglePageSizeSelector: (() => void) | null;
  dataTablePageJumpTarget: DataTablePageJumpTarget | null;
  isDataTablePageJumpDialogOpen: boolean;
  registerBigCalendarPage: () => void;
  unregisterBigCalendarPage: () => void;
  registerDataTablePage: () => void;
  unregisterDataTablePage: () => void;
  registerTeethDiagramPage: () => void;
  unregisterTeethDiagramPage: () => void;
  setDataTableFocusSearch: (fn: () => void) => void;
  clearDataTableFocusSearch: () => void;
  setDataTableTogglePageSizeSelector: (fn: () => void) => void;
  clearDataTableTogglePageSizeSelector: () => void;
  setDataTablePageJumpTarget: (target: DataTablePageJumpTarget) => void;
  clearDataTablePageJumpTarget: () => void;
  openDataTablePageJumpDialog: () => void;
  closeDataTablePageJumpDialog: () => void;
}

export const usePageCapabilitiesStore = create<PageCapabilitiesState>()(
  (set) => ({
    bigCalendarMountCount: 0,
    dataTableMountCount: 0,
    teethDiagramMountCount: 0,
    dataTableFocusSearch: null,
    dataTableTogglePageSizeSelector: null,
    dataTablePageJumpTarget: null,
    isDataTablePageJumpDialogOpen: false,
    registerBigCalendarPage: incrementMountCount(set, 'bigCalendarMountCount'),
    unregisterBigCalendarPage: decrementMountCount(
      set,
      'bigCalendarMountCount'
    ),
    registerDataTablePage: incrementMountCount(set, 'dataTableMountCount'),
    unregisterDataTablePage: decrementMountCount(set, 'dataTableMountCount'),
    registerTeethDiagramPage: incrementMountCount(
      set,
      'teethDiagramMountCount'
    ),
    unregisterTeethDiagramPage: decrementMountCount(
      set,
      'teethDiagramMountCount'
    ),
    setDataTableFocusSearch: (fn) =>
      setFieldIfChanged(set, 'dataTableFocusSearch', fn),
    clearDataTableFocusSearch: () =>
      setFieldIfChanged(set, 'dataTableFocusSearch', null),
    setDataTableTogglePageSizeSelector: (fn) =>
      setFieldIfChanged(set, 'dataTableTogglePageSizeSelector', fn),
    clearDataTableTogglePageSizeSelector: () =>
      setFieldIfChanged(set, 'dataTableTogglePageSizeSelector', null),
    setDataTablePageJumpTarget: (target) =>
      setFieldIfChanged(set, 'dataTablePageJumpTarget', target),
    clearDataTablePageJumpTarget: () =>
      set((state) =>
        state.dataTablePageJumpTarget === null
          ? state
          : {
              dataTablePageJumpTarget: null,
              isDataTablePageJumpDialogOpen: false
            }
      ),
    openDataTablePageJumpDialog: () =>
      set((state) =>
        state.dataTablePageJumpTarget && !state.isDataTablePageJumpDialogOpen
          ? { isDataTablePageJumpDialogOpen: true }
          : state
      ),
    closeDataTablePageJumpDialog: () =>
      setFieldIfChanged(set, 'isDataTablePageJumpDialogOpen', false)
  })
);
