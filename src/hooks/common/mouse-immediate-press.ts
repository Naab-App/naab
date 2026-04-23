import type { MouseEvent, PointerEvent } from 'react';
import { useCallback, useRef } from 'react';
import { useTouchScreen } from '@/hooks/common/touch-screen';

function noopPointerHandler<E extends Element>(_event: PointerEvent<E>): void {}

export type MouseImmediatePressEvent<T extends Element = Element> =
  | PointerEvent<T>
  | MouseEvent<T>;

/**
 * **Mouse:** runs `onPress` on primary-button `pointerdown` when
 * `pointerType === 'mouse'` (not touch/pen). The synthetic `click` is then
 * ignored so the action does not run twice.
 *
 * **Touch, pen, keyboard:** `onPress` runs on `click` (Enter/Space on a native
 * `<button>` still produces `click`).
 *
 * Attach **all** returned pointer handlers plus `onClick` to the same element.
 * If the element already has `onPointerDown` / `onPointerUp` / `onPointerCancel`,
 * compose them in one callback (order matters only for side effects).
 *
 * `onPress` receives the activating event (`PointerEvent` on mouse-down path,
 * `MouseEvent` on the click path).
 *
 * When attaching handlers to a **container** that has interactive descendants
 * (buttons, links, menus), pass `canHandleMouseImmediatePress`. If it returns
 * `false` for a `pointerdown`, pointer capture and the mouse-down `onPress`
 * are skipped so nested controls keep native behavior; `click` may still run
 * `onPress` when appropriate.
 */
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
          // Capture can fail for some ancestor/event-target combos (e.g. bubbled
          // pointerdown from a nested input). onPress still runs; click is suppressed.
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
          // DismissableLayer / other document listeners may still see this click
          // from the same gesture as pointerdown-activated onPress; stop it.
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
