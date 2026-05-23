import {
  type FormEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import type { Replayer } from 'rrweb';
import { hapticTap } from '@/utils/common/haptics';
import { formatSessionReplayTime } from '@/utils/pages/session-replay/replay-time';

interface UseSessionReplayScrubbingParams {
  replayer: Replayer | null;
  isPlaying: boolean;
  currentMs: number;
  sliderMax: number;
  includeSubSeconds: boolean;
  onScrubCommit?: (nextValue: number) => void;
}

export function useSessionReplayScrubbing(params: UseSessionReplayScrubbingParams) {
  const [isScrubbing, setIsScrubbing] = useState(false);
  const scrubbingActiveRef = useRef(false);
  const wasPlayingBeforeScrubRef = useRef(true);
  const scrubInitRef = useRef(false);
  const scrubFramePendingRef = useRef<number | null>(null);
  const scrubFrameRafRef = useRef(0);
  const rangeRef = useRef<HTMLInputElement>(null);
  const timePrimaryRef = useRef<HTMLSpanElement>(null);
  const scrubDocListenersRef = useRef<(() => void) | null>(null);

  const removeScrubDocumentListeners = useCallback(() => {
    scrubDocListenersRef.current?.();
    scrubDocListenersRef.current = null;
  }, []);

  const updateScrubTimeLabel = useCallback(
    (nextValue: number) => {
      if (!timePrimaryRef.current) {
        return;
      }

      timePrimaryRef.current.textContent = formatSessionReplayTime(
        nextValue,
        params.includeSubSeconds
      );
    },
    [params.includeSubSeconds]
  );

  const finalizeScrub = useCallback(() => {
    if (!scrubInitRef.current || !params.replayer) {
      return;
    }

    removeScrubDocumentListeners();
    cancelAnimationFrame(scrubFrameRafRef.current);
    scrubFrameRafRef.current = 0;
    scrubFramePendingRef.current = null;

    const rawValue = rangeRef.current ? Number(rangeRef.current.value) : NaN;

    scrubInitRef.current = false;
    scrubbingActiveRef.current = false;
    setIsScrubbing(false);

    if (!Number.isFinite(rawValue)) {
      return;
    }

    const nextValue = Math.round(
      Math.min(Math.max(0, rawValue), params.sliderMax)
    );

    if (wasPlayingBeforeScrubRef.current) {
      params.replayer.play(nextValue);
    } else {
      params.replayer.pause(nextValue);
    }

    params.onScrubCommit?.(nextValue);
    hapticTap('selection');
  }, [
    params.onScrubCommit,
    params.replayer,
    params.sliderMax,
    removeScrubDocumentListeners
  ]);

  const scheduleScrubFrame = useCallback(() => {
    if (scrubFrameRafRef.current !== 0 || !params.replayer) {
      return;
    }

    scrubFrameRafRef.current = requestAnimationFrame(() => {
      scrubFrameRafRef.current = 0;
      const target = scrubFramePendingRef.current;

      if (target === null || !scrubInitRef.current || !params.replayer) {
        return;
      }

      params.replayer.pause(target);
    });
  }, [params.replayer]);

  const beginScrub = useCallback(
    (nextValue: number) => {
      if (!params.replayer || scrubInitRef.current) {
        return;
      }

      scrubInitRef.current = true;
      scrubbingActiveRef.current = true;
      setIsScrubbing(true);
      wasPlayingBeforeScrubRef.current = params.isPlaying;

      if (params.isPlaying) {
        params.replayer.pause();
      }

      scrubFramePendingRef.current = nextValue;
      params.replayer.pause(nextValue);
    },
    [params.isPlaying, params.replayer]
  );

  const handleRangePointerDown = useCallback(
    (event: PointerEvent<HTMLInputElement>) => {
      if (event.button !== 0 || !params.replayer) {
        return;
      }

      const initialValue = Math.round(
        Math.min(Math.max(0, Number(event.currentTarget.value)), params.sliderMax)
      );

      beginScrub(initialValue);
      updateScrubTimeLabel(initialValue);

      const handleDocumentPointerUp = () => {
        document.removeEventListener('pointerup', handleDocumentPointerUp);
        document.removeEventListener('pointercancel', handleDocumentPointerUp);
        scrubDocListenersRef.current = null;
        finalizeScrub();
      };

      document.addEventListener('pointerup', handleDocumentPointerUp);
      document.addEventListener('pointercancel', handleDocumentPointerUp);
      scrubDocListenersRef.current = () => {
        document.removeEventListener('pointerup', handleDocumentPointerUp);
        document.removeEventListener('pointercancel', handleDocumentPointerUp);
      };
    },
    [beginScrub, finalizeScrub, params.replayer, params.sliderMax, updateScrubTimeLabel]
  );

  const handleRangeInput = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      if (!params.replayer) {
        return;
      }

      const nextValue = Math.round(
        Math.min(Math.max(0, Number(event.currentTarget.value)), params.sliderMax)
      );

      if (!scrubInitRef.current) {
        beginScrub(nextValue);
      }

      scrubFramePendingRef.current = nextValue;
      scheduleScrubFrame();
      updateScrubTimeLabel(nextValue);
    },
    [
      beginScrub,
      params.replayer,
      params.sliderMax,
      scheduleScrubFrame,
      updateScrubTimeLabel
    ]
  );

  const handleRangeBlur = useCallback(() => {
    if (scrubInitRef.current) {
      finalizeScrub();
    }
  }, [finalizeScrub]);

  useEffect(() => {
    if (isScrubbing || !rangeRef.current) {
      return;
    }

    const rangeValue = Math.min(Math.round(params.currentMs), params.sliderMax);
    const nextValue = String(rangeValue);

    if (rangeRef.current.value !== nextValue) {
      rangeRef.current.value = nextValue;
    }
  }, [isScrubbing, params.currentMs, params.sliderMax]);

  useLayoutEffect(() => {
    if (!isScrubbing || !rangeRef.current) {
      return;
    }

    const rangeValue = Math.min(
      Math.round(Number(rangeRef.current.value)),
      params.sliderMax
    );

    updateScrubTimeLabel(rangeValue);
  }, [isScrubbing, params.sliderMax, updateScrubTimeLabel]);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(scrubFrameRafRef.current);
      scrubFrameRafRef.current = 0;
      scrubFramePendingRef.current = null;
      scrubDocListenersRef.current?.();
      scrubDocListenersRef.current = null;
    };
  }, []);

  return {
    isScrubbing,
    rangeRef,
    timePrimaryRef,
    scrubbingActiveRef,
    handleRangeBlur,
    handleRangeInput,
    handleRangePointerDown
  };
}
