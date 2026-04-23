import { create } from 'zustand';

interface PageCapabilitiesState {
  bigCalendarMountCount: number;
  dataTableMountCount: number;
  teethDiagramMountCount: number;
  dataTableFocusSearch: (() => void) | null;
  dataTableTogglePageSizeSelector: (() => void) | null;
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
}

export const usePageCapabilitiesStore = create<PageCapabilitiesState>()(
  (set) => ({
    bigCalendarMountCount: 0,
    dataTableMountCount: 0,
    teethDiagramMountCount: 0,
    dataTableFocusSearch: null,
    dataTableTogglePageSizeSelector: null,
    registerBigCalendarPage: () =>
      set((state) => ({
        bigCalendarMountCount: state.bigCalendarMountCount + 1
      })),
    unregisterBigCalendarPage: () =>
      set((state) =>
        state.bigCalendarMountCount === 0
          ? state
          : {
              bigCalendarMountCount: state.bigCalendarMountCount - 1
            }
      ),
    registerDataTablePage: () =>
      set((state) => ({
        dataTableMountCount: state.dataTableMountCount + 1
      })),
    unregisterDataTablePage: () =>
      set((state) =>
        state.dataTableMountCount === 0
          ? state
          : {
              dataTableMountCount: state.dataTableMountCount - 1
            }
      ),
    registerTeethDiagramPage: () =>
      set((state) => ({
        teethDiagramMountCount: state.teethDiagramMountCount + 1
      })),
    unregisterTeethDiagramPage: () =>
      set((state) =>
        state.teethDiagramMountCount === 0
          ? state
          : {
              teethDiagramMountCount: state.teethDiagramMountCount - 1
            }
      ),
    setDataTableFocusSearch: (fn) =>
      set((state) =>
        state.dataTableFocusSearch === fn ? state : { dataTableFocusSearch: fn }
      ),
    clearDataTableFocusSearch: () =>
      set((state) =>
        state.dataTableFocusSearch === null
          ? state
          : { dataTableFocusSearch: null }
      ),
    setDataTableTogglePageSizeSelector: (fn) =>
      set((state) =>
        state.dataTableTogglePageSizeSelector === fn
          ? state
          : { dataTableTogglePageSizeSelector: fn }
      ),
    clearDataTableTogglePageSizeSelector: () =>
      set((state) =>
        state.dataTableTogglePageSizeSelector === null
          ? state
          : { dataTableTogglePageSizeSelector: null }
      )
  })
);
