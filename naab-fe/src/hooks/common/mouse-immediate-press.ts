import { type MouseEvent, type PointerEvent, useCallback, useRef } from 'react';
import { useTouchScreen } from '@/hooks/common/touch-screen';

const touchPointerHandlers = {
  onPointerDown: () => {},
  onPointerUp: () => {},
  onPointerCancel: () => {}
} as const;

export type MouseImmediatePressEvent<T extends Element = Element> =
  | PointerEvent<T>
  | MouseEvent<T>;

const isMousePress = (event: PointerEvent<Element>) =>
  event.pointerType === 'mouse' && event.button === 0;

export function useMouseImmediatePress() {
  const touchScreen = useTouchScreen();
  const suppressNextClickRef = useRef(false);
  const suppressResetTimeoutRef = useRef<number | null>(null);

  const clearSuppressReset = useCallback(() => {
    const id = suppressResetTimeoutRef.current;
    if (id === null) return;
    window.clearTimeout(id);
    suppressResetTimeoutRef.current = null;
  }, []);

  const bindPress = useCallback(
    (
      onPress: (event: MouseImmediatePressEvent<Element>) => void,
      canHandleMouseImmediatePress?: (event: PointerEvent<Element>) => boolean
    ) => {
      if (touchScreen.isPrimaryTouch) {
        return { ...touchPointerHandlers, onClick: onPress };
      }

      return {
        onPointerDown: (event: PointerEvent<Element>) => {
          if (
            !isMousePress(event) ||
            (canHandleMouseImmediatePress &&
              !canHandleMouseImmediatePress(event))
          ) {
            return;
          }
          clearSuppressReset();
          suppressNextClickRef.current = true;
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            /* pointer capture unsupported */
          }
          onPress(event);
        },
        onPointerUp: (event: PointerEvent<Element>) => {
          if (!isMousePress(event) || !suppressNextClickRef.current) return;
          if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          clearSuppressReset();
          suppressResetTimeoutRef.current = window.setTimeout(() => {
            suppressResetTimeoutRef.current = null;
            suppressNextClickRef.current = false;
          }, 0);
        },
        onPointerCancel: (event: PointerEvent<Element>) => {
          if (
            event.pointerType === 'mouse' &&
            event.currentTarget.hasPointerCapture?.(event.pointerId)
          ) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          clearSuppressReset();
          suppressNextClickRef.current = false;
        },
        onClick: (event: MouseEvent<Element>) => {
          if (!suppressNextClickRef.current) {
            onPress(event);
            return;
          }
          suppressNextClickRef.current = false;
          clearSuppressReset();
          event.preventDefault();
          event.stopPropagation();
        }
      };
    },
    [clearSuppressReset, touchScreen.isPrimaryTouch]
  );

  return { bindPress };
}
