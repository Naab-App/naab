import { useReducer } from 'react';
import { useDndMonitor } from '@dnd-kit/core';

interface UseDropOverlayForceRenderOptions {
  hasDragStateChanged: () => boolean;
  onDragComplete?: () => void;
}

export function useDropOverlayForceRender(
  options: UseDropOverlayForceRenderOptions
) {
  const [, forceRender] = useReducer((state: number) => state + 1, 0);

  useDndMonitor({
    onDragMove() {
      if (options.hasDragStateChanged()) {
        forceRender();
      }
    },
    onDragStart() {
      forceRender();
    },
    onDragEnd() {
      options.onDragComplete?.();
      forceRender();
    },
    onDragCancel() {
      options.onDragComplete?.();
      forceRender();
    }
  });
}
