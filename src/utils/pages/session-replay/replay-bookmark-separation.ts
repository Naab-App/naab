import { REPLAY_BOOKMARK_MIN_CENTER_DISTANCE_PX } from '@/constants/pages/session-replay';

export { REPLAY_BOOKMARK_MIN_CENTER_DISTANCE_PX } from '@/constants/pages/session-replay';

export function getReplayBookmarkSliderMax(totalDurationMs: number): number {
  return Math.max(Math.round(totalDurationMs), 1);
}

function bookmarkCenterX(
  offsetMs: number,
  sliderMax: number,
  trackWidthPx: number
): number {
  return (offsetMs / sliderMax) * trackWidthPx;
}

export function getNearestReplayBookmarkSeparationPx(params: {
  newOffsetMs: number;
  bookmarks: { offsetMs: number }[];
  trackWidthPx: number;
  totalDurationMs: number;
}): number {
  const { newOffsetMs, bookmarks, trackWidthPx, totalDurationMs } = params;
  const sliderMax = getReplayBookmarkSliderMax(totalDurationMs);

  if (bookmarks.length === 0 || trackWidthPx <= 0) {
    return Number.POSITIVE_INFINITY;
  }

  const xNew = bookmarkCenterX(newOffsetMs, sliderMax, trackWidthPx);
  let min = Number.POSITIVE_INFINITY;

  for (const b of bookmarks) {
    const x = bookmarkCenterX(b.offsetMs, sliderMax, trackWidthPx);
    const d = Math.abs(xNew - x);
    if (d < min) {
      min = d;
    }
  }

  return min;
}

export function isReplayBookmarkTooCloseToExisting(params: {
  newOffsetMs: number;
  bookmarks: { offsetMs: number }[];
  trackWidthPx: number;
  totalDurationMs: number;
}): boolean {
  return (
    getNearestReplayBookmarkSeparationPx(params) <
    REPLAY_BOOKMARK_MIN_CENTER_DISTANCE_PX
  );
}
