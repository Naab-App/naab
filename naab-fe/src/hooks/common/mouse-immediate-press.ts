import { type MouseEvent, type PointerEvent, useCallback, useRef } from 'react';
import { useTouchScreen } from '@/hooks/common/touch-screen';

const POINTER_STUB_HANDLERS = {
  onPointerDown: () => {},
  onPointerUp: () => {},
  onPointerCancel: () => {}
} as const;

export type MouseImmediatePressEvent<T extends Element = Element> =
  | PointerEvent<T>
  | MouseEvent<T>;

const isMousePrimaryPointer = (event: PointerEvent) =>
  event.pointerType === 'mouse' && event.button === 0;

function releasePointerCaptureIfHeld(event: PointerEvent<Element>) {
  const target = event.currentTarget;
  if (target.hasPointerCapture?.(event.pointerId)) {
    target.releasePointerCapture(event.pointerId);
  }
}

export function useMouseImmediatePress() {
  const touchScreen = useTouchScreen();
  const skipNextClickRef = useRef(false);
  const skipResetTimeoutRef = useRef<number | null>(null);

  const cancelSkipReset = useCallback(() => {
    const timeoutId = skipResetTimeoutRef.current;
    if (timeoutId === null) return;
    window.clearTimeout(timeoutId);
    skipResetTimeoutRef.current = null;
  }, []);

  const bindPress = useCallback(
    (
      onPress: (event: MouseImmediatePressEvent<Element>) => void,
      canHandleMouseImmediatePress?: (event: PointerEvent<Element>) => boolean
    ) => {
      if (touchScreen.isPrimaryTouch) {
        return { ...POINTER_STUB_HANDLERS, onClick: onPress };
      }

      return {
        onPointerDown: (event: PointerEvent<Element>) => {
          if (
            !isMousePrimaryPointer(event) ||
            (canHandleMouseImmediatePress &&
              !canHandleMouseImmediatePress(event))
          ) {
            return;
          }
          cancelSkipReset();
          skipNextClickRef.current = true;
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            /* pointer capture unsupported */
          }
          onPress(event);
        },
        onPointerUp: (event: PointerEvent<Element>) => {
          if (!isMousePrimaryPointer(event) || !skipNextClickRef.current) {
            return;
          }
          releasePointerCaptureIfHeld(event);
          cancelSkipReset();
          skipResetTimeoutRef.current = window.setTimeout(() => {
            skipResetTimeoutRef.current = null;
            skipNextClickRef.current = false;
          }, 0);
        },
        onPointerCancel: (event: PointerEvent<Element>) => {
          if (isMousePrimaryPointer(event)) {
            releasePointerCaptureIfHeld(event);
          }
          cancelSkipReset();
          skipNextClickRef.current = false;
        },
        onClick: (event: MouseEvent<Element>) => {
          if (!skipNextClickRef.current) {
            onPress(event);
            return;
          }
          skipNextClickRef.current = false;
          cancelSkipReset();
          event.preventDefault();
          event.stopPropagation();
        }
      };
    },
    [cancelSkipReset, touchScreen.isPrimaryTouch]
  );

  return { bindPress };
}
