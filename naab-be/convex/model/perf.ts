type PerfMetadata = Record<string, unknown>;

function perfThresholdMs() {
  const raw = process.env.NAAB_PERF_LOG_THRESHOLD_MS?.trim();
  const parsed = raw ? Number(raw) : 250;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 250;
}

function definedMetadata(metadata?: PerfMetadata) {
  if (!metadata) {
    return undefined;
  }

  const entries = Object.entries(metadata).filter(([, value]) => value !== undefined);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export function createPerfTracker(operation: string, metadata?: PerfMetadata) {
  const startedAt = Date.now();
  const spans: { label: string; durationMs: number }[] = [];

  return {
    async measure<T>(label: string, fn: () => Promise<T>): Promise<T> {
      const spanStartedAt = Date.now();
      try {
        return await fn();
      } finally {
        spans.push({ label, durationMs: Date.now() - spanStartedAt });
      }
    },
    finish(finalMetadata?: PerfMetadata): void {
      if (process.env.NAAB_PERF_LOGS === "0") {
        return;
      }

      const totalMs = Date.now() - startedAt;
      const thresholdMs = perfThresholdMs();
      if (
        totalMs < thresholdMs &&
        !spans.some((span) => span.durationMs >= thresholdMs)
      ) {
        return;
      }

      console.warn(
        JSON.stringify({
          event: "naab_backend_perf",
          operation,
          totalMs,
          thresholdMs,
          metadata: definedMetadata({ ...metadata, ...finalMetadata }),
          spans,
        }),
      );
    },
  };
}
