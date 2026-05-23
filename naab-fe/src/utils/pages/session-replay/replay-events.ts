import type { eventWithTime } from '@rrweb/types';
import { EventType } from 'rrweb';
import { DEFAULT_SESSION_REPLAY_VIEWPORT } from '@/constants/pages/session-replay';

export function extractReplayEvents(payload: unknown): eventWithTime[] | null {
  if (Array.isArray(payload)) {
    return payload as eventWithTime[];
  }
  if (
    payload &&
    typeof payload === 'object' &&
    'events' in payload &&
    Array.isArray((payload as { events: unknown }).events)
  ) {
    return (payload as { events: eventWithTime[] }).events;
  }

  return null;
}

function patchMetaEvent(event: eventWithTime): eventWithTime {
  const data = event.data as { href?: string; width?: number; height?: number };
  const width =
    typeof data.width === 'number' && data.width > 0
      ? data.width
      : DEFAULT_SESSION_REPLAY_VIEWPORT.width;
  const height =
    typeof data.height === 'number' && data.height > 0
      ? data.height
      : DEFAULT_SESSION_REPLAY_VIEWPORT.height;

  return {
    ...event,
    data: {
      href: typeof data.href === 'string' ? data.href : '',
      width,
      height
    }
  } as eventWithTime;
}

export function prepareReplayerEvents(
  events: eventWithTime[]
): eventWithTime[] | null {
  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);
  const hasFullSnapshot = sorted.some((e) => e.type === EventType.FullSnapshot);

  if (!sorted.length || !hasFullSnapshot) {
    return null;
  }

  const hasMeta = sorted.some((e) => e.type === EventType.Meta);
  const firstTs = sorted[0]?.timestamp ?? 0;
  const patched = sorted.map((event) =>
    event.type === EventType.Meta ? patchMetaEvent(event) : event
  );

  if (hasMeta) {
    return patched;
  }

  const syntheticMeta = {
    type: EventType.Meta,
    data: {
      href: '',
      width: DEFAULT_SESSION_REPLAY_VIEWPORT.width,
      height: DEFAULT_SESSION_REPLAY_VIEWPORT.height
    },
    timestamp: firstTs > 0 ? firstTs - 1 : 0
  } as eventWithTime;

  return [syntheticMeta, ...patched];
}

export function getReplayViewport(events: eventWithTime[]): {
  width: number;
  height: number;
} {
  const metaEvent = events.find((event) => event.type === EventType.Meta);

  if (metaEvent?.type === EventType.Meta) {
    const data = metaEvent.data as { width?: number; height?: number };

    if (
      typeof data.width === 'number' &&
      data.width > 0 &&
      typeof data.height === 'number' &&
      data.height > 0
    ) {
      return {
        width: data.width,
        height: data.height
      };
    }
  }

  return DEFAULT_SESSION_REPLAY_VIEWPORT;
}

export function getReplayTotalDurationMs(events: eventWithTime[]): number {
  if (!events.length) {
    return 0;
  }

  const firstTs = events[0]?.timestamp ?? 0;
  const lastTs = events[events.length - 1]?.timestamp ?? 0;

  return Math.max(0, lastTs - firstTs);
}
