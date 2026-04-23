import type { HapticTapIntensity } from '@/@types/common/utils/haptics';

export type { HapticTapIntensity } from '@/@types/common/utils/haptics';
/**
 * Web Vibration API haptics — tuned for short pulses so feedback feels immediate.
 * Honors `prefers-reduced-motion` and app `data-reduce-motion` (see applyReduceMotion).
 */

const PULSE_LIGHT_MS = 6;
const PULSE_MEDIUM_MS = 11;
const PULSE_SELECTION_MS = 5;
const DRAG_PICK_MS = 10;
const COMMIT_PATTERN: readonly number[] = [7, 20, 8];

function vibrateSupported(): boolean {
  return (
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
  );
}

function reducedMotionActive(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return true;
  }

  if (typeof document !== 'undefined') {
    return document.documentElement.dataset.reduceMotion === 'true';
  }

  return false;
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

export function hapticTap(intensity: HapticTapIntensity = 'light'): void {
  if (!allowVibrate()) {
    return;
  }

  primeVibrator();
  const ms =
    intensity === 'light'
      ? PULSE_LIGHT_MS
      : intensity === 'medium'
        ? PULSE_MEDIUM_MS
        : PULSE_SELECTION_MS;
  navigator.vibrate(ms);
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
  if (event.defaultPrevented || event.button !== 0) {
    return;
  }

  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
    return;
  }

  hapticTap('light');
}

/** Calendar / list item drag started */
export function hapticDragPick(): void {
  if (!allowVibrate()) {
    return;
  }

  primeVibrator();
  navigator.vibrate(DRAG_PICK_MS);
}

/** Successful drop / resize commit */
export function hapticCommit(): void {
  if (!allowVibrate()) {
    return;
  }

  primeVibrator();
  navigator.vibrate([...COMMIT_PATTERN]);
}
