import type { HapticTapIntensity } from '@/@types/common/utils/haptics';
import { isReducedMotionActive } from '@/utils/common/reduced-motion';

export type { HapticTapIntensity } from '@/@types/common/utils/haptics';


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

function allowVibrate(): boolean {
  return vibrateSupported() && !isReducedMotionActive();
}


function primeVibrator(): void {
  if (!vibrateSupported()) {
    return;
  }

  try {
    navigator.vibrate(0);
  } catch {
    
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


export function hapticDragPick(): void {
  vibrate(DRAG_PICK_MS);
}


export function hapticCommit(): void {
  vibrate(COMMIT_PATTERN);
}
