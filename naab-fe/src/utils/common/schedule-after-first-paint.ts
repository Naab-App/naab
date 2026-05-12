import type { IdleWindow } from '@/@types/common/utils/schedule-after-first-paint';

export function scheduleAfterFirstPaint(
  task: () => void,
  idleTimeoutMs: number = 2000,
  delayAfterPaintMs: number = 0
): () => void {
  if (typeof window === 'undefined') {
    task();

    return () => undefined;
  }

  const idleWindow = window as IdleWindow;
  let isCancelled = false;
  let firstFrameId: number | null = null;
  let secondFrameId: number | null = null;
  let idleId: number | null = null;
  let delayTimeoutId: number | null = null;
  let timeoutId: number | null = null;

  const runTask = () => {
    if (!isCancelled) {
      task();
    }
  };

  const queueIdleTask = () => {
    if (isCancelled) {
      return;
    }

    if (typeof idleWindow.requestIdleCallback === 'function') {
      idleId = idleWindow.requestIdleCallback(() => runTask(), {
        timeout: idleTimeoutMs
      });

      return;
    }

    timeoutId = window.setTimeout(runTask, 0);
  };

  const scheduleIdle = () => {
    if (delayAfterPaintMs > 0) {
      delayTimeoutId = window.setTimeout(queueIdleTask, delayAfterPaintMs);

      return;
    }

    queueIdleTask();
  };

  firstFrameId = window.requestAnimationFrame(() => {
    secondFrameId = window.requestAnimationFrame(() => {
      scheduleIdle();
    });
  });

  return () => {
    isCancelled = true;

    if (firstFrameId !== null) {
      window.cancelAnimationFrame(firstFrameId);
    }

    if (secondFrameId !== null) {
      window.cancelAnimationFrame(secondFrameId);
    }

    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
    }

    if (delayTimeoutId !== null) {
      window.clearTimeout(delayTimeoutId);
    }

    if (
      idleId !== null &&
      typeof idleWindow.cancelIdleCallback === 'function'
    ) {
      idleWindow.cancelIdleCallback(idleId);
    }
  };
}
