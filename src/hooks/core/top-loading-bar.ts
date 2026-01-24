import { useEffect, useRef, useState } from 'react';

import { useRouterState } from '@tanstack/react-router';

interface TopLoadingBarHook {
  isVisible: boolean;
  progress: number;
}

const START_DELAY_MS = 50;
const FINISH_DELAY_MS = 200;
const PROGRESS_INTERVAL_MS = 200;

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function getNextProgress(value: number) {
  const current = clamp(value);
  if (current >= 90) return current;
  if (current < 30) return clamp(current + 10);
  if (current < 60) return clamp(current + 4);
  return clamp(current + 1);
}

export function useTopLoadingBar(): TopLoadingBarHook {
  const isLoading = useRouterState({
    select: (state) => state.isLoading
  });
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const isVisibleRef = useRef(isVisible);
  const progressRef = useRef(progress);

  const showTimeoutId = useRef<number | null>(null);
  const finishTimeoutId = useRef<number | null>(null);
  const progressIntervalId = useRef<number | null>(null);

  useEffect(() => {
    isVisibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    return () => {
      if (showTimeoutId.current !== null) {
        window.clearTimeout(showTimeoutId.current);
        showTimeoutId.current = null;
      }
      if (finishTimeoutId.current !== null) {
        window.clearTimeout(finishTimeoutId.current);
        finishTimeoutId.current = null;
      }
      if (progressIntervalId.current !== null) {
        window.clearInterval(progressIntervalId.current);
        progressIntervalId.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isLoading) {
      if (finishTimeoutId.current !== null) {
        window.clearTimeout(finishTimeoutId.current);
        finishTimeoutId.current = null;
      }

      if (isVisibleRef.current) {
        setProgress((value) => (value >= 100 ? 15 : Math.max(15, value)));
        if (progressIntervalId.current !== null) {
          window.clearInterval(progressIntervalId.current);
          progressIntervalId.current = null;
        }
        progressIntervalId.current = window.setInterval(() => {
          setProgress((value) => getNextProgress(value));
        }, PROGRESS_INTERVAL_MS);
        return;
      }

      if (showTimeoutId.current !== null) {
        window.clearTimeout(showTimeoutId.current);
        showTimeoutId.current = null;
      }

      showTimeoutId.current = window.setTimeout(() => {
        showTimeoutId.current = null;
        setIsVisible(true);
        setProgress((value) => (value >= 100 ? 15 : Math.max(15, value)));
        if (progressIntervalId.current !== null) {
          window.clearInterval(progressIntervalId.current);
          progressIntervalId.current = null;
        }
        progressIntervalId.current = window.setInterval(() => {
          setProgress((value) => getNextProgress(value));
        }, PROGRESS_INTERVAL_MS);
      }, START_DELAY_MS);

      return;
    }

    if (showTimeoutId.current !== null) {
      window.clearTimeout(showTimeoutId.current);
      showTimeoutId.current = null;
    }
    if (progressIntervalId.current !== null) {
      window.clearInterval(progressIntervalId.current);
      progressIntervalId.current = null;
    }
    if (finishTimeoutId.current !== null) {
      window.clearTimeout(finishTimeoutId.current);
      finishTimeoutId.current = null;
    }

    if (!isVisibleRef.current && progressRef.current === 0) {
      return;
    }

    setIsVisible(true);
    setProgress(100);

    finishTimeoutId.current = window.setTimeout(() => {
      finishTimeoutId.current = null;
      setIsVisible(false);
      setProgress(0);
    }, FINISH_DELAY_MS);
  }, [isLoading]);

  return { isVisible, progress };
}
