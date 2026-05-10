export const BUG_REPORT_ID_PATTERN =
  /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|[a-z0-9]{8,128})$/i;

export const DEFAULT_SESSION_REPLAY_VIEWPORT = {
  height: 720,
  width: 1280
};

export const SESSION_REPLAY_SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;
export const REPLAY_BOOKMARK_MIN_CENTER_DISTANCE_PX = 40;
