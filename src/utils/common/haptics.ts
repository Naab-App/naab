import type { HapticTapIntensity } from '@/@types/common/utils/haptics';

export type { HapticTapIntensity } from '@/@types/common/utils/haptics';
/**
 * Web Vibration API haptics — tuned for short pulses so feedback feels immediate.
 * Honors `prefers-reduced-motion` and app `data-reduce-motion` (see applyReduceMotion).
 */

const TAP_PULSE_MS: Record<HapticTapIntensity, number> = {
  light: 6,
  medium: 11,
  selection: 5
};
const DRAG_PICK_MS = 10;
const COMMIT_PATTERN = [7, 20, 8];

function vibrateSupported(): boolean {
  return (
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
  );
}

function reducedMotionActive(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }

  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    (typeof document !== 'undefined' &&
      document.documentElement.dataset.reduceMotion === 'true')
  );
}

function allowVibrate(): boolean {
  return vibrateSupported() && !reducedMotionActive();
}

/** Clears queued patterns on Android so the next pulse starts immediately. */
function primeVibrator(): void {
  if (!vibrateSupported()) {
    return;
  }

  try {
    navigator.vibrate(0);
  } catch {
    // ignore
  }
}

function vibrate(pattern: number | number[]): void {
  if (!allowVibrate()) {
    return;
  }

  primeVibrator();
  navigator.vibrate(pattern);
}

export function hapticTap(intensity: HapticTapIntensity = 'light'): void {
  vibrate(TAP_PULSE_MS[intensity]);
}

/**
 * Fire on pointerdown for buttons and similar controls.
 * Mouse typically has no vibration hardware; touch and pen benefit most.
 */
export function hapticFromPointerEvent(
  event: Readonly<
    Pick<PointerEvent, 'pointerType' | 'button' | 'defaultPrevented'>
  >
): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    (event.pointerType !== 'touch' && event.pointerType !== 'pen')
  ) {
    return;
  }

  hapticTap('light');
}

/** Calendar / list item drag started */
export function hapticDragPick(): void {
  vibrate(DRAG_PICK_MS);
}

/** Successful drop / resize commit */
export function hapticCommit(): void {
  vibrate(COMMIT_PATTERN);
}
