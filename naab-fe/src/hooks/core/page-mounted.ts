import { useShallow } from 'zustand/react/shallow';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

type PageCapabilitiesState = ReturnType<
  typeof usePageCapabilitiesStore.getState
>;

export interface PageMountVisibility {
  isTablePage: boolean;
  isBigCalendarPage: boolean;
  isTeethDiagramPage: boolean;
}

const selectPageMountVisibility = (
  state: PageCapabilitiesState
): PageMountVisibility => ({
  isTablePage: state.dataTableMountCount > 0,
  isBigCalendarPage: state.bigCalendarMountCount > 0,
  isTeethDiagramPage: state.teethDiagramMountCount > 0
});

export function usePageMountVisibility(): PageMountVisibility {
  return usePageCapabilitiesStore(useShallow(selectPageMountVisibility));
}
