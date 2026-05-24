import { REPLAY_BOOKMARK_MIN_CENTER_DISTANCE_PX } from '@/constants/pages/session-replay';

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

export function isReplayBookmarkTooCloseToExisting(params: {
  newOffsetMs: number;
  bookmarks: { offsetMs: number }[];
  trackWidthPx: number;
  totalDurationMs: number;
}): boolean {
  const { newOffsetMs, bookmarks, trackWidthPx, totalDurationMs } = params;

  if (bookmarks.length === 0 || trackWidthPx <= 0) {
    return false;
  }

  const sliderMax = getReplayBookmarkSliderMax(totalDurationMs);
  const xNew = bookmarkCenterX(newOffsetMs, sliderMax, trackWidthPx);

  return bookmarks.some(
    (bookmark) =>
      Math.abs(
        xNew - bookmarkCenterX(bookmark.offsetMs, sliderMax, trackWidthPx)
      ) < REPLAY_BOOKMARK_MIN_CENTER_DISTANCE_PX
  );
}
