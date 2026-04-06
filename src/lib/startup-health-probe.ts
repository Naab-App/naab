import { appEnv } from '@/config/env';
import { scheduleAfterFirstPaint } from '@/lib/schedule-after-first-paint';
import { useConnectionStore } from '@/stores/connection';

const HEALTH_PATH = '/api/v1/health';
const PROBE_TIMEOUT_MS = 12_000;

function healthCheckUrl(): string {
  const base = appEnv.VITE_API_BASE_URL.replace(/\/$/, '');

  return `${base}${HEALTH_PATH}`;
}

async function runStartupHealthProbe(): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  if (!navigator.onLine) {
    return;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    PROBE_TIMEOUT_MS
  );

  try {
    const response = await fetch(healthCheckUrl(), {
      method: 'GET',
      signal: controller.signal,
      credentials: 'omit'
    });

    if (response.ok) {
      const current = useConnectionStore.getState().issue;
      if (current === 'backend-down') {
        useConnectionStore.getState().setIssue(null);
      }

      return;
    }

    const current = useConnectionStore.getState().issue;
    if (current !== 'offline' && current !== 'rate-limited') {
      useConnectionStore.getState().setIssue('backend-down');
    }
  } catch {
    const current = useConnectionStore.getState().issue;
    if (current !== 'offline' && current !== 'rate-limited') {
      useConnectionStore.getState().setIssue('backend-down');
    }
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function startStartupHealthProbe(): void {
  if (typeof window === 'undefined') {
    return;
  }

  scheduleAfterFirstPaint(() => {
    void runStartupHealthProbe();
  });
}
