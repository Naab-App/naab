type PerfMetadata = Record<string, unknown>;

interface PerfSpan {
  label: string;
  durationMs: number;
  metadata?: PerfMetadata;
}

function configuredPerfThresholdMs() {
  const raw = process.env.NAAB_PERF_LOG_THRESHOLD_MS?.trim();
  if (!raw) {
    return 250;
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 250;
}

function perfLoggingDisabled() {
  return process.env.NAAB_PERF_LOGS === "0";
}

function sanitizeMetadata(metadata: PerfMetadata | undefined) {
  if (!metadata) {
    return undefined;
  }

  return Object.fromEntries(
    Object.entries(metadata).filter(([, value]) => value !== undefined)
  );
}

export function createPerfTracker(
  operation: string,
  metadata?: PerfMetadata
) {
  const startedAt = Date.now();
  const spans: PerfSpan[] = [];

  return {
    async measure<T>(
      label: string,
      fn: () => Promise<T>,
      spanMetadata?: PerfMetadata
    ): Promise<T> {
      const spanStartedAt = Date.now();
      try {
        return await fn();
      } finally {
        spans.push({
          label,
          durationMs: Date.now() - spanStartedAt,
          metadata: sanitizeMetadata(spanMetadata)
        });
      }
    },
    finish(finalMetadata?: PerfMetadata): void {
      if (perfLoggingDisabled()) {
        return;
      }

      const totalMs = Date.now() - startedAt;
      const thresholdMs = configuredPerfThresholdMs();
      const shouldLog =
        totalMs >= thresholdMs ||
        spans.some((span) => span.durationMs >= thresholdMs);

      if (!shouldLog) {
        return;
      }

      console.warn(
        JSON.stringify({
          event: "naab_backend_perf",
          operation,
          totalMs,
          thresholdMs,
          metadata: sanitizeMetadata({ ...metadata, ...finalMetadata }),
          spans
        })
      );
    }
  };
}
