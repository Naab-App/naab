import { useEffect, useState } from 'react';

export function useReplayJsonFetch(replayUrl: string | null | undefined) {
  const [replayJsonPayload, setReplayJsonPayload] = useState<unknown>(null);
  const [isReplayJsonLoading, setIsReplayJsonLoading] = useState(false);
  const [replayJsonError, setReplayJsonError] = useState(false);

  const shouldFetchReplayJson =
    typeof replayUrl === 'string' && replayUrl.length > 0;

  useEffect(() => {
    if (!shouldFetchReplayJson) {
      setReplayJsonPayload(null);
      setReplayJsonError(false);
      setIsReplayJsonLoading(false);

      return;
    }

    let cancelled = false;
    setIsReplayJsonLoading(true);
    setReplayJsonError(false);

    void (async () => {
      try {
        const response = await fetch(replayUrl);
        if (!response.ok) {
          throw new Error('replay fetch failed');
        }
        const json = (await response.json()) as unknown;
        if (!cancelled) {
          setReplayJsonPayload(json);
        }
      } catch {
        if (!cancelled) {
          setReplayJsonError(true);
          setReplayJsonPayload(null);
        }
      } finally {
        if (!cancelled) {
          setIsReplayJsonLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [replayUrl, shouldFetchReplayJson]);

  return {
    replayJsonPayload,
    isReplayJsonLoading,
    replayJsonError
  };
}
