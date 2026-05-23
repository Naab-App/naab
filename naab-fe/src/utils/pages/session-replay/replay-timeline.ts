export function getSessionReplayTimelineEndSlackMs(endMs: number): number {
  return Math.max(25, Math.min(100, endMs * 0.08));
}

export function shouldAcceptSessionReplayFinish(
  actualMs: number,
  endMs: number
): boolean {
  if (endMs <= 0) {
    return true;
  }

  return actualMs + getSessionReplayTimelineEndSlackMs(endMs) >= endMs;
}

export function isSessionReplayAtTimelineEnd(params: {
  currentTimeMs: number;
  endTimeMs: number;
  playbackEnded: boolean;
}): boolean {
  const endTime = Math.max(0, Math.round(params.endTimeMs));
  if (endTime <= 0) {
    return false;
  }

  const endSlackMs = getSessionReplayTimelineEndSlackMs(endTime);
  const currentTime = Math.round(params.currentTimeMs);

  return (
    params.playbackEnded || currentTime + endSlackMs >= endTime
  );
}
