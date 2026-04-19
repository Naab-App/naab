import type { eventWithTime } from '@rrweb/types';
import { getRouteApi } from '@tanstack/react-router';
import { EventType } from 'rrweb';
import 'rrweb/dist/rrweb.min.css';

const routeApi = getRouteApi('/session-replay/$sessionReplayId');

const DEFAULT_REPLAY_VIEWPORT = { width: 1280, height: 720 };

const BUG_REPORT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function extractReplayEvents(payload: unknown): eventWithTime[] | null {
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

function prepareReplayerEvents(
  events: eventWithTime[]
): eventWithTime[] | null {
  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);
  const hasFullSnapshot = sorted.some((e) => e.type === EventType.FullSnapshot);

  if (!sorted.length || !hasFullSnapshot) {
    return null;
  }

  const hasMeta = sorted.some((e) => e.type === EventType.Meta);
  const firstTs = sorted[0]?.timestamp ?? 0;

  const patched = sorted.map((e) => {
    if (e.type !== EventType.Meta) {
      return e;
    }
    const data = e.data as { href?: string; width?: number; height?: number };
    const width =
      typeof data.width === 'number' && data.width > 0
        ? data.width
        : DEFAULT_REPLAY_VIEWPORT.width;
    const height =
      typeof data.height === 'number' && data.height > 0
        ? data.height
        : DEFAULT_REPLAY_VIEWPORT.height;

    return {
      ...e,
      data: {
        href: typeof data.href === 'string' ? data.href : '',
        width,
        height
      }
    } as eventWithTime;
  });

  if (hasMeta) {
    return patched;
  }

  const syntheticMeta = {
    type: EventType.Meta,
    data: {
      href: '',
      width: DEFAULT_REPLAY_VIEWPORT.width,
      height: DEFAULT_REPLAY_VIEWPORT.height
    },
    timestamp: firstTs > 0 ? firstTs - 1 : 0
  } as eventWithTime;

  return [syntheticMeta, ...patched];
}

function getReplayViewport(events: eventWithTime[]): {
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

  return DEFAULT_REPLAY_VIEWPORT;
}
