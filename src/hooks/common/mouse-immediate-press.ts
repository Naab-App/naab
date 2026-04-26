import type { MouseEvent, PointerEvent } from 'react';
import { useCallback, useRef } from 'react';
import { useTouchScreen } from '@/hooks/common/touch-screen';

function noopPointerHandler<E extends Element>(_event: PointerEvent<E>): void {}

export type MouseImmediatePressEvent<T extends Element = Element> =
  | PointerEvent<T>
  | MouseEvent<T>;


export function useMouseImmediatePress() {
  const touchScreen = useTouchScreen();
  const skipNextClickRef = useRef(false);
  const pointerUpCleanupTimeoutRef = useRef<number | null>(null);

  const clearPointerUpCleanup = useCallback(() => {
    if (pointerUpCleanupTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(pointerUpCleanupTimeoutRef.current);
    pointerUpCleanupTimeoutRef.current = null;
  }, []);

  const bindPress = useCallback(
    (
      onPress: (event: MouseImmediatePressEvent<Element>) => void,
      canHandleMouseImmediatePress?: (event: PointerEvent<Element>) => boolean
    ) => {
      if (touchScreen.isPrimaryTouch) {
        return {
          onPointerDown: noopPointerHandler,
          onPointerUp: noopPointerHandler,
          onPointerCancel: noopPointerHandler,
          onClick: (event: MouseEvent<Element>) => {
            onPress(event);
          }
        };
      }

      const onPointerDown = (event: PointerEvent<Element>) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) {
          return;
        }

        if (
          canHandleMouseImmediatePress &&
          !canHandleMouseImmediatePress(event)
        ) {
          return;
        }

        clearPointerUpCleanup();
        skipNextClickRef.current = true;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          
          
        }
        onPress(event);
      };

      const onPointerUp = (event: PointerEvent<Element>) => {
        if (event.pointerType !== 'mouse' || !skipNextClickRef.current) {
          return;
        }

        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }

        clearPointerUpCleanup();
        pointerUpCleanupTimeoutRef.current = window.setTimeout(() => {
          pointerUpCleanupTimeoutRef.current = null;
          skipNextClickRef.current = false;
        }, 0);
      };

      const onPointerCancel = (event: PointerEvent<Element>) => {
        if (
          event.pointerType === 'mouse' &&
          event.currentTarget.hasPointerCapture?.(event.pointerId)
        ) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }

        clearPointerUpCleanup();
        skipNextClickRef.current = false;
      };

      const onClick = (event: MouseEvent<Element>) => {
        if (skipNextClickRef.current) {
          skipNextClickRef.current = false;
          clearPointerUpCleanup();
          
          
          event.preventDefault();
          event.stopPropagation();

          return;
        }

        onPress(event);
      };

      return {
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onClick
      };
    },
    [clearPointerUpCleanup, touchScreen.isPrimaryTouch]
  );

  return { bindPress };
}
