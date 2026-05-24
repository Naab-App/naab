import { useEffect } from 'react';
import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

export function useDataTablePageCapabilities(
  currentPage: number,
  pageCount: number,
  goToPage: (page: number) => void
) {
  const registerDataTablePage = usePageCapabilitiesStore(
    (state) => state.registerDataTablePage
  );
  const unregisterDataTablePage = usePageCapabilitiesStore(
    (state) => state.unregisterDataTablePage
  );
  const setDataTablePageJumpTarget = usePageCapabilitiesStore(
    (state) => state.setDataTablePageJumpTarget
  );
  const clearDataTablePageJumpTarget = usePageCapabilitiesStore(
    (state) => state.clearDataTablePageJumpTarget
  );

  useEffect(() => {
    registerDataTablePage();

    return unregisterDataTablePage;
  }, [registerDataTablePage, unregisterDataTablePage]);
  useEffect(() => {
    setDataTablePageJumpTarget({ currentPage, pageCount, goToPage });

    return clearDataTablePageJumpTarget;
  }, [
    clearDataTablePageJumpTarget,
    currentPage,
    goToPage,
    pageCount,
    setDataTablePageJumpTarget
  ]);
}
